// @vitest-environment node
/**
 * HF-SEC-2b-01b, punto 2 de Cris — Host exacto global en agent-lab (M.A.I.S).
 *
 * Todas las rutas (GET, SSE /api/events, reports, history, health y
 * estáticos de dist/) exigen un Host exacto del propio servidor. Con un Host
 * ajeno: 403 y el manejador no se ejecuta. Con el Host exacto: 200.
 *
 * Igual que hf-sec-2b-01b-agent-lab.test.js: node-pty, child_process y los
 * servicios simulados; http.createServer envuelto (solo 127.0.0.1:0).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as nodeHttp from 'node:http';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const h = vi.hoisted(() => ({ ptySpawn: null, cpCalls: [], servers: [], services: {} }));

vi.mock('node-pty', async () => {
  const { vi: v } = await import('vitest');
  h.ptySpawn = v.fn(() => ({ pid: -1, write: v.fn(), resize: v.fn(), kill: v.fn(), onData: v.fn(), onExit: v.fn() }));
  return { spawn: h.ptySpawn, default: { spawn: h.ptySpawn } };
});

function blockedChildProcess(actual) {
  const block = (name) => (...args) => {
    h.cpCalls.push([name, String(args[0])]);
    throw new Error(`child_process.${name} bloqueado en los tests de HF-SEC-2b-01b`);
  };
  const o = {
    spawn: block('spawn'), spawnSync: block('spawnSync'), exec: block('exec'), execSync: block('execSync'),
    execFile: block('execFile'), execFileSync: block('execFileSync'), fork: block('fork'),
  };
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

// Servicios: espías con datos de prueba (así un 200 demuestra que el manejador corrió).
const FIXTURES = {
  getEvalBenchmark: { agents: [] },
  getEvalBaseline: { agents: [] },
  getEvalReport: '# informe de prueba',
  getHistoryTrends: { sessions: 0, agents: {}, improvements: {} },
  getRsiHistory: { entries: [] },
  getRsiDiagnosis: { agents: [] },
  getPipelineHistory: { entries: [] },
  getRealBenchmark: { results: [] },
};
function spyService(names) {
  return async (importOriginal) => {
    const actual = await importOriginal();
    const { vi: v } = await import('vitest');
    const out = { ...actual };
    for (const name of names) {
      h.services[name] = v.fn(() => FIXTURES[name]);
      out[name] = h.services[name];
    }
    return out;
  };
}
vi.mock('../../server/capabilities/eval-api/service.js', spyService(['getEvalBenchmark', 'getEvalBaseline', 'getEvalReport', 'startEvalRun']));
vi.mock('../../server/capabilities/rsi-api/service.js', spyService(['getHistoryTrends', 'getRsiHistory', 'getRsiDiagnosis', 'startRsiRun', 'reviewPatch']));
vi.mock('../../server/capabilities/pipeline-api/service.js', spyService(['getPipelineHistory', 'runPipeline']));
vi.mock('../../server/capabilities/benchmark-api/service.js', spyService(['getRealBenchmark', 'startRealBenchmark']));

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const distDir = path.join(appRoot, 'dist');
let createdDist = false;

const savedExtra = process.env.AGENT_LAB_ALLOWED_ORIGINS;
const savedToken = process.env.AGENT_LAB_API_KEY;
let server;
let port = 0;
let assetPath = null;

function request(method, urlPath, headers = {}, body, { headOnly = false } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : JSON.stringify(body);
    const req = nodeHttp.request(
      {
        host: '127.0.0.1', port, method, path: urlPath,
        headers: payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload), ...headers } : headers,
      },
      (res) => {
        if (headOnly && res.statusCode === 200) {
          // SSE: basta con la cabecera y el primer trozo; se corta la conexión.
          res.once('data', (chunk) => {
            resolve({ status: res.statusCode, headers: res.headers, body: chunk.toString() });
            req.destroy();
          });
          return;
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks).toString() }));
      }
    );
    req.on('error', (err) => (err.code === 'ECONNRESET' ? undefined : reject(err)));
    if (payload) req.write(payload);
    req.end();
  });
}

const serviceCalls = () => Object.values(h.services).reduce((n, fn) => n + fn.mock.calls.length, 0);
const exactHost = () => `127.0.0.1:${port}`;

beforeAll(async () => {
  delete process.env.AGENT_LAB_ALLOWED_ORIGINS;
  delete process.env.AGENT_LAB_API_KEY;
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    fs.mkdirSync(path.join(distDir, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(distDir, 'index.html'), '<!doctype html><title>agent-lab</title>');
    fs.writeFileSync(path.join(distDir, 'assets', 'app.js'), 'console.log(1)');
    createdDist = true;
  }
  const asset = fs.readdirSync(path.join(distDir, 'assets')).find((f) => f.endsWith('.js'));
  assetPath = asset ? `/assets/${asset}` : null;
  const mod = await import('../../server.js');
  if (typeof mod.startAgentLab === 'function') mod.startAgentLab();
  server = h.servers[0];
  if (!server.listening) await new Promise((resolve) => server.once('listening', resolve));
  port = server.address().port;
});

afterAll(async () => {
  if (savedExtra !== undefined) process.env.AGENT_LAB_ALLOWED_ORIGINS = savedExtra;
  if (savedToken !== undefined) process.env.AGENT_LAB_API_KEY = savedToken;
  server.closeAllConnections?.();
  await new Promise((resolve) => server.close(() => resolve()));
  if (createdDist) fs.rmSync(distDir, { recursive: true, force: true });
  expect(h.cpCalls).toEqual([]);
});

// [ruta, servicio que la atiende (o null), tipo]
const GET_ROUTES = [
  ['/api/v2/health', null, 'json'],
  ['/api/health', null, 'json'],
  ['/api/v2/eval/benchmark', 'getEvalBenchmark', 'json'],
  ['/api/v2/eval/baseline', 'getEvalBaseline', 'json'],
  ['/api/v2/eval/report', 'getEvalReport', 'text'],
  ['/api/eval/benchmark', 'getEvalBenchmark', 'json'],
  ['/api/eval/baseline', 'getEvalBaseline', 'json'],
  ['/api/eval/report', 'getEvalReport', 'text'],
  ['/api/v2/rsi/history', 'getRsiHistory', 'json'],
  ['/api/v2/rsi/history/trends', 'getHistoryTrends', 'json'],
  ['/api/v2/rsi/diagnosis', 'getRsiDiagnosis', 'json'],
  ['/api/rsi/history', 'getRsiHistory', 'json'],
  ['/api/rsi/history/trends', 'getHistoryTrends', 'json'],
  ['/api/rsi/diagnosis', 'getRsiDiagnosis', 'json'],
  ['/api/v2/pipeline/history', 'getPipelineHistory', 'json'],
  ['/api/pipeline/history', 'getPipelineHistory', 'json'],
  ['/api/v2/benchmark/real', 'getRealBenchmark', 'json'],
  ['/api/benchmark/real', 'getRealBenchmark', 'json'],
  ['/api/v2/events', null, 'sse'],
  ['/api/events', null, 'sse'],
  ['/', null, 'html'],
  ['/index.html', null, 'html'],
  ['/ruta/de/la/spa', null, 'html'],
];

describe('HF-SEC-2b-01b · Host exacto global: Host ajeno → 403 sin ejecutar el manejador', () => {
  it.each(GET_ROUTES)('GET %s con Host evil.example → 403', async (route, service, kind) => {
    const before = service ? h.services[service].mock.calls.length : 0;
    const res = await request('GET', route, { Host: `evil.example:${port}` });
    expect(res.status).toBe(403);
    expect(JSON.parse(res.body).error.reason).toBe('host_not_allowed');
    if (service) expect(h.services[service].mock.calls.length - before).toBe(0);
    if (kind === 'sse') expect(res.body).not.toContain('connected');
    if (kind === 'html') expect(res.body).not.toMatch(/<!doctype html/i);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('el estático de dist/assets con Host ajeno → 403', async () => {
    expect(assetPath).not.toBeNull();
    const res = await request('GET', assetPath, { Host: `evil.example:${port}` });
    expect(res.status).toBe(403);
  });

  it.each([
    ['localhost:9999', () => 'localhost:9999'],
    ['127.0.0.1:9999', () => '127.0.0.1:9999'],
    ['127.0.0.1 (sin puerto)', () => '127.0.0.1'],
    ['0.0.0.0:<puerto>', () => `0.0.0.0:${port}`],
    ['192.168.1.50:<puerto>', () => `192.168.1.50:${port}`],
    ['127.0.0.1:<puerto>.evil.example', () => `127.0.0.1:${port}.evil.example`],
  ])('Host %s en /api/v2/eval/report → 403', async (_label, hostFn) => {
    const before = serviceCalls();
    const res = await request('GET', '/api/v2/eval/report', { Host: hostFn() });
    expect(res.status).toBe(403);
    expect(serviceCalls() - before).toBe(0);
  });

  it('HEAD y OPTIONS con Host ajeno → 403', async () => {
    expect((await request('HEAD', '/api/v2/rsi/history', { Host: `evil.example:${port}` })).status).toBe(403);
    expect((await request('OPTIONS', '/api/v2/rsi/history', { Host: `evil.example:${port}`, Origin: `http://evil.example:${port}` })).status).toBe(403);
  });
});

describe('HF-SEC-2b-01b · Host exacto global: Host exacto → 200', () => {
  it.each(GET_ROUTES)('GET %s con el Host exacto → 200', async (route, service, kind) => {
    const before = service ? h.services[service].mock.calls.length : 0;
    const res = await request('GET', route, { Host: exactHost() }, undefined, { headOnly: kind === 'sse' });
    expect(res.status).toBe(200);
    if (service) expect(h.services[service].mock.calls.length - before).toBe(1);
    if (kind === 'sse') {
      expect(res.headers['content-type']).toMatch(/text\/event-stream/);
      expect(res.body).toContain('connected');
    }
    if (kind === 'html') expect(res.headers['content-type']).toMatch(/text\/html/);
  });

  it('el estático de dist/assets con el Host exacto → 200', async () => {
    const res = await request('GET', assetPath, { Host: exactHost() });
    expect(res.status).toBe(200);
  });

  it.each([
    ['127.0.0.1:<puerto>', () => `127.0.0.1:${port}`],
    ['localhost:<puerto>', () => `localhost:${port}`],
    ['[::1]:<puerto>', () => `[::1]:${port}`],
    ['LOCALHOST:<puerto>', () => `LOCALHOST:${port}`],
  ])('la UI de :4175 (aquí el puerto real) carga con su propio Host %s', async (_label, hostFn) => {
    const res = await request('GET', '/', { Host: hostFn() });
    expect(res.status).toBe(200);
    expect(res.body).toMatch(/<!doctype html/i);
  });
});

/**
 * H1 (revisión de Seguridad): una guardia montada por ruta en server.js no
 * cubre las variantes que el router acepta (`//run`, mayúsculas, barra
 * final…). En eval, rsi, pipeline y benchmark la guardia está dentro del
 * manejador (requireTrustedLocal), así que esas variantes no la saltan.
 */
describe('HF-SEC-2b-01b · H1: variantes de ruta en eval/rsi/pipeline/benchmark', () => {
  const RUNS = [
    ['/run', 'eval', 'startEvalRun'],
    ['/run', 'rsi', 'startRsiRun'],
    ['/patch/review', 'rsi', 'reviewPatch'],
    ['/run', 'pipeline', 'runPipeline'],
    ['/real', 'benchmark', 'startRealBenchmark'],
  ];
  const CASES = [];
  for (const [tail, base, service] of RUNS) {
    for (const prefix of ['/api/v2', '/api']) {
      for (const route of [
        `${prefix}/${base}/${tail.slice(1)}`.replace(`/${base}/`, `/${base}//`),
        `${prefix}//${base}${tail}`,
        `${prefix}/${base}${tail}/`,
        `${prefix}/${base.toUpperCase()}${tail.toUpperCase()}`,
        `${prefix}/${base}${tail};x`,
      ]) CASES.push([route, service]);
    }
  }
  it.each(CASES)('POST %s con Origin ajeno y sin token → no 2xx y %s no corre', async (route, service) => {
    const before = h.services[service].mock.calls.length;
    const res = await request('POST', route, { Host: exactHost(), Origin: 'http://evil.example' }, { agent: 'x' });
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(h.services[service].mock.calls.length - before).toBe(0);
  });
});
