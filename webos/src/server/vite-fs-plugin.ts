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

const ALLOWED_ROOTS = ['/home', '/etc', '/var', '/tmp', '/usr', '/opt', '/root'];

const rateLimitMap = new Map<string, { count: number; reset: number }>();
const RATE_LIMIT = 500;
const RATE_WINDOW = 60_000;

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
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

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

          if (req.method === 'POST' && url.pathname === '/api/fs/write') {
            const body = await parseBody(req);
            if (!isPathAllowed(body.path)) {
              return sendJSON(res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: body.path } }, 403);
            }
            const dir = path.dirname(body.path);
            await fsp.mkdir(dir, { recursive: true });
            await fsp.writeFile(body.path, body.content || '');
            return sendJSON(res, { ok: true });
          }

          if (req.method === 'POST' && url.pathname === '/api/fs/mkdir') {
            const body = await parseBody(req);
            if (!isPathAllowed(body.path)) {
              return sendJSON(res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: body.path } }, 403);
            }
            await fsp.mkdir(body.path, { recursive: true });
            return sendJSON(res, { ok: true });
          }

          if (req.method === 'POST' && url.pathname === '/api/fs/delete') {
            const body = await parseBody(req);
            if (!isPathAllowed(body.path)) {
              return sendJSON(res, { ok: false, error: { code: 'PERMISSION_DENIED', message: 'Path not allowed', path: body.path } }, 403);
            }
            await fsp.rm(body.path, { recursive: true, force: true });
            return sendJSON(res, { ok: true });
          }

          // ========== SHELL EXEC ENDPOINT ==========

          if (req.method === 'POST' && url.pathname === '/api/shell/exec') {
            const body = await parseBody(req);
            const cmd = (body.cmd || '').trim();
            const cwd = body.cwd || os.homedir();

            if (!cmd) {
              return sendJSON(res, { ok: false, error: 'Missing cmd' }, 400);
            }

            if (!isPathAllowed(cwd)) {
              return sendJSON(res, { ok: false, error: 'Working directory not allowed' }, 403);
            }

            try {
              const { execFile } = await import('node:child_process');
              const result = await new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
                const args = (body.args || '').split('\x00').filter(Boolean);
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
