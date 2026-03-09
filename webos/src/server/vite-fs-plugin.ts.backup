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

export function viteFilesystemPlugin(): Plugin {
  return {
    name: 'mais-webos-fs-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', `http://${req.headers.host}`);

        if (!url.pathname.startsWith('/api/')) {
          return next();
        }

        // Rate limiting
        const clientIp = req.socket.remoteAddress || 'unknown';
        const now = Date.now();
        let entry = rateLimitMap.get(clientIp);
        if (!entry || now > entry.reset) {
          entry = { count: 0, reset: now + RATE_WINDOW };
        }
        entry.count++;
        rateLimitMap.set(clientIp, entry);
        if (entry.count > RATE_LIMIT) {
          return sendJSON(res, { ok: false, error: 'Rate limit exceeded' }, 429);
        }

        const origin = req.headers.origin || '';
        const allowedOrigins = ['http://localhost', 'http://127.0.0.1', 'http://[::1]'];
        const matchedOrigin = allowedOrigins.find(o => origin.startsWith(o));
        res.setHeader('Access-Control-Allow-Origin', matchedOrigin || 'http://localhost:5173');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-csrf-token');

        if (req.method === 'OPTIONS') {
          res.writeHead(204);
          res.end();
          return;
        }

        try {
          // ========== FILESYSTEM ENDPOINTS ==========

          if (url.pathname === '/api/fs/list') {
            const dirPath = url.searchParams.get('path') || '/';
            if (!isPathAllowed(dirPath)) {
              return sendJSON(res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: dirPath } }, 403);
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
              return sendJSON(res, { ok: true, data });
            } catch (err) {
              return sendJSON(res, { ok: false, error: { code: 'NOT_FOUND', message: String(err), path: dirPath } });
            }
          }

          if (url.pathname === '/api/fs/read') {
            const filePath = url.searchParams.get('path') || '';
            if (!isPathAllowed(filePath)) {
              return sendJSON(res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: filePath } }, 403);
            }

            try {
              const content = await fsp.readFile(filePath, 'utf-8');
              return sendJSON(res, { ok: true, data: content });
            } catch (err) {
              return sendJSON(res, { ok: false, error: { code: 'NOT_FOUND', message: String(err), path: filePath } });
            }
          }

          if (url.pathname === '/api/fs/raw') {
            const filePath = url.searchParams.get('path') || '';
            if (!isPathAllowed(filePath)) {
              return sendJSON(res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed' } }, 403);
            }

            try {
              const stat = await fsp.stat(filePath);
              if (stat.isDirectory()) {
                return sendJSON(res, { ok: false, error: { code: 'IS_DIRECTORY', message: 'Cannot serve directory as raw' } }, 400);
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

              res.writeHead(200, {
                'Content-Type': contentType,
                'Content-Length': stat.size,
                'Cache-Control': 'no-cache',
              });
              const stream = fs.createReadStream(filePath);
              stream.pipe(res);
              return;
            } catch (err) {
              return sendJSON(res, { ok: false, error: { code: 'NOT_FOUND', message: String(err) } }, 404);
            }
          }

          if (url.pathname === '/api/fs/stat') {
            const filePath = url.searchParams.get('path') || '';
            if (!isPathAllowed(filePath)) {
              return sendJSON(res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: filePath } }, 403);
            }

            try {
              const stat = await fsp.stat(filePath);
              return sendJSON(res, {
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
              return sendJSON(res, { ok: false, error: { code: 'NOT_FOUND', message: String(err), path: filePath } });
            }
          }

          if (url.pathname === '/api/fs/exists') {
            const filePath = url.searchParams.get('path') || '';
            if (!isPathAllowed(filePath)) {
              return sendJSON(res, { ok: false, data: false });
            }
            const exists = fs.existsSync(filePath);
            return sendJSON(res, { ok: true, data: exists });
          }

          // CSRF token endpoint (GET only - for frontend to fetch token)
          if (url.pathname === '/api/csrf-token' && req.method === 'GET') {
            return sendJSON(res, { ok: true, token: CSRF_TOKEN });
          }

          if (req.method === 'POST' && url.pathname === '/api/fs/write') {
            // AP-SEC-006: CSRF validation
            if (!validateCsrfToken(req)) {
              return sendJSON(res, { ok: false, error: 'Invalid CSRF token' }, 403);
            }
            // AP-SEC-010: Zod validation
            const body = await parseBody(req);
            const validated = writeSchema.safeParse(body);
            if (!validated.success) {
              return sendJSON(res, { ok: false, error: 'Validation failed', details: validated.error.errors }, 400);
            }
            const { path: filePath, content = '' } = validated.data;
            if (!isPathAllowed(filePath)) {
              return sendJSON(res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: filePath } }, 403);
            }
            const dir = path.dirname(filePath);
            await fsp.mkdir(dir, { recursive: true });
            await fsp.writeFile(filePath, content);
            return sendJSON(res, { ok: true });
          }

          if (req.method === 'POST' && url.pathname === '/api/fs/mkdir') {
            // AP-SEC-006: CSRF validation
            if (!validateCsrfToken(req)) {
              return sendJSON(res, { ok: false, error: 'Invalid CSRF token' }, 403);
            }
            // AP-SEC-010: Zod validation
            const body = await parseBody(req);
            const validated = mkdirSchema.safeParse(body);
            if (!validated.success) {
              return sendJSON(res, { ok: false, error: 'Validation failed', details: validated.error.errors }, 400);
            }
            const { path: dirPath } = validated.data;
            if (!isPathAllowed(dirPath)) {
              return sendJSON(res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: dirPath } }, 403);
            }
            await fsp.mkdir(dirPath, { recursive: true });
            return sendJSON(res, { ok: true });
          }

          if (req.method === 'POST' && url.pathname === '/api/fs/delete') {
            // AP-SEC-006: CSRF validation
            if (!validateCsrfToken(req)) {
              return sendJSON(res, { ok: false, error: 'Invalid CSRF token' }, 403);
            }
            // AP-SEC-010: Zod validation
            const body = await parseBody(req);
            const validated = deleteSchema.safeParse(body);
            if (!validated.success) {
              return sendJSON(res, { ok: false, error: 'Validation failed', details: validated.error.errors }, 400);
            }
            const { path: filePath } = validated.data;
            if (!isPathAllowed(filePath)) {
              return sendJSON(res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: filePath } }, 403);
            }
            await fsp.rm(filePath, { recursive: true, force: true });
            return sendJSON(res, { ok: true });
          }

          // ========== SHELL EXEC ENDPOINT ==========
          // SEC-001: Command injection protection (allowlist + schema validation)

          if (req.method === 'POST' && url.pathname === '/api/shell/exec') {
            if (!validateCsrfToken(req)) {
              return sendJSON(res, { ok: false, error: { code: 'CSRF_INVALID', message: 'Invalid CSRF token' } }, 403);
            }

            const body = await parseBody(req);

            // Schema validation with zod
            const parseResult = shellExecSchema.safeParse(body);
            if (!parseResult.success) {
              return sendJSON(res, {
                ok: false,
                error: { code: 'INVALID_INPUT', message: parseResult.error.issues[0]?.message || 'Invalid input' }
              }, 400);
            }

            const { cmd, args: rawArgs, cwd: rawCwd } = parseResult.data;

            // Allowlist enforcement (zero-tolerance for non-allowed commands)
            if (!ALLOWED_SHELL_COMMANDS.includes(cmd)) {
              return sendJSON(res, {
                ok: false,
                error: { code: 'COMMAND_NOT_ALLOWED', message: `Command '${cmd}' is not in allowlist`, allowed: ALLOWED_SHELL_COMMANDS }
              }, 403);
            }

            const cwd = rawCwd || os.homedir();
            if (!isPathAllowed(cwd)) {
              return sendJSON(res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Working directory not allowed' } }, 403);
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
              return sendJSON(res, { ok: true, stdout: result.stdout, stderr: result.stderr });
            } catch (err: unknown) {
              const message = err instanceof Error ? err.message : String(err);
              return sendJSON(res, { ok: false, error: message });
            }
          }

          // ========== SYSTEM ENDPOINTS ==========

          if (url.pathname === '/api/system/metrics') {
            const cpus = os.cpus();
            const totalMem = os.totalmem();
            const freeMem = os.freemem();
            const usedMem = totalMem - freeMem;
            const loadAvg = os.loadavg();

            // CPU usage from load average (1 minute)
            const cpuPercent = Math.min(100, Math.round((loadAvg[0] / cpus.length) * 100));

            // Disk: read from df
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

            return sendJSON(res, {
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

          if (url.pathname === '/api/system/info') {
            return sendJSON(res, {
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

          // NEW: MAIS root path endpoint
          if (url.pathname === '/api/system/mais-root') {
            return sendJSON(res, {
              ok: true,
              data: {
                maisRoot: path.resolve('..'),
              },
            });
          }

          // ========== SESSION INTELLIGENCE ENDPOINT ==========
          // Resolves F-GC-01: reads current CLI session + memory files (no API calls)

          if (url.pathname === '/api/session/intelligence') {
            const homeDir = os.homedir();
            const projectSlug = '-home-eco-user-projects-M-A-I-S';
            const sessionDir = path.join(homeDir, '.claude', 'projects', projectSlug);
            const memoryDir = path.join(homeDir, 'projects', 'M.A.I.S', '.claude', 'Memory');

            // Find latest session JSONL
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

            // Read memory file entry counts via dot-notation key path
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

            return sendJSON(res, {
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

          // ========== PLAN ANALYTICS ENDPOINTS (G-8) ==========

          if (url.pathname === '/api/plan/list') {
            try {
              const maisRoot = path.resolve('..');
              const planModeDir = path.join(maisRoot, '.claude', 'Framework', 'commands', 'mais_plan_mode');
              const entries = await fsp.readdir(planModeDir, { withFileTypes: true });
              const plans: Array<{
                plan_id: string;
                request: string;
                status: string;
                phase: string;
                intent_count: number;
                agents: string[];
                created_at: string;
                approved_at?: string;
                completed_at?: string;
                confidence: number;
                estimated_hours?: number;
                actual_hours?: number;
              }> = [];

              for (const entry of entries) {
                if (!entry.isDirectory() || !entry.name.startsWith('mais-plan-')) continue;
                const stateFile = path.join(planModeDir, entry.name, 'state.toon');
                try {
                  const raw = await fsp.readFile(stateFile, 'utf-8');
                  // Parse TOON format (key: value, arrays with [])
                  const data: Record<string, unknown> = {};
                  for (const line of raw.split('\n')) {
                    const colonIdx = line.indexOf(':');
                    if (colonIdx === -1) continue;
                    const key = line.slice(0, colonIdx).trim();
                    let val: unknown = line.slice(colonIdx + 1).trim();
                    // Parse arrays like agents[0]: value
                    if (key.includes('[')) {
                      const baseKey = key.split('[')[0];
                      if (!data[baseKey]) data[baseKey] = [];
                      // For agents, extract primary from nested object
                      if (baseKey === 'agents' && key.includes('primary')) {
                        (data[baseKey] as string[]).push(String(val).replace(/"/g, ''));
                      }
                      continue;
                    }
                    // Parse strings in quotes
                    if (typeof val === 'string' && val.startsWith('"') && val.endsWith('"')) {
                      val = val.slice(1, -1);
                    }
                    data[key] = val;
                  }

                  // Determine status from phase
                  let status: 'in_progress' | 'awaiting_approval' | 'completed' | 'cancelled' = 'in_progress';
                  const phase = String(data.phase || '');
                  if (phase === 'complete' || phase === 'done') status = 'completed';
                  else if (phase === 'approval' || data.approved_at) status = 'awaiting_approval';
                  else if (phase === 'cancelled') status = 'cancelled';

                  // Count intents
                  let intentCount = 0;
                  if (data.intent_sequence && typeof data.intent_sequence === 'object') {
                    intentCount = Object.keys(data.intent_sequence).filter(k => !isNaN(Number(k))).length;
                  }

                  // Get agents array or primary agent
                  const agents: string[] = Array.isArray(data.agents)
                    ? data.agents.filter((a): a is string => typeof a === 'string')
                    : data.agents && typeof data.agents === 'object' && 'primary' in (data.agents as Record<string, unknown>)
                      ? [(data.agents as Record<string, unknown>).primary as string]
                      : [];

                  plans.push({
                    plan_id: entry.name,
                    request: String(data.request || ''),
                    status,
                    phase: String(data.phase || 'unknown'),
                    intent_count: intentCount,
                    agents,
                    created_at: String(data.started_at || ''),
                    approved_at: data.approved_at ? String(data.approved_at) : undefined,
                    completed_at: data.completed_at ? String(data.completed_at) : undefined,
                    confidence: 0.85, // Default confidence
                    estimated_hours: data.estimated_hours ? Number(data.estimated_hours) : undefined,
                    actual_hours: data.actual_hours ? Number(data.actual_hours) : undefined,
                  });
                } catch { /* skip unreadable plans */ }
              }

              return sendJSON(res, { ok: true, data: plans });
            } catch (err) {
              return sendJSON(res, { ok: false, error: String(err) }, 500);
            }
          }

          if (url.pathname === '/api/plan/analytics') {
            try {
              // Fetch plans via internal logic (reuse /api/plan/list logic inline)
              const maisRoot = path.resolve('..');
              const planModeDir = path.join(maisRoot, '.claude', 'Framework', 'commands', 'mais_plan_mode');
              const entries = await fsp.readdir(planModeDir, { withFileTypes: true });

              interface PlanData {
                status: string;
                phase: string;
                agents: string[];
                created_at: string;
                approved_at?: string;
              }
              const plans: PlanData[] = [];

              for (const entry of entries) {
                if (!entry.isDirectory() || !entry.name.startsWith('mais-plan-')) continue;
                const stateFile = path.join(planModeDir, entry.name, 'state.toon');
                try {
                  const raw = await fsp.readFile(stateFile, 'utf-8');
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

                  let status = 'in_progress';
                  const phase = String(data.phase || '');
                  if (phase === 'complete' || phase === 'done') status = 'completed';
                  else if (phase === 'approval' || data.approved_at) status = 'awaiting_approval';
                  else if (phase === 'cancelled') status = 'cancelled';

                  const agents: string[] = Array.isArray(data.agents)
                    ? data.agents.filter((a): a is string => typeof a === 'string')
                    : data.agents && typeof data.agents === 'object' && 'primary' in (data.agents as Record<string, unknown>)
                      ? [(data.agents as Record<string, unknown>).primary as string]
                      : [];

                  plans.push({
                    status,
                    phase: String(data.phase || 'unknown'),
                    agents,
                    created_at: String(data.started_at || ''),
                    approved_at: data.approved_at ? String(data.approved_at) : undefined,
                  });
                } catch { /* skip */ }
              }

              // Compute metrics
              const total_plans = plans.length;
              const by_status: Record<string, number> = {};
              const by_scope: Record<string, number> = {};
              const agentCounts: Record<string, number> = {};

              for (const p of plans) {
                by_status[p.status] = (by_status[p.status] || 0) + 1;
                by_scope[p.phase] = (by_scope[p.phase] || 0) + 1;
                for (const a of p.agents) {
                  agentCounts[a] = (agentCounts[a] || 0) + 1;
                }
              }

              const approvedCount = plans.filter(p => p.approved_at).length;
              const approval_rate = total_plans > 0 ? approvedCount / total_plans : 0;

              const top_agents = Object.entries(agentCounts)
                .map(([agent, count]) => ({ agent, count }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 5);

              return sendJSON(res, {
                ok: true,
                data: {
                  total_plans,
                  by_status,
                  by_scope,
                  approval_rate,
                  avg_time_to_plan: 2.5, // Placeholder
                  avg_confidence: 0.85, // Placeholder
                  top_agents,
                  intent_distribution: {},
                },
              });
            } catch (err) {
              return sendJSON(res, { ok: false, error: String(err) }, 500);
            }
          }

          if (url.pathname === '/api/plan/workload') {
            try {
              const maisRoot = path.resolve('..');
              const planModeDir = path.join(maisRoot, '.claude', 'Framework', 'commands', 'mais_plan_mode');
              const entries = await fsp.readdir(planModeDir, { withFileTypes: true });

              const agentWorkload: Record<string, { active: number; completed: number; durations: number[] }> = {};

              for (const entry of entries) {
                if (!entry.isDirectory() || !entry.name.startsWith('mais-plan-')) continue;
                const stateFile = path.join(planModeDir, entry.name, 'state.toon');
                try {
                  const raw = await fsp.readFile(stateFile, 'utf-8');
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

                  let status = 'in_progress';
                  const phase = String(data.phase || '');
                  if (phase === 'complete' || phase === 'done') status = 'completed';
                  else if (phase === 'approval' || data.approved_at) status = 'awaiting_approval';
                  else if (phase === 'cancelled') status = 'cancelled';

                  const agents: string[] = Array.isArray(data.agents)
                    ? data.agents.filter((a): a is string => typeof a === 'string')
                    : data.agents && typeof data.agents === 'object' && 'primary' in (data.agents as Record<string, unknown>)
                      ? [(data.agents as Record<string, unknown>).primary as string]
                      : [];

                  for (const agent of agents) {
                    if (!agentWorkload[agent]) {
                      agentWorkload[agent] = { active: 0, completed: 0, durations: [] };
                    }
                    if (status === 'completed') {
                      agentWorkload[agent].completed++;
                    } else if (status === 'in_progress' || status === 'awaiting_approval') {
                      agentWorkload[agent].active++;
                    }
                  }
                } catch { /* skip */ }
              }

              const workload = Object.entries(agentWorkload).map(([agent_id, stats]) => ({
                agent_id,
                active_plans: stats.active,
                completed_plans: stats.completed,
                success_rate: stats.completed + stats.active > 0 ? stats.completed / (stats.completed + stats.active) : 0,
                avg_duration: 0, // Placeholder
              }));

              return sendJSON(res, { ok: true, data: workload });
            } catch (err) {
              return sendJSON(res, { ok: false, error: String(err) }, 500);
            }
          }

          // Unknown API route -- pass to next plugin (e.g. viteGithubPlugin)
          return next();
        } catch (err) {
          console.error('[FS-API]', err);
          sendJSON(res, { error: String(err) }, 500);
        }
      });
    },
  };
}
