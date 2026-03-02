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
 *   GET  /api/system/metrics
 *   GET  /api/system/info
 */
import type { Plugin } from 'vite';
import * as fs from 'node:fs';
import * as fsp from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';

const ALLOWED_ROOTS = ['/home', '/etc', '/var', '/tmp', '/usr', '/opt', '/root'];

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

        res.setHeader('Access-Control-Allow-Origin', '*');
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
              },
            });
          }

          // Unknown API route
          sendJSON(res, { error: 'Not found' }, 404);
        } catch (err) {
          console.error('[FS-API]', err);
          sendJSON(res, { error: String(err) }, 500);
        }
      });
    },
  };
}
