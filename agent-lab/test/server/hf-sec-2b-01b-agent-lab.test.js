// @vitest-environment node
/**
 * HF-SEC-2b-01b — terminal WS y APIs peligrosas de agent-lab (M.A.I.S).
 * Mismo enfoque que W.1.0a (webos, w1-0a-*.test.ts).
 *
 * Reglas del entorno:
 * - node-pty, child_process y los servicios que lanzan `claude` están
 *   simulados: este test NUNCA crea una shell real ni un `claude` real.
 * - `http.createServer` está envuelto: se registra la llamada a `listen` del
 *   módulo y el servidor se abre SIEMPRE en 127.0.0.1:0, se cierra al final.
 *   No se ejecuta `node server.js` ni se arranca Vite.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as nodeHttp from 'node:http';
import * as fs from 'node:fs';
import { Duplex } from 'node:stream';
import { randomBytes } from 'node:crypto';
import WebSocket from 'ws';

const h = vi.hoisted(() => ({
  ptySpawn: null,
  cpCalls: [],
  listenCalls: [],
  servers: [],
  services: {},
}));

vi.mock('node-pty', async () => {
  const { vi: v } = await import('vitest');
  h.ptySpawn = v.fn(() => ({
    pid: -1, write: v.fn(), resize: v.fn(), kill: v.fn(), onData: v.fn(), onExit: v.fn(),
  }));
  return { spawn: h.ptySpawn, default: { spawn: h.ptySpawn } };
});

function blockedChildProcess(actual) {
  const block = (name) => (...args) => {
    h.cpCalls.push([name, String(args[0])]);
    throw new Error(`child_process.${name} bloqueado en los tests de HF-SEC-2b-01b`);
  };
  const overrides = {
    spawn: block('spawn'),
    spawnSync: block('spawnSync'),
    exec: block('exec'),
    execSync: block('execSync'),
    execFile: block('execFile'),
    execFileSync: block('execFileSync'),
    fork: block('fork'),
  };
  return { ...actual, ...overrides, default: { ...actual, ...overrides } };
}
vi.mock('child_process', async (importOriginal) => blockedChildProcess(await importOriginal()));
vi.mock('node:child_process', async (importOriginal) => blockedChildProcess(await importOriginal()));

function wrapHttp(actual) {
  const createServer = (...args) => {
    const srv = actual.createServer(...args);
    const realListen = srv.listen.bind(srv);
    srv.listen = (...largs) => {
      h.listenCalls.push(largs.filter((a) => typeof a !== 'function'));
      const cb = largs.find((a) => typeof a === 'function');
      // Siempre loopback y puerto efímero, diga lo que diga el módulo.
      return realListen(0, '127.0.0.1', cb);
    };
    h.servers.push(srv);
    return srv;
  };
  return { ...actual, createServer, default: { ...actual, createServer } };
}
vi.mock('http', async (importOriginal) => wrapHttp(await importOriginal()));

// Servicios que lanzan `claude`/node: se sustituyen por espías.
function spyService(path, names) {
  return async (importOriginal) => {
    const actual = await importOriginal();
    const { vi: v } = await import('vitest');
    const out = { ...actual };
    for (const name of names) {
      h.services[name] = v.fn(() => (name === 'reviewPatch' ? { approved: false } : undefined));
      out[name] = h.services[name];
    }
    return out;
  };
}
vi.mock('../../server/capabilities/eval-api/service.js', spyService('eval', ['startEvalRun']));
vi.mock('../../server/capabilities/rsi-api/service.js', spyService('rsi', ['startRsiRun', 'reviewPatch']));
vi.mock('../../server/capabilities/pipeline-api/service.js', spyService('pipeline', ['runPipeline']));
vi.mock('../../server/capabilities/benchmark-api/service.js', spyService('benchmark', ['startRealBenchmark']));

const TOKEN_ENV = 'AGENT_LAB_API_KEY';
const saved = { token: process.env[TOKEN_ENV], extra: process.env.AGENT_LAB_ALLOWED_ORIGINS };
// Valores FALSOS en el proceso de test para comprobar que no llegan a la shell
// (HF-SEC-2b-01b, punto 1 de Cris: misma lista blanca/negra que MaisModules).
const FAKE_SENSITIVE = {
  ANTHROPIC_API_KEY: 'fake-anthropic-hf-sec-2b-01b',
  ANTHROPIC_AUTH_TOKEN: 'fake-anthropic-auth-hf-sec-2b-01b',
  GITHUB_TOKEN_MAIS: 'fake-github-mais-hf-sec-2b-01b',
  GITHUB_TOKEN: 'fake-github-hf-sec-2b-01b',
  GH_TOKEN: 'fake-gh-hf-sec-2b-01b',
  CLAUDE_CODE_OAUTH_TOKEN: 'fake-oauth-hf-sec-2b-01b',
  JWT_SECRET: 'fake-jwt-hf-sec-2b-01b',
  ZAI_API_KEY: 'fake-zai-hf-sec-2b-01b',
  Z_AI_API_KEY: 'fake-zai2-hf-sec-2b-01b',
  SSH_AUTH_SOCK: '/tmp/fake-ssh-agent.sock',
  NODE_OPTIONS: '--require /tmp/fake-preload.js',
  LD_PRELOAD: '/tmp/fake-preload.so',
  LD_LIBRARY_PATH: '/tmp/fake-lib',
  AWS_SECRET_ACCESS_KEY: 'fake-aws-hf-sec-2b-01b',
  OAUTH_PRIVATE_KEY_PEM_FAKE: 'fake-pem-hf-sec-2b-01b',
  DB_PASSWORD: 'fake-db-hf-sec-2b-01b',
};
const savedSensitive = Object.fromEntries(Object.keys(FAKE_SENSITIVE).map((k) => [k, process.env[k]]));
const ENV_WHITELIST = new Set([
  'PATH', 'HOME', 'USER', 'LOGNAME', 'SHELL', 'LANG', 'LANGUAGE', 'LC_ALL', 'LC_CTYPE',
  'LC_MESSAGES', 'TZ', 'TMPDIR', 'TERM', 'COLORTERM',
]);
const localToken = randomBytes(32).toString('hex');

let server;
let port = 0;
const openSockets = new Set();

/** Procesos bash hijos directos de este proceso (solo Linux). */
function countChildBash() {
  if (process.platform !== 'linux') return 0;
  let count = 0;
  for (const entry of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(entry)) continue;
    try {
      const stat = fs.readFileSync(`/proc/${entry}/stat`, 'utf8');
      const match = stat.match(/^\d+ \((.*)\) \S+ (\d+)/);
      if (match && match[2] === String(process.pid) && /^(ba|da|z)?sh$/.test(match[1])) count += 1;
    } catch {
      // el proceso terminó mientras se leía
    }
  }
  return count;
}

const ptyCalls = () => h.ptySpawn?.mock.calls.length ?? 0;
const serviceCalls = () => Object.values(h.services).reduce((n, fn) => n + fn.mock.calls.length, 0);

function handshake(path, headers = {}) {
  return new Promise((resolve) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`, { headers, handshakeTimeout: 3000 });
    let settled = false;
    const done = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    ws.on('open', () => done({ status: 101, ws }));
    ws.on('unexpected-response', (_req, res) => {
      res.resume();
      done({ status: res.statusCode ?? 0 });
      ws.terminate();
    });
    ws.on('error', () => done({ status: -1 }));
  });
}

async function closeWs(ws) {
  if (!ws || ws.readyState === ws.CLOSED) return;
  await new Promise((resolve) => {
    ws.once('close', () => resolve());
    ws.terminate();
  });
}

function request(method, path, headers = {}, body) {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : JSON.stringify(body);
    const req = nodeHttp.request(
      {
        host: '127.0.0.1',
        port,
        method,
        path,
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

/** Upgrade simulado que llega desde una IP que no es loopback (no se abre red). */
function fakeRemoteUpgrade(headers) {
  let written = '';
  const sock = new Duplex({
    read() {},
    write(chunk, _enc, cb) {
      written += chunk.toString();
      cb();
    },
  });
  Object.defineProperty(sock, 'remoteAddress', { value: '192.168.1.50' });
  Object.defineProperty(sock, 'localPort', { value: port });
  sock.setTimeout = () => sock;
  sock.setNoDelay = () => sock;
  sock.setKeepAlive = () => sock;
  const req = {
    method: 'GET',
    url: '/ws/terminal',
    httpVersion: '1.1',
    headers: {
      host: `127.0.0.1:${port}`,
      upgrade: 'websocket',
      connection: 'Upgrade',
      'sec-websocket-key': randomBytes(16).toString('base64'),
      'sec-websocket-version': '13',
      ...headers,
    },
    socket: sock,
  };
  server.emit('upgrade', req, sock, Buffer.alloc(0));
  return {
    sock,
    written: () => written,
  };
}

beforeAll(async () => {
  process.env[TOKEN_ENV] = localToken;
  delete process.env.AGENT_LAB_ALLOWED_ORIGINS;
  Object.assign(process.env, FAKE_SENSITIVE);
  const mod = await import('../../server.js');
  if (typeof mod.startAgentLab === 'function') mod.startAgentLab();
  server = h.servers[0];
  expect(server).toBeDefined();
  if (!server.listening) await new Promise((resolve) => server.once('listening', resolve));
  port = server.address().port;
  server.on('connection', (socket) => {
    openSockets.add(socket);
    socket.on('close', () => openSockets.delete(socket));
  });
});

afterEach(async () => {
  await new Promise((resolve) => setTimeout(resolve, 20));
});

afterAll(async () => {
  if (saved.token === undefined) delete process.env[TOKEN_ENV];
  else process.env[TOKEN_ENV] = saved.token;
  if (saved.extra === undefined) delete process.env.AGENT_LAB_ALLOWED_ORIGINS;
  else process.env.AGENT_LAB_ALLOWED_ORIGINS = saved.extra;
  for (const [key, value] of Object.entries(savedSensitive)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  for (const socket of openSockets) socket.destroy();
  for (const srv of h.servers) {
    if (srv.listening) await new Promise((resolve) => srv.close(() => resolve()));
  }
  expect(countChildBash()).toBe(0);
  expect(h.cpCalls).toEqual([]);
});

describe('HF-SEC-2b-01b · 1. terminal WS con Origin ajeno', () => {
  it.each([
    'http://localhost:9999',
    'http://127.0.0.1:9999',
    'http://[::1]:9999',
    'http://0.0.0.0:9999',
    'http://evil.example',
    'null',
  ])('Origin %s → 403, 0 spawns y 0 bash hijos', async (origin) => {
    const before = ptyCalls();
    const result = await handshake('/ws/terminal', { Origin: origin });
    expect(result.status).toBe(403);
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(ptyCalls() - before).toBe(0);
    expect(countChildBash()).toBe(0);
    await closeWs(result.ws);
  });

  it('Origin http://0.0.0.0:<puerto real> → 403', async () => {
    const before = ptyCalls();
    const result = await handshake('/ws/terminal', { Origin: `http://0.0.0.0:${port}` });
    expect(result.status).toBe(403);
    expect(ptyCalls() - before).toBe(0);
    await closeWs(result.ws);
  });

  it('token válido con Origin ajeno → 403 (el token no salva un Origin ajeno)', async () => {
    const before = ptyCalls();
    const result = await handshake('/ws/terminal', { Origin: 'http://localhost:9999', 'X-API-Key': localToken });
    expect(result.status).toBe(403);
    expect(ptyCalls() - before).toBe(0);
    await closeWs(result.ws);
  });

  it('Host ajeno con Origin a juego (DNS rebinding) → 403', async () => {
    const before = ptyCalls();
    const result = await handshake('/ws/terminal', { Host: `evil.example:${port}`, Origin: `http://evil.example:${port}` });
    expect(result.status).toBe(403);
    expect(ptyCalls() - before).toBe(0);
    await closeWs(result.ws);
  });

  it('Origin exacto del servidor → 101 y una shell simulada (sin el token en su entorno)', async () => {
    const before = ptyCalls();
    const result = await handshake('/ws/terminal', { Origin: `http://127.0.0.1:${port}` });
    expect(result.status).toBe(101);
    await vi.waitFor(() => expect(ptyCalls() - before).toBe(1));
    const call = h.ptySpawn.mock.calls.at(-1);
    expect(call[2].env).not.toHaveProperty(TOKEN_ENV);
    await closeWs(result.ws);
  });
});

describe('HF-SEC-2b-01b · 2. terminal WS sin Origin', () => {
  it('sin Origin y sin credencial → 403, 0 spawns y 0 bash hijos', async () => {
    const before = ptyCalls();
    const result = await handshake('/ws/terminal');
    expect(result.status).toBe(403);
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(ptyCalls() - before).toBe(0);
    expect(countChildBash()).toBe(0);
    await closeWs(result.ws);
  });

  it('sin Origin y con un token incorrecto → 403 y 0 spawns', async () => {
    const before = ptyCalls();
    const result = await handshake('/ws/terminal', { 'X-API-Key': randomBytes(32).toString('hex') });
    expect(result.status).toBe(403);
    expect(ptyCalls() - before).toBe(0);
    await closeWs(result.ws);
  });

  it('sin Origin y con el token local válido → 101, shell simulada y sin el token en su entorno', async () => {
    const before = ptyCalls();
    const result = await handshake('/ws/terminal', { 'X-API-Key': localToken });
    expect(result.status).toBe(101);
    await vi.waitFor(() => expect(ptyCalls() - before).toBe(1));
    const call = h.ptySpawn.mock.calls.at(-1);
    expect(call[0]).toBe('bash');
    expect(call[2].env).not.toHaveProperty(TOKEN_ENV);
    expect(Object.values(call[2].env)).not.toContain(localToken);
    await closeWs(result.ws);
  });
});

describe('HF-SEC-2b-01b · 2b. entorno de bash (lista blanca y lista negra)', () => {
  it('bash solo recibe variables de la lista blanca: ni ANTHROPIC_API_KEY ni ningún secreto', async () => {
    const before = ptyCalls();
    const result = await handshake('/ws/terminal', { Origin: `http://localhost:${port}` });
    expect(result.status).toBe(101);
    await vi.waitFor(() => expect(ptyCalls() - before).toBe(1));
    const env = h.ptySpawn.mock.calls.at(-1)[2].env;
    for (const key of Object.keys(env)) expect(ENV_WHITELIST.has(key), `variable fuera de la lista blanca: ${key}`).toBe(true);
    for (const key of [TOKEN_ENV, ...Object.keys(FAKE_SENSITIVE)]) expect(env).not.toHaveProperty(key);
    for (const value of [localToken, ...Object.values(FAKE_SENSITIVE)]) expect(Object.values(env)).not.toContain(value);
    expect(env.TERM).toBe('xterm-256color');
    await closeWs(result.ws);
  });

  it('la lista negra gana aunque una variable sensible entre en la lista blanca', async () => {
    const { buildTerminalEnv, isDeniedTerminalVar } = await import('../../server/capabilities/terminal-gateway/terminal-env.js');
    for (const key of Object.keys(FAKE_SENSITIVE)) expect(isDeniedTerminalVar(key), key).toBe(true);
    expect(isDeniedTerminalVar(TOKEN_ENV)).toBe(true);
    const env = buildTerminalEnv({ PATH: '/usr/bin', HOME: '/home/x', ...FAKE_SENSITIVE });
    expect(Object.keys(env).sort()).toEqual(['COLORTERM', 'HOME', 'PATH', 'TERM']);
  });
});

const PROTECTED = [
  ['/api/v2/eval/run', {}, 'startEvalRun'],
  ['/api/v2/rsi/run', { mode: 'rsi' }, 'startRsiRun'],
  ['/api/v2/rsi/patch/review', { agentName: 'x' }, 'reviewPatch'],
  ['/api/v2/pipeline/run', { agent: 'mais_qa_one' }, 'runPipeline'],
  ['/api/v2/benchmark/real', {}, 'startRealBenchmark'],
  ['/api/eval/run', {}, 'startEvalRun'],
  ['/api/rsi/run', { mode: 'diagnose' }, 'startRsiRun'],
  ['/api/rsi/patch/review', { agentName: 'x' }, 'reviewPatch'],
  ['/api/pipeline/run', { agent: 'mais_qa_one' }, 'runPipeline'],
  ['/api/benchmark/real', {}, 'startRealBenchmark'],
];

describe('HF-SEC-2b-01b · 3. APIs protegidas (eval, rsi, pipeline, benchmark; v2 y v1)', () => {
  it.each(PROTECTED)('POST %s con Origin http://localhost:9999 → 401/403, sin ACAO y sin ejecutar el manejador', async (path, body) => {
    const before = serviceCalls();
    const res = await request('POST', path, { Origin: 'http://localhost:9999' }, body);
    expect([401, 403]).toContain(res.status);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(serviceCalls() - before).toBe(0);
  });

  it.each(PROTECTED)('POST %s con Origin http://evil.example y token válido → 403 y sin ACAO', async (path, body) => {
    const before = serviceCalls();
    const res = await request('POST', path, { Origin: 'http://evil.example', 'X-API-Key': localToken }, body);
    expect(res.status).toBe(403);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(serviceCalls() - before).toBe(0);
  });

  it.each(PROTECTED)('POST %s sin Origin ni credencial → 401/403 y sin ejecutar el manejador', async (path, body) => {
    const before = serviceCalls();
    const res = await request('POST', path, {}, body);
    expect([401, 403]).toContain(res.status);
    expect(serviceCalls() - before).toBe(0);
  });

  it.each(PROTECTED)('POST %s con el Origin exacto → 200 y ACAO = ese Origin', async (path, body, service) => {
    const origin = `http://localhost:${port}`;
    const before = h.services[service].mock.calls.length;
    const res = await request('POST', path, { Origin: origin }, body);
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(origin);
    expect(String(res.headers.vary ?? '')).toMatch(/Origin/i);
    await vi.waitFor(() => expect(h.services[service].mock.calls.length - before).toBe(1));
  });

  it('POST con el token local válido y sin Origin → 200 y sin ACAO', async () => {
    const before = h.services.startEvalRun.mock.calls.length;
    const res = await request('POST', '/api/v2/eval/run', { 'X-API-Key': localToken }, {});
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(h.services.startEvalRun.mock.calls.length - before).toBe(1);
  });

  it('GET de solo lectura con Origin ajeno → sin ACAO (el navegador no deja leer la respuesta)', async () => {
    const res = await request('GET', '/api/v2/rsi/history', { Origin: 'http://localhost:9999' });
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('preflight OPTIONS con Origin ajeno → sin ACAO', async () => {
    const res = await request('OPTIONS', '/api/v2/eval/run', {
      Origin: 'http://localhost:9999',
      'Access-Control-Request-Method': 'POST',
    });
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('HF-SEC-2b-01b · 4. X-Forwarded-For no da confianza', () => {
  function fakeReq(remoteAddress, headers) {
    const all = { host: `127.0.0.1:${port}`, ...headers };
    return {
      method: 'POST',
      headers: all,
      get: (name) => all[name.toLowerCase()],
      socket: { remoteAddress, localPort: port },
      connection: { remoteAddress },
      ip: remoteAddress,
    };
  }

  it('isTrustedLocalRequest: X-Forwarded-For: 127.0.0.1 desde 192.168.1.50 → no confiable', async () => {
    const { isTrustedLocalRequest } = await import('../../server/capabilities/_shared/context.js');
    expect(isTrustedLocalRequest(fakeReq('192.168.1.50', { 'x-forwarded-for': '127.0.0.1' }))).toBe(false);
    expect(
      isTrustedLocalRequest(
        fakeReq('192.168.1.50', { 'x-forwarded-for': '127.0.0.1', origin: `http://127.0.0.1:${port}`, 'x-api-key': localToken })
      )
    ).toBe(false);
  });

  it('requireTrustedLocal (eval/rsi/pipeline): X-Forwarded-For desde fuera → 403 y no devuelve contexto', async () => {
    const { requireTrustedLocal } = await import('../../server/capabilities/_shared/policy.js');
    const res = { statusCode: 0, body: null, status(code) { this.statusCode = code; return this; }, json(b) { this.body = b; return this; } };
    const ctx = requireTrustedLocal(
      fakeReq('192.168.1.50', { 'x-forwarded-for': '127.0.0.1', origin: `http://127.0.0.1:${port}` }),
      res,
      '/workspace'
    );
    expect(ctx).toBeNull();
    expect(res.statusCode).toBe(403);
  });

  it('upgrade de /ws/terminal desde 192.168.1.50 con X-Forwarded-For: 127.0.0.1 y Origin exacto → 403 y 0 spawns', async () => {
    const before = ptyCalls();
    const fake = fakeRemoteUpgrade({ 'x-forwarded-for': '127.0.0.1', origin: `http://127.0.0.1:${port}` });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(fake.written()).toMatch(/^HTTP\/1\.1 403/);
    expect(ptyCalls() - before).toBe(0);
    fake.sock.destroy();
  });

  it('upgrade desde 192.168.1.50 con el token válido y sin Origin → 403', async () => {
    const before = ptyCalls();
    const fake = fakeRemoteUpgrade({ 'x-forwarded-for': '127.0.0.1', 'x-api-key': localToken });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(fake.written()).toMatch(/^HTTP\/1\.1 403/);
    expect(ptyCalls() - before).toBe(0);
    fake.sock.destroy();
  });
});

describe('HF-SEC-2b-01b · 4b. X-Forwarded-For en la API por el servidor real', () => {
  it('POST /api/v2/eval/run desde 192.168.1.50 con X-Forwarded-For: 127.0.0.1 y Origin exacto → 403, sin ACAO y sin ejecutar', async () => {
    const before = serviceCalls();
    const sock = new Duplex({ read() {}, write(_c, _e, cb) { cb(); } });
    Object.defineProperty(sock, 'remoteAddress', { value: '192.168.1.50' });
    Object.defineProperty(sock, 'localPort', { value: port });
    const req = new nodeHttp.IncomingMessage(sock);
    req.method = 'POST';
    req.url = '/api/v2/eval/run';
    req.headers = {
      host: `127.0.0.1:${port}`,
      origin: `http://127.0.0.1:${port}`,
      'x-forwarded-for': '127.0.0.1',
      'content-type': 'application/json',
      'content-length': '2',
    };
    const res = new nodeHttp.ServerResponse(req);
    let statusSeen = 0;
    const finished = new Promise((resolve) => {
      const realWriteHead = res.writeHead.bind(res);
      res.writeHead = (code, ...rest) => { statusSeen = code; return realWriteHead(code, ...rest); };
      res.on('finish', () => resolve());
    });
    res.assignSocket(sock);
    server.emit('request', req, res);
    req.push('{}');
    req.push(null);
    await finished;
    expect(statusSeen).toBe(403);
    expect(res.getHeader('access-control-allow-origin')).toBeUndefined();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(serviceCalls() - before).toBe(0);
    sock.destroy();
  });
});

describe('HF-SEC-2b-01b · 5. escucha solo en 127.0.0.1', () => {
  it('el módulo llama a listen con host 127.0.0.1', () => {
    expect(h.listenCalls.length).toBeGreaterThanOrEqual(1);
    for (const args of h.listenCalls) {
      expect(args[1]).toBe('127.0.0.1');
    }
  });

  it('el servidor abierto en el test está en 127.0.0.1', () => {
    expect(server.address().address).toBe('127.0.0.1');
  });
});
