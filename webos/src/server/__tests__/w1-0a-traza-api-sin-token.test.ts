// @vitest-environment node
/**
 * W.1.0a — el token local no puede acabar en NINGÚN artefacto de Playwright
 * (Cris, bloqueante), aunque la CI no lo suba.
 *
 * Ejecución REAL de `playwright test` (sin navegador): un spec mínimo usa la
 * fixture `request` de e2e/helpers/api-request.ts contra un eco propio en
 * 127.0.0.1:0, con el token sintético en WEBOS_API_KEY. Después se escanea con
 * scripts/scan-token-artifacts.sh todo test-results/ y playwright-report/
 * (informe HTML incluido) y el stdout/stderr de la ejecución.
 *
 * - Con `use.trace: 'on'`, con `--trace on` en la CLI y con PWDEBUG=1, el
 *   escáner debe salir con 0, y el eco debe haber recibido X-API-Key.
 * - Control positivo: el mismo trace.zip real con el token sembrado → exit 1.
 *
 * La clave es aleatoria y nunca se imprime: las aserciones comparan booleanos.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawn, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as os from 'node:os';
import * as path from 'node:path';
import * as zlib from 'node:zlib';
import { randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { ApiClient } from '../../../e2e/helpers/api-request.ts';

const WEBOS = path.resolve(__dirname, '../../..');
const HELPER = path.join(WEBOS, 'e2e', 'helpers', 'api-request.ts');
const SCAN = path.join(WEBOS, 'scripts', 'scan-token-artifacts.sh');
const PW = path.join(WEBOS, 'node_modules', '@playwright', 'test', 'cli.js');
const key = randomBytes(32).toString('hex'); // nunca se imprime

let echo: http.Server;
let port = 0;
let root = '';
let received: string[] = [];

type Run = { dir: string; code: number | null; out: string; err: string };

function writeSuite(dir: string, trace: string) {
  fs.mkdirSync(dir, { recursive: true });
  fs.symlinkSync(path.join(WEBOS, 'node_modules'), path.join(dir, 'node_modules'));
  fs.writeFileSync(path.join(dir, 'pw.config.ts'), `import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: __dirname, testMatch: /api-token\\.spec\\.ts/, outputDir: __dirname + '/test-results',
  reporter: [['list'], ['html', { outputFolder: __dirname + '/playwright-report', open: 'never' }], ['junit', { outputFile: __dirname + '/test-results/junit.xml' }]],
  use: { baseURL: 'http://127.0.0.1:${port}', trace: '${trace}' },
});
`);
  fs.writeFileSync(path.join(dir, 'api-token.spec.ts'), `import { test, expect } from ${JSON.stringify(HELPER.replace(/\.ts$/, ''))};
test('la fixture request manda X-API-Key al eco', async ({ request }) => {
  const r = await request.get('/api/system/health');
  expect(r.status()).toBe(200);
  const p = await request.post('http://localhost:${port}/api/shell/exec', { headers: { 'x-csrf-token': 'abc' }, data: { cmd: 'echo' } });
  expect(p.status()).toBe(200);
  expect((await p.json()).ok).toBe(true);
});
`);
}

function runPlaywright(name: string, trace: string, args: string[] = [], extraEnv: Record<string, string> = {}): Promise<Run> {
  const dir = path.join(root, name);
  writeSuite(dir, trace);
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [PW, 'test', '-c', path.join(dir, 'pw.config.ts'), ...args], {
      cwd: dir,
      env: { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: dir, LANG: 'C.UTF-8', CI: '1', WEBOS_API_KEY: key, ...extraEnv },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('close', (code) => {
      fs.writeFileSync(path.join(dir, 'stdout.log'), out);
      fs.writeFileSync(path.join(dir, 'stderr.log'), err);
      resolve({ dir, code, out, err });
    });
  });
}

function scan(targets: string[]) {
  const r = spawnSync('bash', [SCAN, ...targets], {
    env: { PATH: process.env.PATH ?? '/usr/bin:/bin', LANG: 'C.UTF-8', WEBOS_API_KEY: key },
    encoding: 'utf8',
  });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

const artifacts = (run: Run) => ['test-results', 'playwright-report', 'stdout.log', 'stderr.log'].map((t) => path.join(run.dir, t));
const findFiles = (dir: string, re: RegExp): string[] => fs.existsSync(dir)
  ? fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && re.test(e.name)).map((e) => path.join(e.parentPath, e.name))
  : [];

/** Zip deflate mínimo, para rehacer un trace.zip real con un miembro sembrado. */
function makeZip(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const locals: Buffer[] = []; const centrals: Buffer[] = []; let offset = 0;
  for (const e of entries) {
    const comp = zlib.deflateRawSync(e.data); const crc = zlib.crc32(e.data) >>> 0; const name = Buffer.from(e.name);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(e.data.length, 22); lh.writeUInt16LE(name.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(e.data.length, 24); ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(offset, 42);
    locals.push(lh, name, comp); centrals.push(ch, name); offset += 30 + name.length + comp.length;
  }
  const cd = Buffer.concat(centrals); const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

let traceOn: Run;
let traceCli: Run;
let pwdebug: Run;

beforeAll(async () => {
  echo = http.createServer((req, res) => {
    received.push(String(req.headers['x-api-key'] ?? ''));
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"ok":true}');
  });
  await new Promise<void>((r) => echo.listen(0, '127.0.0.1', r));
  port = (echo.address() as AddressInfo).port;
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'w10a-traza-api-'));
  received = [];
  traceOn = await runPlaywright('trace-on', 'on');
  traceCli = await runPlaywright('trace-cli', 'off', ['--trace', 'on']);
  pwdebug = await runPlaywright('pwdebug', 'on', ['--trace', 'on'], { PWDEBUG: '1' });
}, 180_000);

afterAll(async () => {
  echo?.closeAllConnections?.();
  await new Promise((r) => echo?.close(r));
  fs.rmSync(root, { recursive: true, force: true });
});

describe('traza de la API sin token: ejecución real de Playwright', () => {
  it('las tres ejecuciones pasan y el eco recibe X-API-Key = WEBOS_API_KEY en cada petición', () => {
    for (const r of [traceOn, traceCli, pwdebug]) expect(r.code).toBe(0);
    expect(received.length).toBe(6);
    expect(received.every((k) => k === key)).toBe(true);
  });

  it('hay trace.zip reales (use.trace on, --trace on y PWDEBUG) e informe HTML', () => {
    for (const r of [traceOn, traceCli, pwdebug]) {
      expect(findFiles(path.join(r.dir, 'test-results'), /^trace\.zip$/).length).toBeGreaterThan(0);
      expect(fs.existsSync(path.join(r.dir, 'playwright-report', 'index.html'))).toBe(true);
    }
  });

  it("use.trace: 'on' → el escáner sale con 0 en test-results, playwright-report y stdout/stderr", () => {
    const r = scan(artifacts(traceOn));
    expect(r.out.includes(key)).toBe(false);
    expect(r.code).toBe(0);
  });

  it('--trace on en la CLI → exit 0', () => {
    const r = scan(artifacts(traceCli));
    expect(r.out.includes(key)).toBe(false);
    expect(r.code).toBe(0);
  });

  it('PWDEBUG=1 con --trace on → exit 0', () => {
    const r = scan(artifacts(pwdebug));
    expect(r.out.includes(key)).toBe(false);
    expect(r.code).toBe(0);
  });

  // Seguridad: el valor estaba en 0-trace.trace y 0-trace.network (APIRequestContext
  // trazado). Se abren esos miembros, y todos los .trace/.network, de cada trace.zip real.
  it('ningún trace.zip real contiene el token en 0-trace.trace, 0-trace.network ni en otro .trace/.network', () => {
    const needle = key.toLowerCase();
    for (const r of [traceOn, traceCli, pwdebug]) {
      const zips = findFiles(path.join(r.dir, 'test-results'), /^trace\.zip$/);
      expect(zips.length).toBeGreaterThan(0);
      for (const z of zips) {
        const members = spawnSync('unzip', ['-Z1', z], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
        const traceMembers = members.filter((m) => /\.(trace|network)$/.test(m));
        expect(traceMembers.length).toBeGreaterThan(0);
        for (const m of ['0-trace.trace', '0-trace.network', ...traceMembers]) {
          if (!members.includes(m)) continue;
          const body = spawnSync('unzip', ['-p', z, m], { maxBuffer: 256 * 1024 * 1024 }).stdout as Buffer;
          expect({ zip: path.relative(root, z), miembro: m, token: body.toString('latin1').toLowerCase().includes(needle) })
            .toEqual({ zip: path.relative(root, z), miembro: m, token: false });
        }
      }
    }
  });

  it('el stdout y el stderr de Playwright no contienen el token', () => {
    for (const r of [traceOn, traceCli, pwdebug]) expect(`${r.out}${r.err}`.includes(key)).toBe(false);
  });
});

describe('control positivo: token sembrado en un trace.zip real', () => {
  it('el mismo trace.zip real con un miembro que contiene el token → exit 1, sin mostrar el valor', () => {
    const real = findFiles(path.join(traceOn.dir, 'test-results'), /^trace\.zip$/)[0];
    const x = path.join(root, 'sembrado-x');
    fs.mkdirSync(x);
    expect(spawnSync('unzip', ['-qq', real, '-d', x]).status).toBe(0);
    const entries = fs.readdirSync(x, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
      .map((e) => ({ name: path.relative(x, path.join(e.parentPath, e.name)), data: fs.readFileSync(path.join(e.parentPath, e.name)) }));
    entries.push({ name: 'sembrado.network', data: Buffer.from(JSON.stringify({ headers: [{ name: 'X-API-Key', value: key }] })) });
    const dir = path.join(root, 'sembrado', 'test-results', 't');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'trace.zip'), makeZip(entries));
    const r = scan([path.join(root, 'sembrado', 'test-results')]);
    expect(r.code).toBe(1);
    expect(r.out).toContain('trace.zip!/sembrado.network');
    expect(r.out.includes(key)).toBe(false);
  });
});

describe('el helper no usa un APIRequestContext de Playwright (que el runner traza siempre)', () => {
  const src = fs.readFileSync(HELPER, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  it('no llama a request.newContext ni depende de la fixture playwright', () => {
    expect(src).not.toMatch(/\.newContext\s*\(/);
    expect(src).not.toMatch(/\{\s*playwright\b/);
  });
});

describe('cliente de la API del helper: solo loopback, cookies y sin redirecciones', () => {
  let srv: http.Server;
  let sport = 0;
  const hits: Array<{ url: string; key: boolean; cookie: string }> = [];
  beforeAll(async () => {
    srv = http.createServer((req, res) => {
      hits.push({ url: req.url ?? '', key: req.headers['x-api-key'] === key, cookie: String(req.headers.cookie ?? '') });
      if (req.url === '/csrf') { res.writeHead(200, { 'Set-Cookie': ['csrf_token=abc123; Path=/; SameSite=Strict', 'otra=1; Path=/'] }); res.end('{}'); return; }
      if (req.url === '/redir') { res.writeHead(302, { Location: 'http://example.invalid/' }); res.end(); return; }
      res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"ok":true}');
    });
    await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
    sport = (srv.address() as AddressInfo).port;
  });
  afterAll(async () => { srv?.closeAllConnections?.(); await new Promise((r) => srv?.close(r)); });

  it('rechaza un host que no es loopback sin hacer la petición y sin mostrar el token', async () => {
    const { createApiClient } = await import('../../../e2e/helpers/api-request.ts');
    const c = createApiClient(`http://127.0.0.1:${sport}`, key);
    const err = await c.get('http://fonts.googleapis.com/css').catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect(String((err as Error).message).includes(key)).toBe(false);
  });

  it('guarda las cookies (CSRF de doble envío) y expone set-cookie como headers() de Playwright', async () => {
    const { createApiClient } = await import('../../../e2e/helpers/api-request.ts');
    const c = createApiClient(`http://127.0.0.1:${sport}`, key);
    hits.length = 0;
    const r = await c.get('/csrf');
    expect(r.headers()['set-cookie']).toMatch(/csrf_token=abc123/);
    const p = await c.post('/x', { headers: { 'x-csrf-token': 'abc123' }, data: { a: 1 } });
    expect(p.ok()).toBe(true);
    expect((await p.json()).ok).toBe(true);
    expect(hits[1].cookie).toBe('csrf_token=abc123; otra=1');
    expect(hits.every((h) => h.key)).toBe(true);
  });

  it('no sigue redirecciones (el token no sale del loopback)', async () => {
    const { createApiClient } = await import('../../../e2e/helpers/api-request.ts');
    const c = createApiClient(`http://127.0.0.1:${sport}`, key);
    const r = await c.get('/redir');
    expect(r.status()).toBe(302);
  });

  async function clienteMutado(mutar: (src: string) => string): Promise<(base: string, k: string) => ApiClient> {
    const dir = fs.mkdtempSync(path.join(root || os.tmpdir(), 'h2-mut-'));
    fs.symlinkSync(path.join(WEBOS, 'node_modules'), path.join(dir, 'node_modules'));
    const dest = path.join(dir, 'api-request.ts');
    fs.writeFileSync(dest, mutar(fs.readFileSync(HELPER, 'utf8')));
    return (await import(dest)).createApiClient;
  }

  it('H2: 0.0.0.0, [::ffff:7f00:1] y localhost. no llegan al servidor; el mensaje es el de la guardia, sin el token', async () => {
    const { createApiClient } = await import('../../../e2e/helpers/api-request.ts');
    const c = createApiClient(`http://127.0.0.1:${sport}`, key);
    for (const host of ['0.0.0.0', '[::ffff:7f00:1]', 'localhost.']) {
      hits.length = 0;
      const err = await c.get(`http://${host}:${sport}/no-debe-llegar`).catch((e: Error) => e);
      const msg = String((err as Error).message);
      expect({ host, llegaron: hits.length, guarda: /solo habla con/.test(msg), token: msg.includes(key) })
        .toEqual({ host, llegaron: 0, guarda: true, token: false });
    }
  });

  it('H2: localhost.evil, nip.io, localhost%2eevil.com y 127.0.0.1@evil.com dan el mensaje exacto de la guardia', async () => {
    const { createApiClient } = await import('../../../e2e/helpers/api-request.ts');
    const c = createApiClient(`http://127.0.0.1:${sport}`, key);
    const urls = [
      'http://localhost.evil/',
      'http://127.0.0.1.nip.io/',
      'http://localhost%2eevil.com/',
      'http://127.0.0.1@evil.com/',
    ];
    for (const url of urls) {
      hits.length = 0;
      const err = await c.get(url).catch((e: Error) => e);
      const msg = String((err as Error).message);
      expect({
        url,
        llegaron: hits.length,
        guarda: /El cliente de la API solo habla con 127\.0\.0\.1, localhost o \[::1\]/.test(msg),
        token: msg.includes(key),
      }).toEqual({ url, llegaron: 0, guarda: true, token: false });
    }
  });

  it('H2: http://localhost y http://[::1] están permitidos (no son la guardia)', async () => {
    const { createApiClient } = await import('../../../e2e/helpers/api-request.ts');
    const c = createApiClient(`http://127.0.0.1:${sport}`, key);
    hits.length = 0;
    const r = await c.get(`http://localhost:${sport}/via-localhost`);
    expect(r.status()).toBe(200);
    expect(hits.some((h) => h.url === '/via-localhost')).toBe(true);
    const errOrRes = await c.get(`http://[::1]:${sport}/via-v6`).then((res) => res, (e: Error) => e);
    if (errOrRes instanceof Error) {
      expect(/solo habla con/.test(errOrRes.message)).toBe(false);
      expect(errOrRes.message.includes(key)).toBe(false);
    } else {
      expect(errOrRes.status()).toBe(200);
    }
  });

  it('H2 mutación M2 (quitar la guardia de host): 0.0.0.0 y [::ffff:7f00:1] llegan, también sin red', async () => {
    const createApiClient = await clienteMutado((src) => src.replace(
      /if \(!LOOPBACK\.has\(target\.hostname\) \|\| !\/\^https\?:\$\/\.test\(target\.protocol\)\) \{[\s\S]*?\n    \}/,
      'if (!/^https?:$/.test(target.protocol)) { throw new Error(`protocolo no http (pedido: ${target.protocol}//${target.hostname})`); }',
    ));
    const c = createApiClient(`http://127.0.0.1:${sport}`, key);
    for (const host of ['0.0.0.0', '[::ffff:7f00:1]']) {
      hits.length = 0;
      await c.get(`http://${host}:${sport}/m2`).catch(() => {});
      expect({ host, llegaron: hits.length }).toEqual({ host, llegaron: 1 });
    }
  });

  it('H2 mutación M4 (aceptar hosts que empiecen por localhost): localhost.evil no da el mensaje de la guardia', async () => {
    const createApiClient = await clienteMutado((src) => src.replace(
      'LOOPBACK.has(target.hostname)',
      "(LOOPBACK.has(target.hostname) || target.hostname.toLowerCase().startsWith('localhost'))",
    ));
    const c = createApiClient(`http://127.0.0.1:${sport}`, key);
    const err = await c.get('http://localhost.evil/x').catch((e: Error) => e);
    expect(/solo habla con/.test(String((err as Error).message))).toBe(false);
  });
});
