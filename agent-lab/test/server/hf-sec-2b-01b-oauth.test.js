// @vitest-environment node
/**
 * HF-SEC-2b-01b, punto 3 de Cris — OAuth CONFIGURADO pasa por la guardia.
 *
 * Variables OAUTH_* falsas: un par RSA efímero generado en memoria en este
 * test (no se escribe a disco) e issuer/audience/client_id de prueba. El
 * "proveedor" está simulado: handleAuthorize, handleToken y handleRevoke son
 * espías. Con Origin o Host ajeno: 403 y el manejador no se ejecuta.
 * node-pty y child_process simulados; servidor solo en 127.0.0.1:0.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as nodeHttp from 'node:http';
import { generateKeyPairSync, randomBytes } from 'node:crypto';

const h = vi.hoisted(() => ({ cpCalls: [], servers: [], oauth: {} }));

vi.mock('node-pty', () => ({ spawn: () => { throw new Error('node-pty bloqueado'); } }));

function blockedChildProcess(actual) {
  const block = (name) => (...args) => {
    h.cpCalls.push([name, String(args[0])]);
    throw new Error(`child_process.${name} bloqueado`);
  };
  const o = { spawn: block('spawn'), spawnSync: block('spawnSync'), exec: block('exec'), execSync: block('execSync'), execFile: block('execFile'), fork: block('fork') };
  return { ...actual, ...o, default: { ...actual, ...o } };
}
vi.mock('child_process', async (importOriginal) => blockedChildProcess(await importOriginal()));
vi.mock('node:child_process', async (importOriginal) => blockedChildProcess(await importOriginal()));

vi.mock('http', async (importOriginal) => {
  const actual = await importOriginal();
  const createServer = (...args) => {
    const srv = actual.createServer(...args);
    const realListen = srv.listen.bind(srv);
    srv.listen = (...largs) => realListen(0, '127.0.0.1', largs.find((a) => typeof a === 'function'));
    h.servers.push(srv);
    return srv;
  };
  return { ...actual, createServer, default: { ...actual, createServer } };
});

// Proveedor OAuth simulado: la configuración se carga de verdad (loadOAuthConfig
// valida las PEM falsas) y los manejadores son espías.
vi.mock('../../server/capabilities/oauth-api/service.js', async (importOriginal) => {
  const actual = await importOriginal();
  const { vi: v } = await import('vitest');
  for (const name of ['handleAuthorize', 'handleToken', 'handleRevoke']) {
    h.oauth[name] = v.fn(async () => ({ status: 200, body: { ok: true, simulated: name } }));
  }
  const loadOAuthConfig = v.fn(actual.loadOAuthConfig);
  h.oauth.loadOAuthConfig = loadOAuthConfig;
  return { ...actual, ...h.oauth, loadOAuthConfig };
});

const OAUTH_VARS = ['OAUTH_PRIVATE_KEY_PEM', 'OAUTH_PUBLIC_KEY_PEM', 'OAUTH_ISSUER', 'OAUTH_AUDIENCE', 'OAUTH_CLIENT_ID'];
const saved = Object.fromEntries([...OAUTH_VARS, 'AGENT_LAB_API_KEY', 'AGENT_LAB_ALLOWED_ORIGINS'].map((k) => [k, process.env[k]]));
const localToken = randomBytes(32).toString('hex');
let server;
let port = 0;
// Captured in beforeAll: vitest 5 clears mock history before every test (clearMocks defaults to true).
let loadConfigResultsAtStartup = [];

function request(method, urlPath, headers = {}, body) {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : JSON.stringify(body);
    const req = nodeHttp.request(
      {
        host: '127.0.0.1', port, method, path: urlPath,
        headers: payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload), ...headers } : headers,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks).toString() }));
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

beforeAll(async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });
  process.env.OAUTH_PRIVATE_KEY_PEM = privateKey;
  process.env.OAUTH_PUBLIC_KEY_PEM = publicKey;
  process.env.OAUTH_ISSUER = 'http://issuer.invalid';
  process.env.OAUTH_AUDIENCE = 'agent-lab-test';
  process.env.OAUTH_CLIENT_ID = 'cliente-de-prueba';
  process.env.AGENT_LAB_API_KEY = localToken;
  delete process.env.AGENT_LAB_ALLOWED_ORIGINS;
  const mod = await import('../../server.js');
  if (typeof mod.startAgentLab === 'function') mod.startAgentLab();
  loadConfigResultsAtStartup = [...h.oauth.loadOAuthConfig.mock.results];
  server = h.servers[0];
  if (!server.listening) await new Promise((resolve) => server.once('listening', resolve));
  port = server.address().port;
});

afterAll(async () => {
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  server.closeAllConnections?.();
  await new Promise((resolve) => server.close(() => resolve()));
  expect(h.cpCalls).toEqual([]);
});

const ENDPOINTS = [
  ['/api/v2/oauth/authorize', 'handleAuthorize'],
  ['/api/v2/oauth/token', 'handleToken'],
  ['/api/v2/oauth/revoke', 'handleRevoke'],
];
const calls = (name) => h.oauth[name].mock.calls.length;

describe('HF-SEC-2b-01b · OAuth configurado (variables falsas, proveedor simulado)', () => {
  it('la configuración OAuth falsa se ha cargado (el router no está en modo 503)', () => {
    expect(loadConfigResultsAtStartup.length).toBeGreaterThan(0);
    const lastLoadResult = loadConfigResultsAtStartup.at(-1);
    expect(lastLoadResult.type).toBe('return');
  });

  it.each(ENDPOINTS)('POST %s con Origin ajeno (localhost:9999) → 403, sin ACAO y sin ejecutar el manejador', async (route, handler) => {
    const before = calls(handler);
    const res = await request('POST', route, { Host: `127.0.0.1:${port}`, Origin: 'http://localhost:9999' }, {});
    expect(res.status).toBe(403);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(calls(handler) - before).toBe(0);
  });

  it.each(ENDPOINTS)('POST %s con Origin ajeno y token válido → 403 sin ejecutar el manejador', async (route, handler) => {
    const before = calls(handler);
    const res = await request('POST', route, { Host: `127.0.0.1:${port}`, Origin: 'http://evil.example', 'X-API-Key': localToken }, {});
    expect(res.status).toBe(403);
    expect(calls(handler) - before).toBe(0);
  });

  it.each(ENDPOINTS)('POST %s con Host ajeno (y Origin a juego) → 403 sin ejecutar el manejador', async (route, handler) => {
    const before = calls(handler);
    const res = await request('POST', route, { Host: `evil.example:${port}`, Origin: `http://evil.example:${port}` }, {});
    expect(res.status).toBe(403);
    expect(calls(handler) - before).toBe(0);
  });

  it.each(ENDPOINTS)('POST %s sin Origin ni token → 401 sin ejecutar el manejador', async (route, handler) => {
    const before = calls(handler);
    const res = await request('POST', route, { Host: `127.0.0.1:${port}` }, {});
    expect(res.status).toBe(401);
    expect(calls(handler) - before).toBe(0);
  });

  it.each(ENDPOINTS)('POST %s con Host y Origin exactos → 200 del proveedor simulado y ACAO = ese Origin', async (route, handler) => {
    const origin = `http://127.0.0.1:${port}`;
    const before = calls(handler);
    const res = await request('POST', route, { Host: `127.0.0.1:${port}`, Origin: origin }, {});
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body).simulated).toBe(handler);
    expect(res.headers['access-control-allow-origin']).toBe(origin);
    expect(calls(handler) - before).toBe(1);
  });

  it('GET discovery con Host ajeno → 403; con el Host exacto → 200 y el issuer falso', async () => {
    const path = '/api/v2/oauth/.well-known/openid-configuration';
    expect((await request('GET', path, { Host: `evil.example:${port}` })).status).toBe(403);
    const ok = await request('GET', path, { Host: `127.0.0.1:${port}` });
    expect(ok.status).toBe(200);
    expect(JSON.parse(ok.body).issuer).toBe('http://issuer.invalid');
  });
});
