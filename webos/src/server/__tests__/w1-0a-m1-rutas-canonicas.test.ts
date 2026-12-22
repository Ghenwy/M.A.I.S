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
 * Plantilla: la PoC de Seguridad de W.1.0a (zz-sec-review).
 *
 * QA-W10a-03 (QA de b885f7a): mismo orden de plugins que vite.config.ts
 * (health → guardia → token → audit/cleancode) y, al final, un centinela
 * CATCH-ALL que registra cualquier next() que salga de la guardia. Las rutas
 * candidatas a /api no canónicas deben dar exactamente 400 non_canonical_path,
 * sin next() y sin ACAO en ningún caso. Al final, los 47 casos de QA
 * (qa-w1-0a-m1-extra, de la evidencia de QA sobre b885f7a): rutas
 * límite, forma absoluta, %2F, %00, /api/./, OPTIONS, rate limiter y sin PTY.
 *
 * Vite 8 (desde la 7): el filtro de Host y el CORS de Vite van ANTES que los
 * middlewares de los plugins. Por eso hay dos servidores con la guardia real:
 *   - `port`: la guardia como única barrera (`allowedHosts: true`). Todo lo
 *     anterior se sigue comprobando aquí tal cual, también con Host ajeno.
 *   - `frontPort`: la configuración real (filtro de Host de Vite activo). Un
 *     Host ajeno recibe el 403 de Vite y no llega a la guardia; con Host propio
 *     la guardia responde igual que en `port`.
 * En los dos el CORS de Vite está apagado (`cors: false`, como en
 * vite.config.ts): si no, Vite daría ACAO a cualquier origen localhost y
 * contestaría los preflight antes que la guardia.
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

let frontServer: http.Server;
let frontPort = 0;
let frontVite: typeof vite;
const frontHits: string[] = [];

let isoServer: http.Server;
let isoPort = 0;
let isoVite: typeof vite;
const nextHits: string[] = [];

function rawTo(p: number, head: string | Buffer): Promise<{ status: number; text: string }> {
  return new Promise((resolve) => {
    const s = net.connect(p, '127.0.0.1', () => s.write(head));
    let buf = '';
    let fin = false;
    const done = () => { if (fin) return; fin = true; resolve({ status: Number(buf.split(' ')[1]) || 0, text: buf }); };
    s.on('data', (d) => { buf += d; });
    s.on('end', done);
    s.on('error', done);
    setTimeout(() => { s.destroy(); done(); }, 3000);
  });
}

function raw(lines: string[]): Promise<{ status: number; text: string }> {
  return rawTo(port, lines.join('\r\n') + '\r\n\r\n');
}

const hasAcao = (text: string) => /access-control-allow-origin/i.test(text.split('\r\n\r\n')[0]);
const acaoValue = (text: string) => (text.split('\r\n\r\n')[0].match(/access-control-allow-origin: ([^\r]+)/i) || [])[1];

async function mkVite(plugins: unknown[], guardAlone = true) {
  const { createServer } = await import('vite');
  return (await createServer({
    configFile: false,
    root: viteRoot,
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false, ws: false, cors: false, ...(guardAlone ? { allowedHosts: true } : {}) } as never,
    optimizeDeps: { noDiscovery: true, include: [] },
    plugins: plugins as never,
  })) as unknown as typeof vite;
}

beforeAll(async () => {
  process.env[TOKEN_ENV] = token;
  delete process.env.JWT_SECRET;
  delete process.env.WEBOS_ALLOWED_ORIGINS;
  viteRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'w1-0a-m1-'));
  const { viteFilesystemPlugin } = await import('../vite-fs-plugin.ts');
  const { viteTokenRoutesPlugin } = await import('../../api/token-routes.ts');
  const { viteHealthPlugin } = await import('../vite-health-plugin.ts');
  // Mismo orden que vite.config.ts (sin svelte, PTY ni github).
  vite = await mkVite([
    viteHealthPlugin(),
    viteFilesystemPlugin(),
    viteTokenRoutesPlugin(),
    {
      name: 'centinela-audit-cleancode',
      configureServer(s: { middlewares: { use: (...a: unknown[]) => void } }) {
        const sentinel = (family: string) => (req: http.IncomingMessage, res: http.ServerResponse) => {
          hits.push(`${family} ${req.method} ${(req as { originalUrl?: string }).originalUrl ?? req.url}`);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end('{"ok":true,"sentinel":"' + family + '"}');
        };
        // Mismos prefijos que vite-audit-plugin.ts y vite-cleancode-plugin.ts.
        s.middlewares.use('/api/audit/scheduler/run-now', sentinel('audit-run-now'));
        s.middlewares.use('/api/audit', sentinel('audit'));
        s.middlewares.use('/api/cleancode', sentinel('cleancode'));
        // QA-W10a-03: catch-all final. Si la guardia llama a next(), se ve aquí (299).
        s.middlewares.use((req: http.IncomingMessage, res: http.ServerResponse) => {
          nextHits.push(`${req.method} ${(req as { originalUrl?: string }).originalUrl ?? req.url}`);
          res.writeHead(299, { 'Content-Type': 'application/json' });
          res.end('{"sentinel":"catch-all"}');
        });
      },
    },
  ]);
  server = http.createServer(vite!.middlewares);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  port = (server.address() as AddressInfo).port;
  // Configuración real: filtro de Host de Vite delante de la guardia.
  const front = await mkVite([
    viteHealthPlugin(),
    viteFilesystemPlugin(),
    viteTokenRoutesPlugin(),
    {
      name: 'centinela-front',
      configureServer(s: { middlewares: { use: (...a: unknown[]) => void } }) {
        s.middlewares.use((req: http.IncomingMessage, res: http.ServerResponse) => {
          frontHits.push(`${req.method} ${(req as { originalUrl?: string }).originalUrl ?? req.url}`);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end('{"ok":true,"sentinel":"front"}');
        });
      },
    },
  ], false);
  if (!front) throw new Error('el servidor de Vite con la configuración real no arrancó');
  frontVite = front;
  frontServer = http.createServer(front.middlewares);
  await new Promise<void>((r) => frontServer.listen(0, '127.0.0.1', r));
  frontPort = (frontServer.address() as AddressInfo).port;
  // Plugin de token aislado (sin guardia), para el OPTIONS 204.
  isoVite = await mkVite([viteTokenRoutesPlugin()]);
  isoServer = http.createServer(isoVite!.middlewares);
  await new Promise<void>((r) => isoServer.listen(0, '127.0.0.1', r));
  isoPort = (isoServer.address() as AddressInfo).port;
}, 60_000);

afterAll(async () => {
  for (const srv of [server, frontServer, isoServer]) {
    srv?.closeAllConnections?.();
    await new Promise((r) => srv?.close(r));
  }
  await vite?.close();
  await frontVite?.close();
  await isoVite?.close();
  fs.rmSync(viteRoot, { recursive: true, force: true });
  for (const [k, v] of [[TOKEN_ENV, saved.key], ['JWT_SECRET', saved.jwt], ['WEBOS_ALLOWED_ORIGINS', saved.origins]] as const) {
    if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
});

beforeEach(() => {
  hits.length = 0;
  tokenHits.length = 0;
  nextHits.length = 0;
  frontHits.length = 0;
});

const own = () => `127.0.0.1:${port}`;

describe('W.1.0a M1: controles (el enrutado llega a los centinelas)', () => {
  it('ruta canónica con Origin exacto llega al centinela de audit (200)', async () => {
    const r = await raw([`GET /api/audit/scheduler/status HTTP/1.1`, `Host: ${own()}`, `Origin: http://${own()}`, 'Connection: close']);
    expect(r.status).toBe(200);
    expect(hits).toEqual(['audit GET /api/audit/scheduler/status']);
    expect(nextHits).toEqual([]);
  });

  it('ruta canónica sin Origin ni credencial → 401 y el centinela no se ejecuta', async () => {
    const r = await raw([`POST /api/audit/scheduler/run-now HTTP/1.1`, `Host: ${own()}`, 'Content-Length: 0', 'Connection: close']);
    expect(r.status).toBe(401);
    expect(hits).toEqual([]);
    expect(nextHits).toEqual([]);
    expect(hasAcao(r.text)).toBe(false);
  });

  it('ruta canónica sin Origin con el token local llega al centinela (200)', async () => {
    const r = await raw([`GET /api/cleancode/violations HTTP/1.1`, `Host: ${own()}`, `X-API-Key: ${token}`, 'Connection: close']);
    expect(r.status).toBe(200);
    expect(hits).toEqual(['cleancode GET /api/cleancode/violations']);
    expect(nextHits).toEqual([]);
    expect(hasAcao(r.text)).toBe(false);
  });
});

// expect: 'guard400' (por defecto) = 400 non_canonical_path de la guardia, sin next();
// 'not-api' = connect no la trata como /api: puede llegar al catch-all, pero nunca a un manejador.
type Case = { name: string; method: string; target: string; host?: 'own' | 'evil'; origin?: 'evil' | 'other-port' | 'own' | 'none'; key?: boolean; expect?: 'guard400' | 'not-api' };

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
  { name: 'POST //api/audit/run', method: 'POST', target: '//api/audit/run', host: 'evil', expect: 'not-api' },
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
    expect(r.text).not.toContain('"sentinel":"audit');
    expect(r.text).not.toContain('"sentinel":"cleancode"');
    expect(hits).toEqual([]);
    expect(tokenHits).toEqual([]);
    // QA-W10a-03: sin ACAO en todos los casos.
    expect(hasAcao(r.text)).toBe(false);
    if ((c.expect ?? 'guard400') === 'guard400') {
      // QA-W10a-03: exactamente 400 non_canonical_path y sin next().
      expect(r.status).toBe(400);
      expect(r.text).toContain('non_canonical_path');
      expect(nextHits).toEqual([]);
    }
  });

  it('las rutas /api candidatas no canónicas responden 400 non_canonical_path', async () => {
    const r = await raw([`POST /API/audit/scheduler/run-now HTTP/1.1`, 'Host: evil.example', 'Origin: http://evil.example', 'Content-Length: 0', 'Connection: close']);
    expect(r.status).toBe(400);
    expect(r.text).toContain('non_canonical_path');
    expect(hasAcao(r.text)).toBe(false);
    expect(nextHits).toEqual([]);
  });

  it('OPTIONS /api/token/* sin Origin lo corta la guardia (403), no el 204 de token-routes', async () => {
    const r = await raw([`OPTIONS /api/token/snapshot HTTP/1.1`, `Host: ${own()}`, 'Connection: close']);
    expect(r.status).toBe(403);
    expect(hasAcao(r.text)).toBe(false);
    expect(nextHits).toEqual([]);
    expect(tokenHits).toEqual([]);
  });
});

// ─── QA-W10a-03: los 47 casos de QA (qa-w1-0a-m1-extra.test.ts de b885f7a) ───

type QaCase = {
  target: string;
  method?: string;
  host?: 'evil' | 'own';
  origin?: 'evil' | 'own' | 'other';
  expect: 'guard400' | 'guard-deny' | 'vite400' | 'sentinel' | 'not-handler';
};
const EVIL = { host: 'evil' as const, origin: 'evil' as const };
const QA_CASES: QaCase[] = [
  { target: '/api/', ...EVIL, expect: 'guard-deny' },
  { target: '/api/', expect: 'guard-deny' },
  { target: '/api?x=1', ...EVIL, expect: 'guard400' },
  { target: '/api', ...EVIL, expect: 'guard400' },
  { target: '/API', ...EVIL, expect: 'guard400' },
  { target: '/API/', ...EVIL, expect: 'guard400' },
  { target: '/api.json', ...EVIL, expect: 'guard400' },
  { target: '/apiary/audit', ...EVIL, expect: 'not-handler' },
  { target: '/api/Audit/scheduler/status', origin: 'own', expect: 'guard400' },
  { target: '/api/audit/report/T123', origin: 'own', expect: 'sentinel' },
  { target: '/api/audit/report/2026-11-27T21-00-00-000Z', origin: 'own', expect: 'sentinel' },
  { target: '/api/audit/report/T123', ...EVIL, expect: 'guard-deny' },
  { target: '/api/audit/..%2f..%2fx', method: 'POST', ...EVIL, expect: 'guard400' },
  { target: '/api/audit/..%2F..%2Fx', method: 'POST', ...EVIL, expect: 'guard400' },
  { target: '/api%2Faudit/run', method: 'POST', ...EVIL, expect: 'guard400' },
  { target: '/api/audit/%2e', method: 'POST', ...EVIL, expect: 'guard400' },
  { target: '/api/audit%00/run', method: 'POST', ...EVIL, expect: 'guard400' },
  { target: '/api/audit/run%00', method: 'POST', ...EVIL, expect: 'guard400' },
  { target: '/api;/audit/run', method: 'POST', ...EVIL, expect: 'not-handler' },
  { target: '/api/audit;x/run', method: 'POST', ...EVIL, expect: 'guard-deny' },
  { target: '/api/audit;x/run', method: 'POST', origin: 'own', expect: 'not-handler' },
  { target: '//api/audit/run', method: 'POST', ...EVIL, expect: 'not-handler' },
  { target: '//api/audit/run', method: 'POST', origin: 'own', expect: 'not-handler' },
  { target: '///api/audit/run', method: 'POST', ...EVIL, expect: 'not-handler' },
  { target: '/api/./audit', method: 'POST', ...EVIL, expect: 'guard400' },
  { target: '/api/audit/.', method: 'POST', ...EVIL, expect: 'guard400' },
  { target: '/api/audit/run/', method: 'POST', ...EVIL, expect: 'guard-deny' },
  { target: '/api/audit/run?p=/../../x', method: 'POST', ...EVIL, expect: 'guard-deny' },
  // Vite 8 rechaza él mismo (400, sin cuerpo) una línea de petición con `#`: no llega a la guardia.
  { target: '/api/audit/run#x', method: 'POST', ...EVIL, expect: 'vite400' },
  { target: '/%EF%BD%81%EF%BD%90%EF%BD%89/audit/run', method: 'POST', ...EVIL, expect: 'not-handler' },
  { target: '/AP%C4%B0/audit/run', method: 'POST', ...EVIL, expect: 'not-handler' },
  { target: '/%2561pi/audit/run', method: 'POST', ...EVIL, expect: 'not-handler' },
  { target: '/%61%70%69/audit/run', method: 'POST', ...EVIL, expect: 'guard400' },
  { target: '/api/%E2%80%8Baudit/run', method: 'POST', ...EVIL, expect: 'guard400' },
  { target: 'http://evil.example/api/audit/run', method: 'POST', ...EVIL, expect: 'guard400' },
  { target: 'http://evil.example/API/audit/run', method: 'POST', ...EVIL, expect: 'guard400' },
  { target: '/api/TOKEN/snapshot', method: 'POST', ...EVIL, expect: 'guard400' },
  { target: '/api/token/%73napshot', method: 'POST', ...EVIL, expect: 'guard400' },
  { target: '/api/token/Snapshot', method: 'POST', origin: 'own', expect: 'not-handler' },
  { target: '/api/audit/run', method: 'HEAD', ...EVIL, expect: 'guard-deny' },
  { target: '/api/cleancode/violations', origin: 'other', expect: 'guard-deny' },
];

function qaReq(method: string, target: string, c: Pick<QaCase, 'host' | 'origin'>) {
  const lines = [`${method} ${target} HTTP/1.1`, `Host: ${c.host === 'evil' ? 'evil.example' : own()}`];
  if (c.origin === 'evil') lines.push('Origin: http://evil.example');
  if (c.origin === 'own') lines.push(`Origin: http://${own()}`);
  if (c.origin === 'other') lines.push('Origin: http://localhost:9999');
  if (method === 'POST') lines.push('Content-Length: 0');
  lines.push('Connection: close');
  return raw(lines);
}

describe('QA-W10a-03: rutas límite de QA (41 casos)', () => {
  it.each(QA_CASES.map((c, i) => ({ ...c, i, method: c.method ?? 'GET' })))('QA #$i $method $target → $expect', async (c) => {
    const r = await qaReq(c.method, c.target, c);
    // ACAO solo con Origin exacto, y entonces con ese mismo valor.
    if (c.origin === 'own') {
      const v = acaoValue(r.text);
      if (v) expect(v).toBe(`http://${own()}`);
    } else {
      expect(hasAcao(r.text)).toBe(false);
    }
    expect(tokenHits).toEqual([]);
    if (c.expect === 'sentinel') {
      expect(r.status).toBe(200);
      expect(hits).toHaveLength(1);
      expect(nextHits).toEqual([]);
      return;
    }
    expect(hits).toEqual([]);
    if (c.expect === 'guard400') {
      expect(r.status).toBe(400);
      expect(r.text).toContain('non_canonical_path');
      expect(nextHits).toEqual([]);
    }
    if (c.expect === 'guard-deny') {
      expect([401, 403]).toContain(r.status);
      expect(nextHits).toEqual([]);
    }
    if (c.expect === 'vite400') {
      expect(r.status).toBe(400);
      expect(r.text).not.toContain('non_canonical_path');
      expect(nextHits).toEqual([]);
    }
    if (c.expect === 'not-handler') {
      expect(r.status).not.toBe(200);
    }
  });
});

// ─── Vite 8: filtro de Host de Vite delante, guardia detrás (configuración real) ───

const frontOwn = () => `127.0.0.1:${frontPort}`;
const frontRaw = (lines: string[]) => rawTo(frontPort, lines.join('\r\n') + '\r\n\r\n');
const EVIL_HOST_TARGETS = [
  ...BYPASS_CASES.filter((c) => c.host === 'evil').map((c) => ({ method: c.method, target: c.target })),
  ...QA_CASES.filter((c) => c.host === 'evil').map((c) => ({ method: c.method ?? 'GET', target: c.target })),
  { method: 'GET', target: '/api/audit/scheduler/status' },
  { method: 'POST', target: '/api/token/snapshot' },
  { method: 'GET', target: '/' },
];

describe('Vite delante de la guardia (configuración real de vite.config.ts)', () => {
  it('vite.config.ts apaga el CORS de Vite y no abre allowedHosts', () => {
    const config = fs.readFileSync(path.resolve(__dirname, '..', '..', '..', 'vite.config.ts'), 'utf8');
    expect(config).toMatch(/server:\s*\{[^}]*cors:\s*false/);
    expect(config).not.toMatch(/allowedHosts/);
  });

  it.each(EVIL_HOST_TARGETS)('Host ajeno, $method $target → 403 de Vite, sin ACAO y sin llegar a nada', async (c) => {
    const lines = [`${c.method} ${c.target} HTTP/1.1`, 'Host: evil.example', 'Origin: http://evil.example'];
    if (c.method === 'POST') lines.push('Content-Length: 0');
    lines.push('Connection: close');
    const r = await frontRaw(lines);
    // Una línea de petición con `#` la corta Vite antes incluso de mirar el Host (400).
    expect(r.status).toBe(c.target.includes('#') ? 400 : 403);
    expect(hasAcao(r.text)).toBe(false);
    expect(r.text).not.toContain('"sentinel"');
    expect(frontHits).toEqual([]);
    expect(tokenHits).toEqual([]);
  });

  it('Host ajeno con el token local válido → 403 igualmente', async () => {
    const r = await frontRaw(['GET /api/cleancode/violations HTTP/1.1', 'Host: evil.example', `X-API-Key: ${token}`, 'Connection: close']);
    expect(r.status).toBe(403);
    expect(frontHits).toEqual([]);
  });

  it('Host propio y ruta no canónica → sigue respondiendo la guardia (400 non_canonical_path)', async () => {
    const r = await frontRaw(['POST /API/audit/scheduler/run-now HTTP/1.1', `Host: ${frontOwn()}`, `Origin: http://${frontOwn()}`, 'Content-Length: 0', 'Connection: close']);
    expect(r.status).toBe(400);
    expect(r.text).toContain('non_canonical_path');
    expect(hasAcao(r.text)).toBe(false);
    expect(frontHits).toEqual([]);
  });

  it('Host propio, ruta canónica sin Origin ni credencial → 401 de la guardia', async () => {
    const r = await frontRaw(['POST /api/audit/scheduler/run-now HTTP/1.1', `Host: ${frontOwn()}`, 'Content-Length: 0', 'Connection: close']);
    expect(r.status).toBe(401);
    expect(hasAcao(r.text)).toBe(false);
    expect(frontHits).toEqual([]);
  });

  it('Host propio y Origin exacto → pasa la guardia (control: el servidor real enruta)', async () => {
    const r = await frontRaw(['GET /api/audit/scheduler/status HTTP/1.1', `Host: ${frontOwn()}`, `Origin: http://${frontOwn()}`, 'Connection: close']);
    expect(r.status).toBe(200);
    expect(frontHits).toEqual(['GET /api/audit/scheduler/status']);
  });

  it('Origin de otro puerto de localhost → lo niega la guardia y Vite no añade ACAO', async () => {
    const r = await frontRaw(['GET /api/cleancode/violations HTTP/1.1', `Host: ${frontOwn()}`, 'Origin: http://localhost:9999', 'Connection: close']);
    expect([401, 403]).toContain(r.status);
    expect(hasAcao(r.text)).toBe(false);
    expect(frontHits).toEqual([]);
  });

  it('preflight con Origin de otro puerto de localhost → 403 de la guardia, no el 204 con ACAO de Vite', async () => {
    const r = await frontRaw(['OPTIONS /api/token/snapshot HTTP/1.1', `Host: ${frontOwn()}`, 'Origin: http://localhost:9999', 'Access-Control-Request-Method: POST', 'Connection: close']);
    expect(r.status).toBe(403);
    expect(hasAcao(r.text)).toBe(false);
    expect(tokenHits).toEqual([]);
  });
});

describe('QA-W10a-03: casos sueltos de QA (6 casos)', () => {
  it('QA: UTF-8 crudo (fullwidth) en la línea de petición no llega a ningún manejador', async () => {
    const r = await rawTo(port, Buffer.concat([
      Buffer.from('POST /'),
      Buffer.from('ａｐｉ', 'utf8'),
      Buffer.from('/audit/run HTTP/1.1\r\nHost: evil.example\r\nContent-Length: 0\r\nConnection: close\r\n\r\n'),
    ]));
    expect(r.status).not.toBe(200);
    expect(hits).toEqual([]);
    expect(tokenHits).toEqual([]);
  });

  it('QA: health va antes de la guardia (previo, QA-W10a-04): /API/HEALTH y /api/health/detailed no llegan a audit ni a cleancode', async () => {
    await qaReq('GET', '/API/HEALTH', EVIL);
    await qaReq('GET', '/api/health/detailed', EVIL);
    expect(hits).toEqual([]);
    expect(tokenHits).toEqual([]);
  });

  it('QA: OPTIONS de token-routes con la configuración completa: sin Origin 403, Origin exacto 204, Origin ajeno 403', async () => {
    const a = await qaReq('OPTIONS', '/api/token/snapshot', {});
    const b = await qaReq('OPTIONS', '/api/token/snapshot', { origin: 'own' });
    const c = await raw([`OPTIONS /api/token/snapshot HTTP/1.1`, `Host: ${own()}`, 'Origin: http://localhost:5173', 'Connection: close']);
    expect(a.status).toBe(403);
    expect(hasAcao(a.text)).toBe(false);
    expect(b.status).toBe(204);
    const v = acaoValue(b.text);
    if (v) expect(v).toBe(`http://${own()}`);
    expect(c.status).toBe(403);
    expect(hasAcao(c.text)).toBe(false);
    expect(tokenHits).toEqual([]);
  });

  it('QA: OPTIONS con el plugin de token aislado: 204 sin ACAO, con y sin Origin', async () => {
    const a = await rawTo(isoPort, `OPTIONS /api/token/snapshot HTTP/1.1\r\nHost: 127.0.0.1:${isoPort}\r\nConnection: close\r\n\r\n`);
    const b = await rawTo(isoPort, `OPTIONS /api/token/snapshot HTTP/1.1\r\nHost: 127.0.0.1:${isoPort}\r\nOrigin: http://localhost:5173\r\nConnection: close\r\n\r\n`);
    expect(a.status).toBe(204);
    expect(hasAcao(a.text)).toBe(false);
    expect(b.status).toBe(204);
    expect(hasAcao(b.text)).toBe(false);
  });

  it('QA: node-pty (pty.node) no está cargado en el proceso', () => {
    const maps = fs.readFileSync('/proc/self/maps', 'utf8');
    expect(maps.includes('pty.node')).toBe(false);
  });

  // Último a propósito: deja el rate limiter agotado para esta IP.
  it('QA: los 400 no cuentan en el rate limiter (600 no canónicas y luego una canónica da 200; las canónicas sí llegan a 429)', async () => {
    let s400 = 0;
    for (let i = 0; i < 600; i++) {
      const r = await qaReq('GET', '/API/audit/report/x', EVIL);
      if (r.status === 400) s400++;
    }
    const after = await qaReq('GET', '/api/audit/report/T1', { origin: 'own' });
    let first429 = -1;
    for (let i = 0; i < 520; i++) {
      const r = await qaReq('GET', '/api/audit/report/T1', { origin: 'own' });
      if (r.status === 429) { first429 = i + 2; break; }
    }
    expect(s400).toBe(600);
    expect(after.status).toBe(200);
    expect(first429).toBeGreaterThan(0);
  }, 120_000);
});
