// @vitest-environment node
/**
 * HF-SEC-2b-01b (R1, decisión de Cris): AGENT_LAB_ALLOWED_ORIGINS solo admite
 * orígenes de loopback con puerto explícito: http(s)://127.0.0.1:<p>,
 * http(s)://localhost:<p> y http(s)://[::1]:<p>.
 * - Cualquier otro valor hace que startAgentLab() lance un error claro SIN
 *   abrir el puerto.
 * - Y también se descarta en el cálculo de hosts/orígenes de confianza, por si
 *   alguien llama a la guardia sin pasar por el arranque.
 *
 * node-pty y child_process simulados; `http.createServer` envuelto (registra
 * cada `listen` y abre siempre 127.0.0.1:0). No se ejecuta `node server.js`.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as nodeHttp from 'node:http';

const h = vi.hoisted(() => ({ listenCalls: [], servers: [], cpCalls: [] }));

vi.mock('node-pty', () => {
  const spawn = vi.fn(() => { throw new Error('node-pty bloqueado en este test'); });
  return { spawn, default: { spawn } };
});
function blockedChildProcess(actual) {
  const block = (name) => (...args) => { h.cpCalls.push([name, String(args[0])]); throw new Error(`${name} bloqueado en este test`); };
  const overrides = Object.fromEntries(['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork'].map((n) => [n, block(n)]));
  return { ...actual, ...overrides, default: { ...actual, ...overrides } };
}
vi.mock('child_process', async (importOriginal) => blockedChildProcess(await importOriginal()));
vi.mock('node:child_process', async (importOriginal) => blockedChildProcess(await importOriginal()));
vi.mock('http', async (importOriginal) => {
  const actual = await importOriginal();
  const createServer = (...args) => {
    const srv = actual.createServer(...args);
    const realListen = srv.listen.bind(srv);
    srv.listen = (...largs) => {
      h.listenCalls.push(largs.filter((a) => typeof a !== 'function'));
      const cb = largs.find((a) => typeof a === 'function');
      return realListen(0, '127.0.0.1', cb);
    };
    h.servers.push(srv);
    return srv;
  };
  return { ...actual, createServer, default: { ...actual, createServer } };
});

const ENV = 'AGENT_LAB_ALLOWED_ORIGINS';
const saved = { extra: process.env[ENV], token: process.env.AGENT_LAB_API_KEY };
let trust;
let mod;
let server;
let port = 0;

const VALID = [
  'http://127.0.0.1:4174',
  'http://localhost:4174',
  'http://[::1]:4174',
  'https://127.0.0.1:8443',
  'https://localhost:8443',
  'https://[::1]:8443',
];
const INVALID = [
  '*',
  'null',
  'http://evil.example:4174',
  'http://evil.example',
  'https://evil.example',
  'http://*.evil.example:4174',
  'http://evil:4174',
  'http://192.168.1.50:4174',
  'http://10.0.0.2:4174',
  'http://0.0.0.0:4174',
  'http://localhost.:4174',
  'http://localhost',
  'http://127.0.0.1',
  'http://[::1]',
  'https://localhost',
  'http://localhost:80',
  'http://127.0.0.2:4174',
  'http://[::ffff:127.0.0.1]:4174',
  'http://LOCALHOST:4174',
  'http://localhost:4174/',
  'http://localhost:4174/ruta',
  'http://u:p@localhost:4174',
  'ws://localhost:4174',
  'file://localhost:4174',
  'javascript:alert(1)',
  'localhost:4174',
];

function fakeReq(host, localPort = 4175) {
  return { headers: { host }, socket: { localPort, remoteAddress: '127.0.0.1' } };
}

function request(method, urlPath, headers) {
  return new Promise((resolve, reject) => {
    const req = nodeHttp.request({ host: '127.0.0.1', port, method, path: urlPath, headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks).toString() }));
    });
    req.on('error', reject);
    req.end();
  });
}

beforeAll(async () => {
  delete process.env[ENV];
  delete process.env.AGENT_LAB_API_KEY;
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  trust = await import('../../server/capabilities/_shared/trust.js');
  mod = await import('../../server.js');
  server = h.servers[0];
});

afterAll(async () => {
  if (saved.extra === undefined) delete process.env[ENV]; else process.env[ENV] = saved.extra;
  if (saved.token !== undefined) process.env.AGENT_LAB_API_KEY = saved.token;
  if (server?.listening) {
    server.closeAllConnections?.();
    await new Promise((r) => server.close(() => r(undefined)));
  }
  expect(h.cpCalls).toEqual([]);
});

describe('HF-SEC-2b-01b · R1: AGENT_LAB_ALLOWED_ORIGINS solo loopback con puerto explícito', () => {
  it.each(VALID)('acepta %s', (origin) => {
    expect(trust.isValidConfiguredOrigin(origin)).toBe(true);
  });

  it.each(INVALID)('rechaza %s', (origin) => {
    expect(trust.isValidConfiguredOrigin(origin)).toBe(false);
  });

  it.each(INVALID.filter((o) => /^https?:\/\//.test(o)))(
    'la guardia, sin pasar por el arranque, no confía en el Host de %s',
    (origin) => {
      process.env[ENV] = origin;
      try {
        const trusted = trust.getTrustedOrigins(fakeReq('127.0.0.1:4175'));
        expect(trusted.has(origin)).toBe(false);
        let host = null;
        try { host = new URL(origin).host; } catch { /* sin host */ }
        if (host && host !== '127.0.0.1:4175' && host !== 'localhost:4175' && host !== '[::1]:4175') {
          expect(trust.hasExactHost(fakeReq(host))).toBe(false);
        }
      } finally {
        delete process.env[ENV];
      }
    }
  );

  it('la guardia sí confía en un origen de loopback válido (Vite :4174)', () => {
    process.env[ENV] = 'http://localhost:4174';
    try {
      expect(trust.getTrustedOrigins(fakeReq('127.0.0.1:4175')).has('http://localhost:4174')).toBe(true);
      expect(trust.hasExactHost(fakeReq('localhost:4174'))).toBe(true);
    } finally {
      delete process.env[ENV];
    }
  });

  it.each([
    ['*'], ['null'], ['http://evil.example'], ['http://192.168.1.50:4174'], ['http://0.0.0.0:4174'],
    ['http://localhost.:4174'], ['http://localhost'], ['http://localhost:4174,http://evil.example:4174'],
  ])('startAgentLab() con %s lanza un error claro y no abre el puerto', (value) => {
    process.env[ENV] = value;
    const before = h.listenCalls.length;
    try {
      expect(() => mod.startAgentLab(0)).toThrow(/AGENT_LAB_ALLOWED_ORIGINS/);
      expect(h.listenCalls.length).toBe(before);
      expect(server.listening).toBe(false);
    } finally {
      delete process.env[ENV];
    }
  });

  it('startAgentLab() con orígenes de loopback válidos arranca en 127.0.0.1; luego un valor no loopback no abre el Host ajeno', async () => {
    process.env[ENV] = VALID.join(',');
    const before = h.listenCalls.length;
    mod.startAgentLab(0);
    expect(h.listenCalls.length).toBe(before + 1);
    expect(h.listenCalls.at(-1)).toEqual([0, '127.0.0.1']);
    if (!server.listening) await new Promise((r) => server.once('listening', r));
    port = server.address().port;
    process.env[ENV] = `http://evil.example:${port}`;
    try {
      const res = await request('GET', '/api/v2/health', { Host: `evil.example:${port}` });
      expect(res.status).toBe(403);
      const ok = await request('GET', '/api/v2/health', { Host: `127.0.0.1:${port}` });
      expect(ok.status).toBe(200);
    } finally {
      delete process.env[ENV];
    }
  });

  it('assertAllowedOriginsConfig() no lanza con orígenes de loopback válidos', () => {
    process.env[ENV] = VALID.join(',');
    try {
      expect(() => trust.assertAllowedOriginsConfig()).not.toThrow();
    } finally {
      delete process.env[ENV];
    }
  });
});
