// @vitest-environment node
/**
 * La guardia de src/server/api-guard.ts es la única: las rutas de github y de
 * token ya no repiten Origin, preflight ni confianza local. Aquí van montadas
 * detrás de la guardia real, sin JWT y con JWT, y se comprueba que responden
 * como cuando tenían su propia copia.
 */
import { createHmac, randomBytes } from 'node:crypto';
import * as http from 'node:http';
import type { AddressInfo } from 'node:net';
import connect from 'connect';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

type Reply = { status: number; headers: http.IncomingHttpHeaders; body: string };
type Target = { server: http.Server; port: number };

const ENV_NAMES = ['WEBOS_API_KEY', 'JWT_SECRET', 'WEBOS_ALLOWED_ORIGINS'] as const;
const savedEnv = new Map(ENV_NAMES.map((name) => [name, process.env[name]]));
// Valores de prueba generados en cada ejecución; nunca se imprimen.
const localToken = randomBytes(32).toString('hex');
const jwtSecret = randomBytes(32).toString('hex');

// 404 propio de github-routes.ts: la petición pasó la guardia y llegó a las rutas.
const GITHUB_PROBE = '/api/github/no-existe';
const TOKEN_PROBE = '/api/token/no-existe';

let withoutJwt: Target;
let withJwt: Target;

function signJwt(): string {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT', kid: '1' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub: 'u1', iat: now, exp: now + 600, jti: 'j1' })).toString('base64url');
  const signature = createHmac('sha256', jwtSecret).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${signature}`;
}

async function startServer(): Promise<Target> {
  const { createApiGuard } = await import('../api-guard.ts');
  const { registerGithubRoutes } = await import('../github-routes.ts');
  const { registerTokenRoutes } = await import('../../api/token-routes.ts');
  const app = connect();
  app.use(createApiGuard({ maisRoot: process.cwd() }));
  registerGithubRoutes(app);
  registerTokenRoutes(app);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return { server, port };
}

function send(target: Target, method: string, path: string, headers: Record<string, string> = {}): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const options = { host: '127.0.0.1', port: target.port, method, path, headers };
    const request = http.request(options, (response) => {
      let body = '';
      response.on('data', (chunk: Buffer) => { body += chunk.toString(); });
      response.on('end', () => resolve({ status: response.statusCode ?? 0, headers: response.headers, body }));
    });
    request.on('error', reject);
    request.end();
  });
}

const ownOrigin = (target: Target) => ({ Origin: `http://127.0.0.1:${target.port}` });

beforeAll(async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  process.env.WEBOS_API_KEY = localToken;
  delete process.env.WEBOS_ALLOWED_ORIGINS;
  // La guardia lee JWT_SECRET al construirse: un servidor de cada.
  delete process.env.JWT_SECRET;
  withoutJwt = await startServer();
  process.env.JWT_SECRET = jwtSecret;
  withJwt = await startServer();
});

afterAll(async () => {
  for (const { server } of [withoutJwt, withJwt]) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  for (const [name, value] of savedEnv) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

describe.each([GITHUB_PROBE, TOKEN_PROBE])('guardia única sin JWT: %s', (path) => {
  it('sin Origin ni credencial: 401 de la guardia', async () => {
    const reply = await send(withoutJwt, 'GET', path);
    expect(reply.status).toBe(401);
    expect(reply.body).toContain('AUTH_REQUIRED');
  });

  it.each(['GET', 'OPTIONS'])('%s con Origin ajeno: 403 sin cabeceras CORS', async (method) => {
    const reply = await send(withoutJwt, method, path, { Origin: 'http://localhost:9999' });
    expect(reply.status).toBe(403);
    expect(reply.headers['access-control-allow-origin']).toBeUndefined();
    expect(reply.headers['access-control-allow-headers']).toBeUndefined();
  });

  it('preflight con Origin exacto: 204, con ese Origin y x-csrf-token', async () => {
    const origin = ownOrigin(withoutJwt);
    const reply = await send(withoutJwt, 'OPTIONS', path, origin);
    expect(reply.status).toBe(204);
    expect(reply.headers['access-control-allow-origin']).toBe(origin.Origin);
    expect(reply.headers['access-control-allow-headers']).toContain('x-csrf-token');
  });

  it('con Origin exacto o con el token local: llega a las rutas', async () => {
    const byOrigin = await send(withoutJwt, 'GET', path, ownOrigin(withoutJwt));
    const byToken = await send(withoutJwt, 'GET', path, { 'X-API-Key': localToken });
    expect([401, 403]).not.toContain(byOrigin.status);
    expect([401, 403]).not.toContain(byToken.status);
  });
});

describe('guardia única con JWT', () => {
  it('github con JWT válido pero sin confianza local: 401, como antes', async () => {
    const reply = await send(withJwt, 'GET', GITHUB_PROBE, { Authorization: `Bearer ${signJwt()}` });
    expect(reply.status).toBe(401);
    expect(reply.body).toContain('AUTH_REQUIRED');
  });

  it('github con confianza local pero sin JWT: 401', async () => {
    const reply = await send(withJwt, 'GET', GITHUB_PROBE, ownOrigin(withJwt));
    expect(reply.status).toBe(401);
  });

  it('github con JWT y Origin exacto: llega a las rutas', async () => {
    const headers = { Authorization: `Bearer ${signJwt()}`, ...ownOrigin(withJwt) };
    const reply = await send(withJwt, 'GET', GITHUB_PROBE, headers);
    expect([401, 403]).not.toContain(reply.status);
  });

  it('token con JWT válido sin confianza local: llega a las rutas, como antes', async () => {
    const reply = await send(withJwt, 'GET', TOKEN_PROBE, { Authorization: `Bearer ${signJwt()}` });
    expect(reply.status).toBe(404);
  });
});
