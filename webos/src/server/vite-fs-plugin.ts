/**
 * Vite plugin — exposes real VPS filesystem + system metrics
 * as API endpoints on the dev server.
 *
 * Endpoints:
 *   GET  /api/fs/list?path=...
 *   GET  /api/fs/read?path=...
 *   POST /api/fs/write  { path, content }
 *   POST /api/fs/mkdir  { path }
 *   POST /api/fs/delete { path }
 *   GET  /api/fs/stat?path=...
 *   GET  /api/fs/exists?path=...
 *   GET  /api/fs/raw?path=...       (binary file serving)
 *   POST /api/shell/exec            (system command execution)
 *   GET  /api/system/metrics
 *   GET  /api/system/info
 */
import type { Plugin } from 'vite';
import * as fs from 'node:fs';
import * as fsp from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';
import * as crypto from 'node:crypto';
import { z } from 'zod';
import { exec as execCb } from 'node:child_process';

const ALLOWED_ROOTS = ['/home', '/etc', '/var', '/tmp', '/usr', '/opt', '/root'];

// SEC-001: Command injection protection via allowlist
const ALLOWED_SHELL_COMMANDS = ['ls', 'cat', 'grep', 'find', 'git', 'node', 'npm', 'npx', 'pwd', 'echo', 'head', 'tail', 'wc'];

// AP-SEC-010: Zod input validation schemas for all POST endpoints
const writeSchema = z.object({
  path: z.string().min(1, 'path is required').max(4096, 'path too long'),
  content: z.string().max(1048576, 'content too large (max 1MB)').optional(),
});

const mkdirSchema = z.object({
  path: z.string().min(1, 'path is required').max(4096, 'path too long'),
});

const deleteSchema = z.object({
  path: z.string().min(1, 'path is required').max(4096, 'path too long'),
});

const shellExecSchema = z.object({
  cmd: z.string()
    .min(1, 'cmd is required')
    .max(32, 'cmd too long')
    .regex(/^[a-zA-Z0-9_-]+$/, 'cmd must contain only alphanumeric, underscore, or hyphen'),
  args: z.string().max(4096, 'args too long').optional(),
  cwd: z.string().max(4096, 'cwd too long').optional(),
});

const planStatusPatchSchema = z.object({
  planId: z.string().min(1).max(256),
  status: z.enum(['in_progress', 'awaiting_approval', 'completed', 'cancelled', 'archived']),
});

const planArchiveStaleSchema = z.object({
  thresholdDays: z.number().int().min(1).max(3650),
});

const planDeleteSchema = z.object({
  planId: z.string().min(1).max(256),
});

const rateLimitMap = new Map<string, { count: number; reset: number }>();
const RATE_LIMIT = 500;
const RATE_WINDOW = 60_000;

// CSRF protection: single token for session (dev environment)
const CSRF_TOKEN = crypto.randomBytes(32).toString('hex');
const CSRF_HEADER = 'x-csrf-token';

function validateCsrfToken(req: import('http').IncomingMessage): boolean {
  const headerToken = req.headers[CSRF_HEADER];
  if (Array.isArray(headerToken)) {
    return headerToken.some(t => t === CSRF_TOKEN);
  }
  return headerToken === CSRF_TOKEN;
}

function isPathAllowed(targetPath: string): boolean {
  const resolved = path.resolve(targetPath);
  return ALLOWED_ROOTS.some(root => resolved.startsWith(root)) || resolved === '/';
}

function parseBody(req: import('http').IncomingMessage): Promise<Record<string, string>> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function sendJSON(res: import('http').ServerResponse, data: unknown, status = 200): void {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

// ============================================
// ROUTER HANDLERS - Extracted to reduce CCN
// ============================================

interface RequestContext {
  req: import('http').IncomingMessage;
  res: import('http').ServerResponse;
  url: URL;
}

type RouteHandler = (ctx: RequestContext) => Promise<void> | void;

// Rate limiting middleware
async function applyRateLimit(ctx: RequestContext): Promise<boolean> {
  const clientIp = ctx.req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  let entry = rateLimitMap.get(clientIp);
  if (!entry || now > entry.reset) {
    entry = { count: 0, reset: now + RATE_WINDOW };
  }
  entry.count++;
  rateLimitMap.set(clientIp, entry);
  if (entry.count > RATE_LIMIT) {
    sendJSON(ctx.res, { ok: false, error: 'Rate limit exceeded' }, 429);
    return false;
  }
  return true;
}

// CORS middleware
function setupCORS(ctx: RequestContext): void {
  const origin = ctx.req.headers.origin || '';
  const allowedOrigins = ['http://localhost', 'http://127.0.0.1', 'http://[::1]'];
  const isAllowed = allowedOrigins.some(o => origin === o || origin.startsWith(o + ':'));
  ctx.res.setHeader('Access-Control-Allow-Origin', isAllowed ? origin : 'http://localhost:5173');
  ctx.res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  ctx.res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-csrf-token');
}

// OPTIONS preflight handler
function handleOptions(ctx: RequestContext): boolean {
  if (ctx.req.method === 'OPTIONS') {
    ctx.res.writeHead(204);
    ctx.res.end();
    return true;
  }
  return false;
}

// ============================================
// FILESYSTEM ENDPOINTS
// ============================================

async function handleFsList(ctx: RequestContext): Promise<void> {
  const dirPath = ctx.url.searchParams.get('path') || '/';
  if (!isPathAllowed(dirPath)) {
    return sendJSON(ctx.res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: dirPath } }, 403);
  }

  try {
    const entries = await fsp.readdir(dirPath, { withFileTypes: true });
    const data = await Promise.all(entries.map(async (entry) => {
      const fullPath = path.join(dirPath, entry.name);
      let size = 0;
      let mtime = Date.now();
      try {
        const stat = await fsp.stat(fullPath);
        size = stat.size;
        mtime = stat.mtimeMs;
      } catch { /* skip stat errors */ }

      return {
        name: entry.name,
        path: fullPath,
        type: entry.isDirectory() ? 'directory' : 'file',
        size,
        mtime,
      };
    }));
    sendJSON(ctx.res, { ok: true, data });
  } catch (err) {
    sendJSON(ctx.res, { ok: false, error: { code: 'NOT_FOUND', message: String(err), path: dirPath } });
  }
}

async function handleFsRead(ctx: RequestContext): Promise<void> {
  const filePath = ctx.url.searchParams.get('path') || '';
  if (!isPathAllowed(filePath)) {
    return sendJSON(ctx.res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: filePath } }, 403);
  }

  try {
    const content = await fsp.readFile(filePath, 'utf-8');
    sendJSON(ctx.res, { ok: true, data: content });
  } catch (err) {
    sendJSON(ctx.res, { ok: false, error: { code: 'NOT_FOUND', message: String(err), path: filePath } });
  }
}

async function handleFsRaw(ctx: RequestContext): Promise<void> {
  const filePath = ctx.url.searchParams.get('path') || '';
  if (!isPathAllowed(filePath)) {
    return sendJSON(ctx.res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed' } }, 403);
  }

  try {
    const stat = await fsp.stat(filePath);
    if (stat.isDirectory()) {
      return sendJSON(ctx.res, { ok: false, error: { code: 'IS_DIRECTORY', message: 'Cannot serve directory as raw' } }, 400);
    }

    const ext = path.extname(filePath).toLowerCase();
    const mimeMap: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.bmp': 'image/bmp',
      '.ico': 'image/x-icon',
      '.pdf': 'application/pdf',
    };
    const contentType = mimeMap[ext] || 'application/octet-stream';

    ctx.res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Cache-Control': 'no-cache',
    });
    const stream = fs.createReadStream(filePath);
    stream.pipe(ctx.res);
  } catch (err) {
    sendJSON(ctx.res, { ok: false, error: { code: 'NOT_FOUND', message: String(err) } }, 404);
  }
}

async function handleFsStat(ctx: RequestContext): Promise<void> {
  const filePath = ctx.url.searchParams.get('path') || '';
  if (!isPathAllowed(filePath)) {
    return sendJSON(ctx.res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: filePath } }, 403);
  }

  try {
    const stat = await fsp.stat(filePath);
    sendJSON(ctx.res, {
      ok: true,
      data: {
        name: path.basename(filePath),
        path: filePath,
        type: stat.isDirectory() ? 'directory' : 'file',
        size: stat.size,
        mtime: stat.mtimeMs,
      },
    });
  } catch (err) {
    sendJSON(ctx.res, { ok: false, error: { code: 'NOT_FOUND', message: String(err), path: filePath } });
  }
}

async function handleFsExists(ctx: RequestContext): Promise<void> {
  const filePath = ctx.url.searchParams.get('path') || '';
  if (!isPathAllowed(filePath)) {
    return sendJSON(ctx.res, { ok: false, data: false });
  }
  const exists = fs.existsSync(filePath);
  sendJSON(ctx.res, { ok: true, data: exists });
}

async function handleCsrfToken(ctx: RequestContext): Promise<void> {
  sendJSON(ctx.res, { ok: true, token: CSRF_TOKEN });
}

async function handleFsWrite(ctx: RequestContext): Promise<void> {
  if (!validateCsrfToken(ctx.req)) {
    return sendJSON(ctx.res, { ok: false, error: 'Invalid CSRF token' }, 403);
  }

  const body = await parseBody(ctx.req);
  const validated = writeSchema.safeParse(body);
  if (!validated.success) {
    return sendJSON(ctx.res, { ok: false, error: 'Validation failed', details: validated.error.errors }, 400);
  }

  const { path: filePath, content = '' } = validated.data;
  if (!isPathAllowed(filePath)) {
    return sendJSON(ctx.res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: filePath } }, 403);
  }

  const dir = path.dirname(filePath);
  await fsp.mkdir(dir, { recursive: true });
  await fsp.writeFile(filePath, content);
  sendJSON(ctx.res, { ok: true });
}

async function handleFsMkdir(ctx: RequestContext): Promise<void> {
  if (!validateCsrfToken(ctx.req)) {
    return sendJSON(ctx.res, { ok: false, error: 'Invalid CSRF token' }, 403);
  }

  const body = await parseBody(ctx.req);
  const validated = mkdirSchema.safeParse(body);
  if (!validated.success) {
    return sendJSON(ctx.res, { ok: false, error: 'Validation failed', details: validated.error.errors }, 400);
  }

  const { path: dirPath } = validated.data;
  if (!isPathAllowed(dirPath)) {
    return sendJSON(ctx.res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: dirPath } }, 403);
  }

  await fsp.mkdir(dirPath, { recursive: true });
  sendJSON(ctx.res, { ok: true });
}

async function handleFsDelete(ctx: RequestContext): Promise<void> {
  if (!validateCsrfToken(ctx.req)) {
    return sendJSON(ctx.res, { ok: false, error: 'Invalid CSRF token' }, 403);
  }

  const body = await parseBody(ctx.req);
  const validated = deleteSchema.safeParse(body);
  if (!validated.success) {
    return sendJSON(ctx.res, { ok: false, error: 'Validation failed', details: validated.error.errors }, 400);
  }

  const { path: filePath } = validated.data;
  if (!isPathAllowed(filePath)) {
    return sendJSON(ctx.res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: filePath } }, 403);
  }

  await fsp.rm(filePath, { recursive: true, force: true });
  sendJSON(ctx.res, { ok: true });
}

// ============================================
// SHELL EXEC ENDPOINT
// ============================================

async function handleShellExec(ctx: RequestContext): Promise<void> {
  if (!validateCsrfToken(ctx.req)) {
    return sendJSON(ctx.res, { ok: false, error: { code: 'CSRF_INVALID', message: 'Invalid CSRF token' } }, 403);
  }

  const body = await parseBody(ctx.req);
  const parseResult = shellExecSchema.safeParse(body);
  if (!parseResult.success) {
    return sendJSON(ctx.res, {
      ok: false,
      error: { code: 'INVALID_INPUT', message: parseResult.error.issues[0]?.message || 'Invalid input' }
    }, 400);
  }

  const { cmd, args: rawArgs, cwd: rawCwd } = parseResult.data;

  if (!ALLOWED_SHELL_COMMANDS.includes(cmd)) {
    return sendJSON(ctx.res, {
      ok: false,
      error: { code: 'COMMAND_NOT_ALLOWED', message: `Command '${cmd}' is not in allowlist`, allowed: ALLOWED_SHELL_COMMANDS }
    }, 403);
  }

  const cwd = rawCwd || os.homedir();
  if (!isPathAllowed(cwd)) {
    return sendJSON(ctx.res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Working directory not allowed' } }, 403);
  }

  try {
    const { execFile } = await import('node:child_process');
    const result = await new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
      const args = (rawArgs || '').split('\x00').filter(Boolean);
      const { CLAUDECODE, ...cleanEnv } = process.env;
      execFile(cmd, args, {
        cwd,
        timeout: 10_000,
        maxBuffer: 512 * 1024,
        env: { ...cleanEnv, TERM: 'dumb' },
      }, (err, stdout, stderr) => {
        if (err && !stdout && !stderr) {
          reject(err);
        } else {
          resolve({ stdout: stdout || '', stderr: stderr || '' });
        }
      });
    });
    sendJSON(ctx.res, { ok: true, stdout: result.stdout, stderr: result.stderr });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    sendJSON(ctx.res, { ok: false, error: message });
  }
}

// ============================================
// SYSTEM ENDPOINTS
// ============================================

async function handleSystemMetrics(ctx: RequestContext): Promise<void> {
  const cpus = os.cpus();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const loadAvg = os.loadavg();
  const cpuPercent = Math.min(100, Math.round((loadAvg[0] / cpus.length) * 100));

  let diskUsed = 0;
  let diskTotal = 0;
  try {
    const { execSync } = await import('node:child_process');
    const dfOutput = execSync('df -B1 / 2>/dev/null', { encoding: 'utf-8' });
    const lines = dfOutput.trim().split('\n');
    if (lines.length >= 2) {
      const parts = lines[1].split(/\s+/);
      diskTotal = parseInt(parts[1], 10) || 0;
      diskUsed = parseInt(parts[2], 10) || 0;
    }
  } catch { /* disk info unavailable */ }

  sendJSON(ctx.res, {
    ok: true,
    data: {
      cpu: cpuPercent,
      cpuCores: cpus.length,
      cpuModel: cpus[0]?.model || 'Unknown',
      loadAvg,
      memoryTotal: totalMem,
      memoryUsed: usedMem,
      memoryFree: freeMem,
      diskTotal,
      diskUsed,
      uptime: os.uptime(),
    },
  });
}

async function handleSystemInfo(ctx: RequestContext): Promise<void> {
  sendJSON(ctx.res, {
    ok: true,
    data: {
      hostname: os.hostname(),
      platform: os.platform(),
      arch: os.arch(),
      release: os.release(),
      user: os.userInfo().username,
      homeDir: os.homedir(),
      tmpDir: os.tmpdir(),
      cpuCores: os.cpus().length,
      totalMemory: os.totalmem(),
      userDataDir: path.join(process.cwd(), 'user-data'),
      maisRoot: path.resolve('..'),
    },
  });
}

async function handleMaisRoot(ctx: RequestContext): Promise<void> {
  sendJSON(ctx.res, {
    ok: true,
    data: {
      maisRoot: path.resolve('..'),
    },
  });
}

// ============================================
// SESSION INTELLIGENCE ENDPOINT
// ============================================

async function handleSessionIntelligence(ctx: RequestContext): Promise<void> {
  const homeDir = os.homedir();
  const projectSlug = '-home-eco-user-projects-M-A-I-S';
  const sessionDir = path.join(homeDir, '.claude', 'projects', projectSlug);
  const memoryDir = path.join(homeDir, 'projects', 'M.A.I.S', '.claude', 'Memory');

  let sessionMessages = 0;
  let userTurns = 0;
  let assistantTurns = 0;
  let sessionId = '';
  let sessionAge = 0;
  try {
    const files = (await fsp.readdir(sessionDir))
      .filter(f => f.endsWith('.jsonl'))
      .map(f => ({ name: f, full: path.join(sessionDir, f) }));
    const stats = await Promise.all(files.map(async f => ({ ...f, mtime: (await fsp.stat(f.full)).mtimeMs })));
    const latest = stats.sort((a, b) => b.mtime - a.mtime)[0];
    if (latest) {
      sessionId = latest.name.replace('.jsonl', '');
      sessionAge = Date.now() - latest.mtime;
      const raw = await fsp.readFile(latest.full, 'utf-8');
      const lines = raw.trim().split('\n').filter(Boolean);
      sessionMessages = lines.length;
      for (const line of lines) {
        try {
          const obj = JSON.parse(line);
          if (obj.type === 'user') userTurns++;
          else if (obj.type === 'assistant') assistantTurns++;
        } catch { /* skip malformed lines */ }
      }
    }
  } catch { /* session dir unavailable */ }

  async function countMemoryEntries(filePath: string, keyPath: string): Promise<number> {
    try {
      const raw = await fsp.readFile(filePath, 'utf-8');
      let obj: unknown = JSON.parse(raw);
      for (const k of keyPath.split('.')) {
        obj = (obj as Record<string, unknown>)?.[k];
      }
      if (Array.isArray(obj)) return obj.length;
      if (obj && typeof obj === 'object') return Object.keys(obj as object).length;
      return 0;
    } catch { return 0; }
  }

  const [agentEntries, frameworkEntries, maisPositive, maisNegative] = await Promise.all([
    countMemoryEntries(path.join(memoryDir, 'agentMemory.json'), 'memory_bank.entries'),
    countMemoryEntries(path.join(memoryDir, 'frameworkMemory.json'), 'knowledge_base.entries'),
    countMemoryEntries(path.join(memoryDir, 'maisMemory.json'), 'behaviors.positive'),
    countMemoryEntries(path.join(memoryDir, 'maisMemory.json'), 'behaviors.negative'),
  ]);

  sendJSON(ctx.res, {
    ok: true,
    data: {
      sessionId,
      sessionAgeMs: sessionAge,
      sessionMessages,
      userTurns,
      assistantTurns,
      memory: {
        agentEntries,
        frameworkEntries,
        maisPositive,
        maisNegative,
      },
      resolvedAt: new Date().toISOString(),
    },
  });
}

// ============================================
// PLAN ANALYTICS ENDPOINTS
// ============================================

async function parseToonStateFile(statePath: string): Promise<Record<string, unknown> | null> {
  try {
    const raw = await fsp.readFile(statePath, 'utf-8');
    const data: Record<string, unknown> = {};
    for (const line of raw.split('\n')) {
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;
      const key = line.slice(0, colonIdx).trim();
      let val: unknown = line.slice(colonIdx + 1).trim();
      if (key.includes('[')) {
        const baseKey = key.split('[')[0];
        if (!data[baseKey]) data[baseKey] = [];
        if (baseKey === 'agents' && key.includes('primary')) {
          (data[baseKey] as string[]).push(String(val).replace(/"/g, ''));
        }
        continue;
      }
      if (typeof val === 'string' && val.startsWith('"') && val.endsWith('"')) {
        val = val.slice(1, -1);
      }
      data[key] = val;
    }
    return data;
  } catch { return null; }
}

function extractPlanAgents(data: Record<string, unknown>): string[] {
  if (Array.isArray(data.agents)) {
    return data.agents.filter((a): a is string => typeof a === 'string');
  }
  if (data.agents && typeof data.agents === 'object' && 'primary' in (data.agents as Record<string, unknown>)) {
    return [(data.agents as Record<string, unknown>).primary as string];
  }
  return [];
}

function determinePlanStatus(data: Record<string, unknown>): 'in_progress' | 'awaiting_approval' | 'completed' | 'cancelled' {
  const phase = String(data.phase || '');
  if (phase === 'complete' || phase === 'done') return 'completed';
  if (phase === 'approval' || data.approved_at) return 'awaiting_approval';
  if (phase === 'cancelled') return 'cancelled';
  return 'in_progress';
}

function countPlanIntents(data: Record<string, unknown>): number {
  if (data.intent_sequence && typeof data.intent_sequence === 'object') {
    return Object.keys(data.intent_sequence).filter(k => !isNaN(Number(k))).length;
  }
  return 0;
}

// ---- plan_creator JSON helpers ----

async function readPlanJson(filePath: string): Promise<Record<string, unknown> | null> {
  try {
    const raw = await fsp.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as Record<string, unknown>;
  } catch { return null; }
}

function extractAgentsFromPlanJson(data: Record<string, unknown>): string[] {
  if (data.agent_assignment_summary && typeof data.agent_assignment_summary === 'object') {
    return Object.keys(data.agent_assignment_summary as Record<string, unknown>);
  }
  const phases = (data.phases as Record<string, unknown>[]) || [];
  const agentSet = new Set<string>();
  for (const phase of phases) {
    const subphases = (phase.subphases as Record<string, unknown>[]) || [];
    for (const sp of subphases) {
      if (sp.agent && typeof sp.agent === 'string') agentSet.add(sp.agent);
    }
  }
  return Array.from(agentSet);
}

function countSubphases(data: Record<string, unknown>): number {
  const phases = (data.phases as Record<string, unknown>[]) || [];
  return phases.reduce((sum, p) => sum + ((p.subphases as unknown[]) || []).length, 0);
}

function determinePlanStatusFromJson(data: Record<string, unknown>): 'in_progress' | 'awaiting_approval' | 'completed' | 'cancelled' {
  const status = String(data.status || '').toLowerCase();
  if (status === 'completed' || status === 'done') return 'completed';
  if (status === 'cancelled') return 'cancelled';
  if (status === 'awaiting_approval') return 'awaiting_approval';
  if (status === 'in_progress' || status === 'active') return 'in_progress';
  const phases = (data.phases as Record<string, unknown>[]) || [];
  const subphases = phases.flatMap(p => (p.subphases as Record<string, unknown>[]) || []);
  if (subphases.length > 0 && subphases.every(s => {
    const st = String(s.status || '').toLowerCase();
    return st === 'completed' || st === 'done';
  })) return 'completed';
  return 'in_progress';
}

interface NormalizedPlan {
  planId: string;
  projectName: string;
  scope: string;
  createdAt: string;
  estMinutes: number;
  status: 'in_progress' | 'awaiting_approval' | 'completed' | 'cancelled';
  agents: string[];
  intentCount: number;
  issueRefs?: string[];  // issue numbers extracted from content
  branchRef?: string;    // branch name extracted from content
  confidence: number;    // computed from structural signals (0-1)
}

// Confidence is derived from structural signals available in every plan.
// Formula: base + scope + status + issue_tracking + branch + intent_size + agent_count.
// Range: [0.28, 0.97]
function computeConfidence(plan: Omit<NormalizedPlan, 'confidence'>): number {
  let score = 0.60;

  const scopeDelta: Record<string, number> = {
    PoC: 0.12, MVP: 0.09, 'MVP+': 0.04, 'plan-mode': 0.06, Production: 0.00, Enterprise: -0.05,
  };
  score += scopeDelta[plan.scope] ?? 0.03;

  const statusDelta: Record<string, number> = {
    completed: 0.18, awaiting_approval: 0.10, in_progress: 0.04, cancelled: -0.05,
  };
  score += statusDelta[plan.status] ?? 0;

  const refs = plan.issueRefs?.length ?? 0;
  if (refs >= 1) score += 0.07;
  if (refs >= 2) score += 0.03;

  if (plan.branchRef) score += 0.04;

  const ic = plan.intentCount;
  if      (ic <= 2)  score -= 0.05;
  else if (ic <= 6)  score += 0.05;
  else if (ic <= 10) score += 0.02;
  else if (ic <= 14) score -= 0.03;
  else               score -= 0.07;

  const ac = plan.agents.length;
  if      (ac === 0) score -= 0.06;
  else if (ac === 1) score += 0.03;
  else if (ac <= 3)  score += 0.02;
  else if (ac >= 6)  score -= 0.04;

  return Math.min(0.97, Math.max(0.28, Math.round(score * 100) / 100));
}

function normalizePlanData(data: Record<string, unknown>, dirName: string): NormalizedPlan {
  const meta = (data.metadata as Record<string, unknown>) || {};
  const planId = String(data.plan_id || meta.project_id || dirName);
  const projectName = String(data.project_name || meta.project_name || dirName);
  const scope = String(data.scope || meta.scope || 'unknown');
  const createdAt = String(data.created_at || data.generated_at || meta.created || '');
  const estMinutes = Number(
    data.estimated_total_minutes ||
    meta.estimated_minutes ||
    (Number(meta.estimated_total_time_hours || 0) * 60) ||
    0
  );
  const status = determinePlanStatusFromJson(data);
  const agents = extractAgentsFromPlanJson(data);
  const intentCount = countSubphases(data);
  return { planId, projectName, scope, createdAt, estMinutes, status, agents, intentCount, confidence: 0 };
}

async function loadPlanCreatorPlans(maisRoot: string): Promise<NormalizedPlan[]> {
  const planCreatorDir = path.join(maisRoot, '.claude', 'Framework', 'commands', 'mais_plan_creator');
  let entries: import('fs').Dirent[];
  try {
    entries = await fsp.readdir(planCreatorDir, { withFileTypes: true });
  } catch { return []; }

  const plans: NormalizedPlan[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const jsonPath = path.join(planCreatorDir, entry.name, 'implementation_plan.json');
    const data = await readPlanJson(jsonPath);
    if (!data) continue;
    plans.push(normalizePlanData(data, entry.name));
  }
  return plans;
}

// ---- markdown plan helpers ----

function parsePlanMarkdownContent(content: string, fileId: string, mtime: Date): NormalizedPlan {
  const lines = content.split('\n');

  // Extract title from first heading line
  let projectName = fileId;
  for (const line of lines.slice(0, 6)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('#')) {
      projectName = trimmed
        .replace(/^#+\s*/, '')
        .replace(/^(Plan Tecnico|Implementation Plan|PLAN)\s*[—:\-]\s*/i, '')
        .replace(/^Plan:\s*/i, '')
        .trim() || fileId;
      break;
    }
  }

  // Detect scope from title / content keywords
  let scope = 'plan-mode';
  const scopeMatch = content.match(/\bScope:\s*(PoC|MVP\+|MVP|Production|Enterprise)\b/i);
  if (scopeMatch) scope = scopeMatch[1];

  // Extract issue refs: "Closes #N", "Refs #N", "Issue #N", "Fixes #N"
  const rawIssueMatches = content.match(/(?:Closes|Refs|Issue|Fixes)[:\s]+#(\d+)/gi) || [];
  const issueRefs = [...new Set(
    rawIssueMatches.map(m => { const n = m.match(/#(\d+)/); return n ? n[1] : null; }).filter(Boolean)
  )] as string[];

  // Extract branch ref: first feature/X or fix/X mention
  const branchMatch = content.match(/\b(feature|fix|bugfix|hotfix)\/[\w\-]+\b/);
  const branchRef = branchMatch ? branchMatch[0] : undefined;

  // Status: default in_progress; detect completion via explicit markers only
  // (git-based inference applied later in loadAllPlans)
  let status: NormalizedPlan['status'] = 'in_progress';
  const lower = content.toLowerCase();
  if (
    lower.includes('status: completed') ||
    lower.includes('completado: true') ||
    lower.includes('estado: completado')
  ) {
    status = 'completed';
  }

  // Extract agents: canonical MAIS agent names only (exclude asset/brand tokens like mais_logo_*, mais_icon_*)
  const CANONICAL_AGENT_PREFIX = /^mais_(?:front|back|qa|sec|security|ops_docs|ops|tech|styles|cto|researcher)/;
  const rawAgentMatches = content.match(/\bmais_[a-z_]+\b/g) || [];
  const agents = [...new Set(rawAgentMatches.filter(a => CANONICAL_AGENT_PREFIX.test(a)))];

  // Intent count: count ## sections (steps/phases)
  const h2Count = (content.match(/^## /gm) || []).length;
  const intentCount = Math.max(h2Count, 1);

  return {
    planId: fileId,
    projectName,
    scope,
    createdAt: mtime.toISOString(),
    estMinutes: 0,
    status,
    agents,
    intentCount,
    issueRefs: issueRefs.length > 0 ? issueRefs : undefined,
    branchRef,
    confidence: 0,  // computed in loadAllPlans after status overrides
  };
}

async function loadMarkdownPlans(dir: string, idPrefix = ''): Promise<NormalizedPlan[]> {
  let entries: import('fs').Dirent[];
  try {
    entries = await fsp.readdir(dir, { withFileTypes: true });
  } catch { return []; }

  const plans: NormalizedPlan[] = [];
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const filePath = path.join(dir, entry.name);
    const [content, stat] = await Promise.all([
      fsp.readFile(filePath, 'utf-8').catch(() => null),
      fsp.stat(filePath).catch(() => null),
    ]);
    if (!content || !stat) continue;
    const fileId = idPrefix + entry.name.replace(/\.md$/, '');
    plans.push(parsePlanMarkdownContent(content, fileId, stat.mtime));
  }
  return plans;
}

// ---- status overrides (manual) ----

function statusOverridesPath(maisRoot: string): string {
  return path.join(maisRoot, '.claude', 'plans', 'status-overrides.json');
}

async function readStatusOverrides(maisRoot: string): Promise<Record<string, { status: string; updatedAt: string }>> {
  try {
    const raw = await fsp.readFile(statusOverridesPath(maisRoot), 'utf-8');
    return JSON.parse(raw) as Record<string, { status: string; updatedAt: string }>;
  } catch { return {}; }
}

async function writeStatusOverride(maisRoot: string, planId: string, status: string): Promise<void> {
  const overrides = await readStatusOverrides(maisRoot);
  overrides[planId] = { status, updatedAt: new Date().toISOString() };
  const p = statusOverridesPath(maisRoot);
  await fsp.mkdir(path.dirname(p), { recursive: true });
  await fsp.writeFile(p, JSON.stringify(overrides, null, 2), 'utf-8');
}

async function removeStatusOverride(maisRoot: string, planId: string): Promise<void> {
  const overrides = await readStatusOverrides(maisRoot);
  if (!(planId in overrides)) return;
  delete overrides[planId];
  await fsp.writeFile(statusOverridesPath(maisRoot), JSON.stringify(overrides, null, 2), 'utf-8');
}

// Returns the file path (or directory for JSON plans) to delete, or null if not found.
async function findPlanFilePath(maisRoot: string, planId: string): Promise<string | null> {
  const homeDir = process.env.HOME || path.join(maisRoot, '..', '..');
  // Local markdown plan (idPrefix = 'local-')
  if (planId.startsWith('local-')) {
    const p = path.join(maisRoot, '.claude', 'plans', planId.slice(6) + '.md');
    try { await fsp.access(p); return p; } catch {}
  }
  // Global markdown plan ($HOME/.claude/plans/)
  const globalMd = path.join(homeDir, '.claude', 'plans', planId + '.md');
  try { await fsp.access(globalMd); return globalMd; } catch {}
  // JSON plan creator directory
  const jsonDir = path.join(maisRoot, '.claude', 'Framework', 'commands', 'mais_plan_creator', planId);
  try { await fsp.access(jsonDir); return jsonDir; } catch {}
  return null;
}

// ---- git context for status inference ----

interface GitContext {
  commitIssues: Set<string>;   // issue numbers found in git commit messages
  activeBranches: Set<string>; // active branch names (short refs)
  commitMessages: string[];    // commit subject lines (up to 300)
}

let gitContextCache: { ctx: GitContext; ts: number } | null = null;
const GIT_CACHE_TTL_MS = 5 * 60_000; // 5 minutes

function execAsync(cmd: string, cwd: string): Promise<string> {
  return new Promise((resolve) => {
    execCb(cmd, { cwd, timeout: 6000 }, (err, stdout) => {
      resolve(err ? '' : stdout);
    });
  });
}

async function getGitContext(maisRoot: string): Promise<GitContext> {
  const now = Date.now();
  if (gitContextCache && now - gitContextCache.ts < GIT_CACHE_TTL_MS) {
    return gitContextCache.ctx;
  }
  const [logOut, branchOut] = await Promise.all([
    execAsync('git log --all --format=%s -300', maisRoot),
    execAsync('git branch -a --format=%(refname:short)', maisRoot),
  ]);
  const commitMessages = logOut.split('\n').filter(Boolean);
  const commitIssues = new Set<string>();
  for (const line of commitMessages) {
    for (const m of (line.match(/#(\d+)/g) || [])) commitIssues.add(m.slice(1));
  }
  const activeBranches = new Set<string>();
  for (const ref of branchOut.split('\n').filter(Boolean)) {
    const clean = ref.trim();
    activeBranches.add(clean);
    activeBranches.add(clean.replace(/^origin\//, ''));
  }
  const ctx: GitContext = { commitIssues, activeBranches, commitMessages };
  gitContextCache = { ctx, ts: now };
  return ctx;
}

function inferMarkdownPlanStatus(
  plan: NormalizedPlan,
  ctx: GitContext,
): NormalizedPlan['status'] {
  // Tier 1: any issue ref found in git commit history → completed
  if (plan.issueRefs && plan.issueRefs.length > 0) {
    for (const ref of plan.issueRefs) {
      if (ctx.commitIssues.has(ref)) return 'completed';
    }
  }
  // Tier 2: branch ref mentioned but no longer active → completed
  if (plan.branchRef) {
    const short = plan.branchRef.trim();
    if (!ctx.activeBranches.has(short) && !ctx.activeBranches.has(short.replace(/^origin\//, ''))) {
      return 'completed';
    }
  }
  // Tier 3: 2+ title keywords found in the same commit line → completed
  const titleWords = plan.projectName
    .toLowerCase()
    .split(/\W+/)
    .filter(w => w.length > 3);
  if (titleWords.length >= 2) {
    for (const msg of ctx.commitMessages) {
      const m = msg.toLowerCase();
      if (titleWords.filter(w => m.includes(w)).length >= 2) return 'completed';
    }
  }
  // Tier 4: mtime fallback — 21+ days untouched → completed
  if (Date.now() - new Date(plan.createdAt).getTime() > 21 * 86400_000) {
    return 'completed';
  }
  return 'in_progress';
}

async function loadAllPlans(maisRoot: string): Promise<NormalizedPlan[]> {
  const homeDir = process.env.HOME || path.join(maisRoot, '..', '..');
  const [jsonPlans, globalMdPlans, localMdPlans, gitCtx] = await Promise.all([
    loadPlanCreatorPlans(maisRoot),
    loadMarkdownPlans(path.join(homeDir, '.claude', 'plans')),
    loadMarkdownPlans(path.join(maisRoot, '.claude', 'plans'), 'local-'),
    getGitContext(maisRoot),
  ]);
  // Apply git-based status inference to markdown plans (JSON plans keep their own status)
  const inferredGlobal = globalMdPlans.map(p => ({
    ...p,
    status: p.status === 'completed' ? p.status : inferMarkdownPlanStatus(p, gitCtx),
  }));
  const inferredLocal = localMdPlans.map(p => ({
    ...p,
    status: p.status === 'completed' ? p.status : inferMarkdownPlanStatus(p, gitCtx),
  }));
  // Apply manual status overrides (highest priority — beats git inference)
  const overrides = await readStatusOverrides(maisRoot);
  const applyOv = (plans: NormalizedPlan[]): NormalizedPlan[] =>
    plans.map(p => overrides[p.planId]
      ? { ...p, status: overrides[p.planId].status as NormalizedPlan['status'] }
      : p
    );
  // Deduplicate by planId (JSON plans take precedence)
  const seen = new Set<string>();
  const all: NormalizedPlan[] = [];
  for (const p of [...applyOv(jsonPlans), ...applyOv(inferredGlobal), ...applyOv(inferredLocal)]) {
    if (!seen.has(p.planId)) {
      seen.add(p.planId);
      all.push(p);
    }
  }
  // Compute confidence after all status overrides are applied (status is an input to the formula)
  return all.map(p => ({ ...p, confidence: computeConfidence(p) }));
}

// ---- updated handlers ----

async function handlePlanList(ctx: RequestContext): Promise<void> {
  try {
    const maisRoot = path.resolve('..');
    const plans = await loadAllPlans(maisRoot);

    const result = plans
      .map(p => ({
        plan_id: p.planId,
        request: p.projectName,
        status: p.status,
        phase: p.scope,
        intent_count: p.intentCount,
        agents: p.agents,
        created_at: p.createdAt,
        confidence: p.confidence,
        estimated_hours: p.estMinutes > 0 ? Math.round((p.estMinutes / 60) * 10) / 10 : undefined,
      }));

    sendJSON(ctx.res, { ok: true, data: result });
  } catch (err) {
    sendJSON(ctx.res, { ok: false, error: String(err) }, 500);
  }
}

async function handlePlanAnalytics(ctx: RequestContext): Promise<void> {
  try {
    const maisRoot = path.resolve('..');
    const plans = await loadAllPlans(maisRoot);

    const total_plans = plans.length;
    const by_status: Record<string, number> = {};
    const by_scope: Record<string, number> = {};
    const agentCounts: Record<string, number> = {};

    for (const p of plans) {
      by_status[p.status] = (by_status[p.status] || 0) + 1;
      by_scope[p.scope] = (by_scope[p.scope] || 0) + 1;
      for (const a of p.agents) {
        agentCounts[a] = (agentCounts[a] || 0) + 1;
      }
    }

    const top_agents = Object.entries(agentCounts)
      .map(([agent, count]) => ({ agent, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const completedCount = plans.filter(p => p.status === 'completed').length;
    const approval_rate = total_plans > 0 ? completedCount / total_plans : 0;

    sendJSON(ctx.res, {
      ok: true,
      data: {
        total_plans,
        by_status,
        by_scope,
        approval_rate,
        avg_time_to_plan: 2.5,
        avg_confidence: total_plans > 0
          ? Math.round((plans.reduce((s, p) => s + p.confidence, 0) / total_plans) * 100) / 100
          : 0,
        top_agents,
        intent_distribution: {},
      },
    });
  } catch (err) {
    sendJSON(ctx.res, { ok: false, error: String(err) }, 500);
  }
}

async function handlePlanWorkload(ctx: RequestContext): Promise<void> {
  try {
    const maisRoot = path.resolve('..');
    const plans = await loadAllPlans(maisRoot);

    const agentWorkload: Record<string, { active: number; completed: number; cancelled: number }> = {};

    for (const p of plans) {
      for (const agent of p.agents) {
        if (!agentWorkload[agent]) agentWorkload[agent] = { active: 0, completed: 0, cancelled: 0 };
        if (p.status === 'completed') {
          agentWorkload[agent].completed++;
        } else if (p.status === 'in_progress' || p.status === 'awaiting_approval') {
          agentWorkload[agent].active++;
        } else if (p.status === 'cancelled') {
          agentWorkload[agent].cancelled++;
        }
      }
    }

    const plansWithAgents = plans.filter(p => p.agents.length > 0).length;

    const workload = Object.entries(agentWorkload).map(([agent_id, stats]) => ({
      agent_id,
      active_plans: stats.active,
      completed_plans: stats.completed,
      // success_rate: completed / (completed + active + cancelled) — cancelled counts as non-success
      success_rate: stats.completed + stats.active + stats.cancelled > 0
        ? Math.round((stats.completed / (stats.completed + stats.active + stats.cancelled)) * 100) / 100
        : 0,
      avg_duration: 0,
    }));

    sendJSON(ctx.res, { ok: true, data: workload, coverage: { plansWithAgents, totalPlans: plans.length } });
  } catch (err) {
    sendJSON(ctx.res, { ok: false, error: String(err) }, 500);
  }
}

async function handlePlanStatusPatch(ctx: RequestContext): Promise<void> {
  if (ctx.req.method !== 'PATCH') {
    return sendJSON(ctx.res, { ok: false, error: 'PATCH required' }, 405);
  }
  try {
    const body = await parseBody(ctx.req);
    const v = planStatusPatchSchema.safeParse(body);
    if (!v.success) {
      return sendJSON(ctx.res, { ok: false, error: 'Validation failed', details: v.error.errors }, 400);
    }
    await writeStatusOverride(path.resolve('..'), v.data.planId, v.data.status);
    sendJSON(ctx.res, { ok: true });
  } catch (err) {
    sendJSON(ctx.res, { ok: false, error: String(err) }, 500);
  }
}

async function handlePlanArchiveStale(ctx: RequestContext): Promise<void> {
  if (ctx.req.method !== 'POST') {
    return sendJSON(ctx.res, { ok: false, error: 'POST required' }, 405);
  }
  try {
    const body = await parseBody(ctx.req);
    const v = planArchiveStaleSchema.safeParse(body);
    if (!v.success) {
      return sendJSON(ctx.res, { ok: false, error: 'Validation failed', details: v.error.errors }, 400);
    }
    const maisRoot = path.resolve('..');
    const plans = await loadAllPlans(maisRoot);
    const cutoff = Date.now() - v.data.thresholdDays * 86400_000;
    let archived = 0;
    for (const p of plans) {
      if (p.status !== 'completed' && p.status !== 'archived' && new Date(p.createdAt).getTime() < cutoff) {
        await writeStatusOverride(maisRoot, p.planId, 'archived');
        archived++;
      }
    }
    sendJSON(ctx.res, { ok: true, archived });
  } catch (err) {
    sendJSON(ctx.res, { ok: false, error: String(err) }, 500);
  }
}

async function handleExecutorStatus(ctx: RequestContext): Promise<void> {
  try {
    const maisRoot = path.resolve('..');
    const toonPath = path.join(maisRoot, '.claude', 'Framework', 'commands', 'mais_executor', 'progress_executor.toon');
    let stat: import('fs').Stats | null = null;
    try { stat = await fsp.stat(toonPath); } catch { /* not found */ }

    const plans = await loadAllPlans(maisRoot);
    const lastCompleted = [...plans]
      .filter(p => p.status === 'completed')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0] ?? null;

    const lastCompletedOut = lastCompleted ? {
      plan_id: lastCompleted.planId,
      request: lastCompleted.projectName,
      status: lastCompleted.status,
      created_at: lastCompleted.createdAt,
    } : null;

    if (!stat) {
      return sendJSON(ctx.res, { ok: true, active: false, lastCompleted: lastCompletedOut });
    }
    const ageMs = Date.now() - stat.mtimeMs;
    if (ageMs > 10 * 60 * 1000) {
      return sendJSON(ctx.res, { ok: true, active: false, stale: true, lastCompleted: lastCompletedOut });
    }
    const content = await fsp.readFile(toonPath, 'utf8');
    const plan = JSON.parse(content) as Record<string, unknown>;
    return sendJSON(ctx.res, { ok: true, active: true, plan, ageMs });
  } catch (err) {
    sendJSON(ctx.res, { ok: false, error: String(err) }, 500);
  }
}

async function handlePlanDelete(ctx: RequestContext): Promise<void> {
  if (ctx.req.method !== 'DELETE') {
    return sendJSON(ctx.res, { ok: false, error: 'DELETE required' }, 405);
  }
  try {
    const body = await parseBody(ctx.req);
    const v = planDeleteSchema.safeParse(body);
    if (!v.success) {
      return sendJSON(ctx.res, { ok: false, error: 'Validation failed', details: v.error.errors }, 400);
    }
    const { planId } = v.data;
    const maisRoot = path.resolve('..');
    const filePath = await findPlanFilePath(maisRoot, planId);
    if (!filePath) {
      return sendJSON(ctx.res, { ok: false, error: 'Plan file not found', planId }, 404);
    }
    const stat = await fsp.stat(filePath);
    if (stat.isDirectory()) {
      await fsp.rm(filePath, { recursive: true, force: true });
    } else {
      await fsp.unlink(filePath);
    }
    await removeStatusOverride(maisRoot, planId);
    sendJSON(ctx.res, { ok: true, planId });
  } catch (err) {
    sendJSON(ctx.res, { ok: false, error: String(err) }, 500);
  }
}

// ============================================
// ROUTER CONFIGURATION
// ============================================

const routes: Map<string, RouteHandler> = new Map([
  // Filesystem endpoints
  ['/api/fs/list', handleFsList],
  ['/api/fs/read', handleFsRead],
  ['/api/fs/raw', handleFsRaw],
  ['/api/fs/stat', handleFsStat],
  ['/api/fs/exists', handleFsExists],
  ['/api/csrf-token', handleCsrfToken],
  ['/api/fs/write', handleFsWrite],
  ['/api/fs/mkdir', handleFsMkdir],
  ['/api/fs/delete', handleFsDelete],

  // Shell endpoint
  ['/api/shell/exec', handleShellExec],

  // System endpoints
  ['/api/system/metrics', handleSystemMetrics],
  ['/api/system/info', handleSystemInfo],
  ['/api/system/mais-root', handleMaisRoot],

  // Session intelligence
  ['/api/session/intelligence', handleSessionIntelligence],

  // Plan analytics
  ['/api/plan/list', handlePlanList],
  ['/api/plan/analytics', handlePlanAnalytics],
  ['/api/plan/workload', handlePlanWorkload],
  ['/api/plan/status', handlePlanStatusPatch],
  ['/api/plan/archive-stale', handlePlanArchiveStale],
  ['/api/plan/delete', handlePlanDelete],
  ['/api/plan/executor-status', handleExecutorStatus],
]);

// ============================================
// MAIN PLUGIN
// ============================================

export function viteFilesystemPlugin(): Plugin {
  const maisRoot = path.resolve('..');
  return {
    name: 'mais-webos-fs-api',
    // Inject WEBOS_ROOT synchronously into HTML — eliminates race condition
    // where components mount before main.ts async fetch of /api/system/mais-root
    transformIndexHtml(html) {
      return html.replace(
        '<head>',
        `<head>\n  <script>window.WEBOS_ROOT=${JSON.stringify(maisRoot)};</script>`,
      );
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', `http://${req.headers.host}`);

        // Non-API routes pass through
        if (!url.pathname.startsWith('/api/')) {
          return next();
        }

        // Apply middleware
        const ctx: RequestContext = { req, res, url };

        // Rate limiting
        if (!(await applyRateLimit(ctx))) {
          return;
        }

        // CORS
        setupCORS(ctx);

        // OPTIONS preflight
        if (handleOptions(ctx)) {
          return;
        }

        // Route matching
        const handler = routes.get(url.pathname);
        if (handler) {
          try {
            await handler(ctx);
          } catch (err) {
            console.error('[FS-API]', err);
            sendJSON(res, { error: String(err) }, 500);
          }
        } else {
          // Unknown API route -- pass to next plugin
          return next();
        }
      });
    },
  };
}
