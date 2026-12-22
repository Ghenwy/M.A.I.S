// @vitest-environment node
/**
 * W.1.0a — N1 y N2 sobre la API HTTP (AM-54; R4.1, R4.2, R4.6).
 *
 * Monta la guardia real (src/server/api-guard.ts, que el servidor de WebOS pone
 * delante de Vite y de todos sus plugins), el plugin real de fs y el real de token en un servidor
 * HTTP en 127.0.0.1:0 con un despachador mínimo estilo connect. Detrás va un
 * centinela que registra si alguna petición pasó la guardia (en el servidor real
 * ahí estarían los plugins de github, cleancode y audit). No se arranca Vite.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as http from 'node:http';
import { randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { IncomingMessage } from 'node:http';

vi.mock('../graceful-shutdown', () => ({ setupGracefulShutdown: vi.fn() }));

type Handler = (req: http.IncomingMessage, res: http.ServerResponse, next: (err?: unknown) => void) => unknown;
type Layer = { route: string; fn: Handler };

function dispatch(layers: Layer[], req: http.IncomingMessage, res: http.ServerResponse): void {
  const originalUrl = req.url || '/';
  const pathname = new URL(originalUrl, 'http://dispatch.invalid').pathname;
  let index = 0;
  const next = (err?: unknown) => {
    req.url = originalUrl;
    if (err) {
      res.statusCode = 500;
      res.end('error');
      return;
    }
    const layer = layers[index++];
    if (!layer) {
      res.statusCode = 404;
      res.end();
      return;
    }
    if (layer.route) {
      const prefix = layer.route.endsWith('/') ? layer.route : `${layer.route}/`;
      if (pathname !== layer.route && !pathname.startsWith(prefix)) return next();
      const rest = originalUrl.slice(layer.route.length);
      req.url = rest.startsWith('/') ? rest : `/${rest}`;
    }
    try {
      const out = layer.fn(req, res, next) as Promise<unknown> | undefined;
      if (out && typeof out.catch === 'function') out.catch(next);
    } catch (error) {
      next(error);
    }
  };
  next();
}

type Reply = { status: number; headers: http.IncomingHttpHeaders; body: string };

function request(port: number, method: string, path: string, headers: Record<string, string> = {}): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path, headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks).toString() }));
    });
    req.on('error', reject);
    req.end();
  });
}

const TOKEN_ENV = 'WEBOS_API_KEY';
const saved = {
  token: process.env[TOKEN_ENV],
  jwt: process.env.JWT_SECRET,
  extra: process.env.WEBOS_ALLOWED_ORIGINS,
};
const localToken = randomBytes(32).toString('hex');

let server: http.Server;
let port = 0;
let sentinelHits: string[] = [];

beforeAll(async () => {
  process.env[TOKEN_ENV] = localToken;
  delete process.env.JWT_SECRET;
  delete process.env.WEBOS_ALLOWED_ORIGINS;

  const layers: Layer[] = [];
  const use = (routeOrFn: string | Handler, maybeFn?: Handler) => {
    if (typeof routeOrFn === 'string') layers.push({ route: routeOrFn, fn: maybeFn as Handler });
    else layers.push({ route: '', fn: routeOrFn });
  };

  const { createApiGuard } = await import('../api-guard.ts');
  const { viteFilesystemPlugin } = await import('../vite-fs-plugin.ts');
  const { viteTokenRoutesPlugin } = await import('../../api/token-routes.ts');
  use(createApiGuard({ maisRoot: process.cwd() }));
  (viteFilesystemPlugin().configureServer as (s: unknown) => void)({ middlewares: { use } });
  (viteTokenRoutesPlugin().configureServer as (s: unknown) => void)({ middlewares: { use } });
  use('/api', (req, res) => {
    sentinelHits.push(req.url || '');
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end('{"sentinel":true}');
  });

  server = http.createServer((req, res) => dispatch(layers, req, res));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = (server.address() as AddressInfo).port;
});

beforeEach(() => {
  sentinelHits = [];
});

afterAll(async () => {
  for (const [key, value] of [[TOKEN_ENV, saved.token], ['JWT_SECRET', saved.jwt], ['WEBOS_ALLOWED_ORIGINS', saved.extra]] as const) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  server.closeAllConnections?.();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

const FAMILIES = [
  '/api/fs/list?path=/tmp',
  '/api/github/health-score',
  '/api/token/audit-status',
  '/api/audit/scheduler/status',
  '/api/cleancode/health',
];

function expectNoCors(reply: Reply): void {
  expect(reply.headers['access-control-allow-origin']).toBeUndefined();
  expect(reply.headers['access-control-allow-methods']).toBeUndefined();
  expect(reply.headers['access-control-allow-headers']).toBeUndefined();
}

describe('W.1.0a · AM-54: Origin localhost de otro puerto → 401/403 y sin ACAO', () => {
  for (const origin of ['http://localhost:9999', 'http://127.0.0.1:9999', 'http://[::1]:9999']) {
    it.each(FAMILIES)(`${origin} → %s rechazada sin ACAO y sin llegar al manejador`, async (path) => {
      const reply = await request(port, 'GET', path, { Origin: origin });
      expect([401, 403]).toContain(reply.status);
      expectNoCors(reply);
      expect(sentinelHits).toEqual([]);
    });
  }

  it('también con el token local válido: un Origin ajeno no se salva con el token', async () => {
    const reply = await request(port, 'GET', '/api/fs/list?path=/tmp', { Origin: 'http://localhost:9999', 'X-API-Key': localToken });
    expect(reply.status).toBe(403);
    expectNoCors(reply);
  });

  it('preflight OPTIONS con Origin localhost:9999 → 403 sin cabeceras CORS', async () => {
    const reply = await request(port, 'OPTIONS', '/api/fs/list', {
      Origin: 'http://localhost:9999',
      'Access-Control-Request-Method': 'GET',
    });
    expect(reply.status).toBe(403);
    expectNoCors(reply);
  });
});

describe('W.1.0a · N2: nunca un ACAO fijo', () => {
  it('Origin http://evil.example → 403 y ninguna cabecera ACAO (tampoco http://localhost:5173)', async () => {
    const reply = await request(port, 'GET', '/api/token/audit-status', { Origin: 'http://evil.example' });
    expect(reply.status).toBe(403);
    expect(reply.headers['access-control-allow-origin']).not.toBe('http://localhost:5173');
    expectNoCors(reply);
  });

  it('Origin http://localhost:5173 cuando el servidor NO está en 5173 → 403 y sin ACAO', async () => {
    const reply = await request(port, 'GET', '/api/token/audit-status', { Origin: 'http://localhost:5173' });
    expect(reply.status).toBe(403);
    expectNoCors(reply);
  });
});

describe('W.1.0a · N1: sin Origin no hay confianza local', () => {
  it('GET sin Origin, sin credencial y sin Sec-Fetch-Site → 401 y sin ACAO', async () => {
    const reply = await request(port, 'GET', '/api/fs/list?path=/tmp');
    expect(reply.status).toBe(401);
    expectNoCors(reply);
    expect(sentinelHits).toEqual([]);
  });

  it.each(FAMILIES)('sin Origin ni credencial → %s da 401', async (path) => {
    const reply = await request(port, 'GET', path);
    expect(reply.status).toBe(401);
    expect(sentinelHits).toEqual([]);
  });

  it('POST sin Origin aunque declare Sec-Fetch-Site: same-origin → 401', async () => {
    const reply = await request(port, 'POST', '/api/token/snapshot', { 'Sec-Fetch-Site': 'same-origin' });
    expect(reply.status).toBe(401);
  });

  it('GET sin Origin con Sec-Fetch-Site: same-site (otra página de localhost) → 401', async () => {
    const reply = await request(port, 'GET', '/api/fs/list?path=/tmp', { 'Sec-Fetch-Site': 'same-site' });
    expect(reply.status).toBe(401);
  });

  it('GET sin Origin con un token incorrecto → 401', async () => {
    const reply = await request(port, 'GET', '/api/fs/list?path=/tmp', { 'X-API-Key': randomBytes(32).toString('hex') });
    expect(reply.status).toBe(401);
  });

  it('Host ajeno (DNS rebinding) con Origin a juego → 403', async () => {
    const reply = await request(port, 'GET', '/api/fs/list?path=/tmp', {
      Host: `evil.example:${port}`,
      Origin: `http://evil.example:${port}`,
    });
    expect(reply.status).toBe(403);
    expectNoCors(reply);
  });
});

describe('W.1.0a · clientes legítimos', () => {
  it('Origin exacto → /api/fs/list funciona y ACAO = ese Origin con Vary: Origin', async () => {
    const origin = `http://127.0.0.1:${port}`;
    const reply = await request(port, 'GET', '/api/fs/list?path=/tmp', { Origin: origin });
    expect(reply.status).toBe(200);
    expect(reply.headers['access-control-allow-origin']).toBe(origin);
    expect(String(reply.headers.vary)).toMatch(/Origin/);
  });

  it('Origin exacto con localhost → /api/token/audit-status funciona y ACAO = ese Origin', async () => {
    const origin = `http://localhost:${port}`;
    const reply = await request(port, 'GET', '/api/token/audit-status', { Origin: origin });
    expect(reply.status).toBe(200);
    expect(reply.headers['access-control-allow-origin']).toBe(origin);
  });

  it.each(['/api/github/health-score', '/api/audit/scheduler/status', '/api/cleancode/health'])(
    'Origin exacto → %s pasa la guardia con ACAO = ese Origin',
    async (path) => {
      const origin = `http://127.0.0.1:${port}`;
      const reply = await request(port, 'GET', path, { Origin: origin });
      expect(reply.status).toBe(200);
      expect(reply.headers['access-control-allow-origin']).toBe(origin);
      expect(sentinelHits).toHaveLength(1);
    }
  );

  it('preflight OPTIONS con el Origin exacto → 204 con ACAO = ese Origin', async () => {
    const origin = `http://127.0.0.1:${port}`;
    const reply = await request(port, 'OPTIONS', '/api/fs/list', { Origin: origin, 'Access-Control-Request-Method': 'GET' });
    expect(reply.status).toBe(204);
    expect(reply.headers['access-control-allow-origin']).toBe(origin);
  });

  it('GET del propio navegador sin Origin y con Sec-Fetch-Site: same-origin → funciona, sin ACAO', async () => {
    const reply = await request(port, 'GET', '/api/fs/list?path=/tmp', { 'Sec-Fetch-Site': 'same-origin' });
    expect(reply.status).toBe(200);
    expectNoCors(reply);
  });

  it('cliente sin Origin con el token local (X-API-Key) → funciona, sin ACAO', async () => {
    const reply = await request(port, 'GET', '/api/fs/list?path=/tmp', { 'X-API-Key': localToken });
    expect(reply.status).toBe(200);
    expectNoCors(reply);
  });
});

describe('W.1.0a · lista de orígenes y token local (trust.ts)', () => {
  function fakeReq(headers: Record<string, string>, localPort = 5591, method = 'GET'): IncomingMessage {
    return { method, headers, socket: { remoteAddress: '127.0.0.1', localPort } } as unknown as IncomingMessage;
  }

  it('deriva los orígenes del puerto real del socket', async () => {
    const { getTrustedOrigins } = await import('../capabilities/_shared/trust.ts');
    expect([...getTrustedOrigins(fakeReq({}, 5591))].sort()).toEqual(
      ['http://127.0.0.1:5591', 'http://[::1]:5591', 'http://localhost:5591'].sort()
    );
  });

  it('WEBOS_ALLOWED_ORIGINS solo admite orígenes exactos y válidos', async () => {
    const trust = await import('../capabilities/_shared/trust.ts');
    process.env.WEBOS_ALLOWED_ORIGINS = 'https://webos.example:8443, *, null, http://x.example/ruta, ftp://x.example, http://ok.example';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const origins = trust.getTrustedOrigins(fakeReq({}));
      expect(origins.has('https://webos.example:8443')).toBe(true);
      expect(origins.has('http://ok.example')).toBe(true);
      expect(origins.has('*')).toBe(false);
      expect(origins.has('null')).toBe(false);
      expect([...origins].some((o) => o.includes('/ruta') || o.startsWith('ftp:'))).toBe(false);
    } finally {
      warn.mockRestore();
      delete process.env.WEBOS_ALLOWED_ORIGINS;
    }
  });

  it('un WEBOS_API_KEY débil no sirve como token local', async () => {
    const trust = await import('../capabilities/_shared/trust.ts');
    const strong = process.env[TOKEN_ENV];
    try {
      for (const weak of ['corto', 'a'.repeat(40), `YOUR_KEY_${'x'.repeat(30)}`, `${'k'.repeat(20)} ${'k'.repeat(20)}`]) {
        process.env[TOKEN_ENV] = weak;
        expect(trust.hasValidLocalToken(fakeReq({ 'x-api-key': weak }))).toBe(false);
      }
    } finally {
      process.env[TOKEN_ENV] = strong;
    }
  });

  it('una petición que no llega por loopback nunca es de confianza', async () => {
    const { evaluateLocalTrust } = await import('../capabilities/_shared/trust.ts');
    const req = {
      method: 'GET',
      headers: { host: '127.0.0.1:5591', origin: 'http://127.0.0.1:5591' },
      socket: { remoteAddress: '192.168.1.20', localPort: 5591 },
    } as unknown as IncomingMessage;
    expect(evaluateLocalTrust(req, { allowSameOriginRead: true })).toMatchObject({ ok: false, status: 403 });
  });
});
