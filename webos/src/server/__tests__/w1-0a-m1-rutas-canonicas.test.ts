// @vitest-environment node
/**
 * W.1.0a — M1 (revisión de Seguridad de d63c76f): la guardia de /api no se
 * puede saltar con mayúsculas, segmentos `..`, `//`, `\` ni codificaciones.
 *
 * Caja negra sobre el enrutador REAL de Vite: `createServer` de Vite en
 * `middlewareMode` (sin hmr ni ws), con la guardia real de vite-fs-plugin y el
 * plugin real de token, servido por http en 127.0.0.1:0. Detrás de la guardia
 * hay centinelas montados con `server.middlewares.use('/api/audit', …)` y
 * `'/api/cleancode'`, igual que los plugins reales de audit y cleancode, así
 * que el enrutado (connect: URL cruda y sin distinguir mayúsculas) es el real.
 * Los manejadores de token están simulados. No se carga el plugin PTY ni se
 * abre ninguna shell. Las peticiones van por socket crudo para que la URL
 * llegue tal cual (sin que el cliente la normalice).
 *
 * Plantilla: borradores/seguridad/poc-W1.0a/zz-sec-review.test.ts.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as http from 'node:http';
import * as net from 'node:net';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';

vi.mock('../graceful-shutdown', () => ({ setupGracefulShutdown: vi.fn() }));

const tokenHits: string[] = [];
const tokenHandler = (name: string) => vi.fn(async (req: http.IncomingMessage, res: http.ServerResponse) => {
  tokenHits.push(`${name} ${req.method} ${req.url}`);
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end('{"ok":true,"sentinel":"token"}');
});
vi.mock('../../api/token-capabilities/usage-trends', () => ({ handleUsageTrends: tokenHandler('usage-trends') }));
vi.mock('../../api/token-capabilities/audit-status', () => ({ handleAuditStatus: tokenHandler('audit-status') }));
vi.mock('../../api/token-capabilities/snapshot', () => ({ handleSnapshot: tokenHandler('snapshot') }));
vi.mock('../../api/token-capabilities/file-ages', () => ({ handleFileAges: tokenHandler('file-ages') }));
vi.mock('../../api/token-capabilities/schedule-run-now', () => ({ handleRunNow: tokenHandler('run-now') }));

const TOKEN_ENV = 'WEBOS_API_KEY';
const saved = { key: process.env[TOKEN_ENV], jwt: process.env.JWT_SECRET, origins: process.env.WEBOS_ALLOWED_ORIGINS };
// Token de prueba generado en cada ejecución; nunca se imprime.
const token = randomBytes(32).toString('hex');

let server: http.Server;
let port = 0;
let vite: { close: () => Promise<void>; middlewares: http.RequestListener } | undefined;
let viteRoot = '';
const hits: string[] = [];

function raw(lines: string[]): Promise<{ status: number; text: string }> {
  return new Promise((resolve) => {
    const s = net.connect(port, '127.0.0.1', () => s.write(lines.join('\r\n') + '\r\n\r\n'));
    let buf = '';
    const done = () => resolve({ status: Number(buf.split(' ')[1]) || 0, text: buf });
    s.on('data', (d) => { buf += d; });
    s.on('end', done);
    s.on('error', done);
    setTimeout(() => { s.destroy(); done(); }, 3000);
  });
}

beforeAll(async () => {
  process.env[TOKEN_ENV] = token;
  delete process.env.JWT_SECRET;
  delete process.env.WEBOS_ALLOWED_ORIGINS;
  viteRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'w1-0a-m1-'));
  const { createServer } = await import('vite');
  const { viteFilesystemPlugin } = await import('../vite-fs-plugin');
  const { viteTokenRoutesPlugin } = await import('../../api/token-routes');
  vite = (await createServer({
    configFile: false,
    root: viteRoot,
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false, ws: false } as never,
    optimizeDeps: { noDiscovery: true, include: [] },
    plugins: [
      viteFilesystemPlugin(),
      viteTokenRoutesPlugin(),
      {
        name: 'centinela-audit-cleancode',
        configureServer(s) {
          const sentinel = (family: string) => (req: http.IncomingMessage, res: http.ServerResponse) => {
            hits.push(`${family} ${req.method} ${(req as { originalUrl?: string }).originalUrl ?? req.url}`);
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end('{"ok":true,"sentinel":"' + family + '"}');
          };
          // Mismos prefijos que vite-audit-plugin.ts y vite-cleancode-plugin.ts.
          s.middlewares.use('/api/audit/scheduler/run-now', sentinel('audit-run-now'));
          s.middlewares.use('/api/audit', sentinel('audit'));
          s.middlewares.use('/api/cleancode', sentinel('cleancode'));
        },
      },
    ],
  })) as unknown as typeof vite;
  server = http.createServer(vite!.middlewares);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  port = (server.address() as AddressInfo).port;
}, 60_000);

afterAll(async () => {
  server?.closeAllConnections?.();
  await new Promise((r) => server?.close(r));
  await vite?.close();
  fs.rmSync(viteRoot, { recursive: true, force: true });
  for (const [k, v] of [[TOKEN_ENV, saved.key], ['JWT_SECRET', saved.jwt], ['WEBOS_ALLOWED_ORIGINS', saved.origins]] as const) {
    if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
});

beforeEach(() => {
  hits.length = 0;
  tokenHits.length = 0;
});

const own = () => `127.0.0.1:${port}`;

describe('W.1.0a M1: controles (el enrutado llega a los centinelas)', () => {
  it('ruta canónica con Origin exacto llega al centinela de audit (200)', async () => {
    const r = await raw([`GET /api/audit/scheduler/status HTTP/1.1`, `Host: ${own()}`, `Origin: http://${own()}`, 'Connection: close']);
    expect(r.status).toBe(200);
    expect(hits).toEqual(['audit GET /api/audit/scheduler/status']);
  });

  it('ruta canónica sin Origin ni credencial → 401 y el centinela no se ejecuta', async () => {
    const r = await raw([`POST /api/audit/scheduler/run-now HTTP/1.1`, `Host: ${own()}`, 'Content-Length: 0', 'Connection: close']);
    expect(r.status).toBe(401);
    expect(hits).toEqual([]);
  });

  it('ruta canónica sin Origin con el token local llega al centinela (200)', async () => {
    const r = await raw([`GET /api/cleancode/violations HTTP/1.1`, `Host: ${own()}`, `X-API-Key: ${token}`, 'Connection: close']);
    expect(r.status).toBe(200);
    expect(hits).toEqual(['cleancode GET /api/cleancode/violations']);
  });
});

type Case = { name: string; method: string; target: string; host?: 'own' | 'evil'; origin?: 'evil' | 'other-port' | 'own' | 'none'; key?: boolean };

const BYPASS_CASES: Case[] = [
  // Casos de la revisión de Seguridad
  { name: 'POST /API/audit/scheduler/run-now, Host y Origin ajenos', method: 'POST', target: '/API/audit/scheduler/run-now', host: 'evil', origin: 'evil' },
  { name: 'GET /Api/cleancode/violations, Origin localhost:9999', method: 'GET', target: '/Api/cleancode/violations', origin: 'other-port' },
  { name: 'POST /api/audit/scheduler/run-now/../../../../x, Host ajeno', method: 'POST', target: '/api/audit/scheduler/run-now/../../../../x', host: 'evil' },
  { name: 'POST /api/audit/x/../../../y, Host ajeno', method: 'POST', target: '/api/audit/x/../../../y', host: 'evil' },
  // Mayúsculas
  { name: 'GET /API/audit/report/x sin Origin', method: 'GET', target: '/API/audit/report/x' },
  { name: 'GET /aPi/cleancode/violations con Host ajeno', method: 'GET', target: '/aPi/cleancode/violations', host: 'evil' },
  { name: 'POST /api/AUDIT/run con Origin localhost:9999', method: 'POST', target: '/api/AUDIT/run', origin: 'other-port' },
  { name: 'POST /API/token/snapshot con Host ajeno', method: 'POST', target: '/API/token/snapshot', host: 'evil' },
  { name: 'GET /API/audit/scheduler/status aun con Origin exacto (no canónica)', method: 'GET', target: '/API/audit/scheduler/status', origin: 'own' },
  // Segmentos de punto y barras
  { name: 'POST /api/./audit/run', method: 'POST', target: '/api/./audit/run', host: 'evil' },
  { name: 'POST /api//audit/run', method: 'POST', target: '/api//audit/run', host: 'evil' },
  { name: 'POST //api/audit/run', method: 'POST', target: '//api/audit/run', host: 'evil' },
  { name: 'POST /x/../API/audit/run', method: 'POST', target: '/x/../API/audit/run', host: 'evil' },
  { name: 'POST /api\\audit\\run (barra invertida)', method: 'POST', target: '/api\\audit\\run', host: 'evil' },
  // Codificaciones
  { name: 'POST /api/audit/%2e%2e/audit/run', method: 'POST', target: '/api/audit/%2e%2e/audit/run', host: 'evil' },
  { name: 'POST /api/audit/%2E%2E/%2E%2E/x', method: 'POST', target: '/api/audit/%2E%2E/%2E%2E/x', host: 'evil' },
  { name: 'POST /api%2faudit/run', method: 'POST', target: '/api%2faudit/run', host: 'evil' },
  { name: 'POST /api/audit%2frun', method: 'POST', target: '/api/audit%2frun', host: 'evil' },
  { name: 'POST /%61pi/audit/run', method: 'POST', target: '/%61pi/audit/run', host: 'evil' },
  { name: 'POST /api/%61udit/run', method: 'POST', target: '/api/%61udit/run', host: 'evil' },
  { name: 'POST /api/audit/%252e%252e/x (doble codificación)', method: 'POST', target: '/api/audit/%252e%252e/x', host: 'evil' },
  { name: 'GET /API/token/usage-trends con Origin localhost:9999', method: 'GET', target: '/API/token/usage-trends', origin: 'other-port' },
];

describe('W.1.0a M1: rutas no canónicas no llegan a ningún manejador', () => {
  it.each(BYPASS_CASES)('$name → nunca 200 y ningún manejador se ejecuta', async (c) => {
    const host = c.host === 'evil' ? 'evil.example' : own();
    const lines = [`${c.method} ${c.target} HTTP/1.1`, `Host: ${host}`];
    if (c.origin === 'evil') lines.push('Origin: http://evil.example');
    if (c.origin === 'other-port') lines.push('Origin: http://localhost:9999');
    if (c.origin === 'own') lines.push(`Origin: http://${own()}`);
    if (c.key) lines.push(`X-API-Key: ${token}`);
    if (c.method === 'POST') lines.push('Content-Length: 0');
    lines.push('Connection: close');
    const r = await raw(lines);
    expect(r.status).not.toBe(200);
    expect([400, 401, 403, 404]).toContain(r.status);
    expect(r.text).not.toContain('sentinel');
    expect(hits).toEqual([]);
    expect(tokenHits).toEqual([]);
  });

  it('las rutas /api candidatas no canónicas responden 400 non_canonical_path', async () => {
    const r = await raw([`POST /API/audit/scheduler/run-now HTTP/1.1`, 'Host: evil.example', 'Origin: http://evil.example', 'Content-Length: 0', 'Connection: close']);
    expect(r.status).toBe(400);
    expect(r.text).toContain('non_canonical_path');
    expect(r.text.toLowerCase()).not.toContain('access-control-allow-origin');
  });

  it('OPTIONS /api/token/* sin Origin lo corta la guardia (403), no el 204 de token-routes', async () => {
    const r = await raw([`OPTIONS /api/token/snapshot HTTP/1.1`, `Host: ${own()}`, 'Connection: close']);
    expect(r.status).toBe(403);
    expect(r.text.toLowerCase()).not.toContain('access-control-allow-origin');
  });
});
