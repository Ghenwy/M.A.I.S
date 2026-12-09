// @vitest-environment node
/**
 * W.1.0a — H1: WEBOS_API_KEY no va en webServer.env (los reporters json y
 * blob lo serializan). El servidor la hereda de process.env.
 * H3: el bloque `run:` de la CI se ejecuta de verdad (no solo un test estático).
 * H7: comentarios. La clave es aleatoria y nunca se imprime.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawn, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as net from 'node:net';
import * as os from 'node:os';
import * as path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { vi } from 'vitest';

const WEBOS = path.resolve(__dirname, '../../..');
const REPO = path.resolve(WEBOS, '..');
const SCAN = path.join(WEBOS, 'scripts', 'scan-token-artifacts.sh');
const PW = path.join(WEBOS, 'node_modules', '@playwright', 'test', 'cli.js');
const REAL_CONFIG = path.join(WEBOS, 'playwright.config.ts');
const WORKFLOW = path.join(REPO, '.github', 'workflows', 'test-strategy.yml');
const HARNESS = path.join(__dirname, 'fixtures', 'ci-harness');
const key = randomBytes(32).toString('hex'); // nunca se imprime

const savedKey = process.env.WEBOS_API_KEY;
let root = '';

function containsKey(data: string | Buffer): boolean {
  return data.toString('latin1').toLowerCase().includes(key.toLowerCase());
}

function scan(targets: string[]) {
  const r = spawnSync('bash', [SCAN, ...targets], {
    env: { PATH: process.env.PATH ?? '/usr/bin:/bin', LANG: 'C.UTF-8', WEBOS_API_KEY: key },
    encoding: 'utf8',
  });
  return { code: r.status ?? 1, out: `${r.stdout}${r.stderr}` };
}

/** Lo que estos tests leen de playwright.config.ts (webServer es un único objeto). */
type ConfigLeida = { webServer: { env: Record<string, string> }; reporter?: unknown };

async function loadConfig(): Promise<ConfigLeida> {
  vi.resetModules();
  const modulo = await import('../../../playwright.config');
  return modulo.default as unknown as ConfigLeida;
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const port = (s.address() as net.AddressInfo).port;
      s.close(() => resolve(port));
    });
  });
}

function extractRunBlock(yml: string): string {
  const job = (yml.match(/\n {2}e2e-tests:\n([\s\S]*?)(?=\n {2}[a-z][\w-]*:\n)/) || [])[1] ?? '';
  const steps = job.split(/\n {6}- /).slice(1);
  const step = steps.find((s) => /pnpm exec playwright test/.test(s)) ?? '';
  const m = step.match(/\n {8}run: \|\n([\s\S]*?)(?=\n {8}working-directory:)/);
  if (!m) throw new Error('no se encontró el bloque run: del job e2e');
  const lines = m[1].split('\n');
  const indents = lines.filter((l) => l.trim()).map((l) => l.length - l.trimStart().length);
  const n = Math.min(...indents);
  return lines.map((l) => l.slice(n)).join('\n').replace(/\s+$/, '') + '\n';
}

function runCiBlock(block: string, mode: string, cwd: string): { code: number; out: string; tokenScanOk: boolean; shown: { stdout: boolean; stderr: boolean } } {
  const tmp = fs.mkdtempSync(path.join(root, 'ci-'));
  const bin = path.join(tmp, 'bin');
  fs.mkdirSync(bin);
  fs.copyFileSync(path.join(HARNESS, 'pnpm-falso'), path.join(bin, 'pnpm'));
  fs.chmodSync(path.join(bin, 'pnpm'), 0o755);
  fs.symlinkSync(path.join(WEBOS, 'scripts'), path.join(tmp, 'scripts'));
  const runnerTemp = path.join(tmp, 'runner-temp');
  fs.mkdirSync(runnerTemp);
  const githubOutput = path.join(tmp, 'github-output');
  fs.writeFileSync(githubOutput, '');
  const script = path.join(tmp, 'run.sh');
  fs.writeFileSync(script, block);
  const r = spawnSync('bash', ['-e', script], {
    cwd: tmp,
    env: {
      PATH: `${bin}:${process.env.PATH ?? '/usr/bin:/bin'}`,
      LANG: 'C.UTF-8',
      HOME: tmp,
      CI: '1',
      FAKE_MODE: mode,
      RUNNER_TEMP: runnerTemp,
      GITHUB_OUTPUT: githubOutput,
    },
    encoding: 'utf8',
  });
  const out = `${r.stdout}${r.stderr}`;
  const gho = fs.readFileSync(githubOutput, 'utf8');
  return {
    code: r.status ?? 1,
    out,
    tokenScanOk: /token_scan=ok/.test(gho),
    shown: { stdout: out.includes('visible-stdout-marker') || out.includes('ok-visible-marker'), stderr: out.includes('visible-stderr-marker') },
  };
}

beforeAll(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'w10a-h1-'));
  process.env.WEBOS_API_KEY = key;
});
afterAll(() => {
  if (savedKey === undefined) delete process.env.WEBOS_API_KEY; else process.env.WEBOS_API_KEY = savedKey;
  fs.rmSync(root, { recursive: true, force: true });
});

describe('H1: WEBOS_API_KEY no está en webServer.env de la config real', () => {
  it('Object.keys(webServer.env) es exactamente [MAIS_DISABLE_PTY] y la config serializada no contiene el token', async () => {
    process.env.WEBOS_API_KEY = key;
    const cfg = await loadConfig();
    expect(Object.keys(cfg.webServer.env)).toEqual(['MAIS_DISABLE_PTY']);
    expect(JSON.stringify(cfg).includes(key)).toBe(false);
  });

  it('--list --reporter=json y --reporter=blob sobre la config real: escáner 0, sin el token en los artefactos', () => {
    const dir = path.join(root, 'list-real');
    fs.mkdirSync(dir, { recursive: true });
    fs.symlinkSync(WEBOS + '/node_modules', path.join(dir, 'node_modules'));
    fs.symlinkSync(WEBOS + '/e2e', path.join(dir, 'e2e'));
    fs.symlinkSync(REAL_CONFIG, path.join(dir, 'playwright.config.ts'));
    const jsonOut = path.join(dir, 'results.json');
    const blobDir = path.join(dir, 'blob-report');
    const r = spawnSync(process.execPath, [PW, 'test', '-c', path.join(dir, 'playwright.config.ts'), '--list', '--reporter=json', '--reporter=blob'], {
      cwd: dir,
      env: {
        PATH: process.env.PATH ?? '/usr/bin:/bin',
        HOME: dir,
        LANG: 'C.UTF-8',
        CI: '1',
        WEBOS_API_KEY: key,
        PLAYWRIGHT_JSON_OUTPUT_NAME: jsonOut,
        PLAYWRIGHT_BLOB_OUTPUT_DIR: blobDir,
      },
      encoding: 'utf8',
    });
    const leftover = fs.existsSync(path.join(WEBOS, 'blob-report'));
    if (leftover) fs.rmSync(path.join(WEBOS, 'blob-report'), { recursive: true, force: true });
    const targets = [jsonOut, blobDir, path.join(dir, 'blob-report'), path.join(dir, 'results.json')].filter((p) => fs.existsSync(p));
    // Playwright may write results to cwd or stdout
    fs.writeFileSync(path.join(dir, 'stdout.log'), r.stdout);
    fs.writeFileSync(path.join(dir, 'stderr.log'), r.stderr);
    if (!fs.existsSync(jsonOut) && r.stdout.trim().startsWith('{')) fs.writeFileSync(jsonOut, r.stdout);
    const all = [...targets, path.join(dir, 'stdout.log'), path.join(dir, 'stderr.log')].filter((p) => fs.existsSync(p));
    const sc = scan(all);
    const blobFiles: string[] = [];
    for (const d of [blobDir, path.join(dir, 'blob-report')]) {
      if (!fs.existsSync(d)) continue;
      for (const e of fs.readdirSync(d, { recursive: true, withFileTypes: true })) {
        if (e.isFile()) blobFiles.push(path.join(e.parentPath, e.name));
      }
    }
    const jsonHas = fs.existsSync(jsonOut) ? containsKey(fs.readFileSync(jsonOut)) : containsKey(r.stdout);
    const blobHas = blobFiles.some((f) => containsKey(fs.readFileSync(f)));
    expect({ leftover, jsonHas, blobHas, scan: sc.code, printed: sc.out.includes(key) })
      .toEqual({ leftover: false, jsonHas: false, blobHas: false, scan: 0, printed: false });
  });

  it('control positivo: una config sintética con la clave en webServer.env hace que el escáner salga con 1', () => {
    const dir = path.join(root, 'list-positivo');
    fs.mkdirSync(dir, { recursive: true });
    fs.symlinkSync(WEBOS + '/node_modules', path.join(dir, 'node_modules'));
    fs.mkdirSync(path.join(dir, 'e2e'));
    fs.writeFileSync(path.join(dir, 'e2e/a.spec.ts'), "import { test } from '@playwright/test'; test('x', () => {});");
    fs.writeFileSync(path.join(dir, 'pw.config.ts'), `
import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  webServer: {
    command: 'node -e "setTimeout(()=>{}, 1e9)"',
    url: 'http://127.0.0.1:1',
    reuseExistingServer: true,
    env: { MAIS_DISABLE_PTY: '1', WEBOS_API_KEY: process.env.WEBOS_API_KEY },
  },
});
`);
    const jsonOut = path.join(dir, 'results.json');
    const r = spawnSync(process.execPath, [PW, 'test', '-c', path.join(dir, 'pw.config.ts'), '--list', '--reporter=json'], {
      cwd: dir,
      env: { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: dir, LANG: 'C.UTF-8', CI: '1', WEBOS_API_KEY: key, PLAYWRIGHT_JSON_OUTPUT_NAME: jsonOut },
      encoding: 'utf8',
    });
    if (!fs.existsSync(jsonOut) && r.stdout.trim().startsWith('{')) fs.writeFileSync(jsonOut, r.stdout);
    if (!fs.existsSync(jsonOut)) {
      fs.writeFileSync(path.join(dir, 'stdout-fallback.json'), r.stdout);
    }
    const target = fs.existsSync(jsonOut) ? jsonOut : path.join(dir, 'stdout-fallback.json');
    const sc = scan([target]);
    expect({ code: sc.code, printed: sc.out.includes(key), has: containsKey(fs.readFileSync(target)) })
      .toEqual({ code: 1, printed: false, has: true });
  });

  it('herencia: el servidor recibe la clave por process.env aunque webServer.env no la lleve (sin imprimir el valor)', async () => {
    const port = await freePort();
    const dir = path.join(root, 'herencia');
    fs.mkdirSync(dir, { recursive: true });
    fs.symlinkSync(WEBOS + '/node_modules', path.join(dir, 'node_modules'));
    const report = path.join(dir, 'echo-report.json');
    fs.writeFileSync(path.join(dir, 'echo.mjs'), `import http from 'node:http';
import fs from 'node:fs';
const k = process.env.WEBOS_API_KEY || '';
const environ = fs.readFileSync('/proc/self/environ');
const argv = fs.readFileSync('/proc/self/cmdline');
const rec = {
  hasKey: k.length >= 32,
  inEnviron: k.length >= 32 && environ.toString('latin1').includes(k),
  inArgv: k.length >= 32 && argv.toString('latin1').includes(k),
};
fs.writeFileSync(${JSON.stringify(report)}, JSON.stringify(rec));
http.createServer((q, r) => {
  r.setHeader('content-type', 'application/json');
  r.end(JSON.stringify({ hasKey: rec.hasKey, match: q.headers['x-api-key'] === k }));
}).listen(${port}, '127.0.0.1');
`);
    fs.writeFileSync(path.join(dir, 'pw.config.ts'), `
import { defineConfig } from '@playwright/test';
process.env.WEBOS_API_KEY = process.env.WEBOS_API_KEY;
export default defineConfig({
  testDir: ${JSON.stringify(dir)},
  testMatch: /herencia\\.spec\\.ts/,
  use: { baseURL: 'http://127.0.0.1:${port}' },
  webServer: {
    command: ${JSON.stringify(`${process.execPath} ${path.join(dir, 'echo.mjs')}`)},
    url: 'http://127.0.0.1:${port}',
    reuseExistingServer: false,
    env: { MAIS_DISABLE_PTY: '1' },
  },
});
`);
    fs.writeFileSync(path.join(dir, 'herencia.spec.ts'), `
import { test, expect } from ${JSON.stringify(path.join(WEBOS, 'e2e/helpers/api-request').replace(/\.ts$/, ''))};
test('el eco ve la clave', async ({ request }) => {
  const r = await request.get('/');
  expect(r.status()).toBe(200);
  const j = await r.json();
  expect(j.hasKey).toBe(true);
  expect(j.match).toBe(true);
});
`);
    const r = spawnSync(process.execPath, [PW, 'test', '-c', path.join(dir, 'pw.config.ts')], {
      cwd: dir,
      env: { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: dir, LANG: 'C.UTF-8', CI: '1', WEBOS_API_KEY: key },
      encoding: 'utf8',
    });
    const rec = JSON.parse(fs.readFileSync(report, 'utf8')) as { hasKey: boolean; inEnviron: boolean; inArgv: boolean };
    expect({ pw: r.status, hasKey: rec.hasKey, inEnviron: rec.inEnviron, inArgv: rec.inArgv, printed: `${r.stdout}${r.stderr}`.includes(key) })
      .toEqual({ pw: 0, hasKey: true, inEnviron: true, inArgv: false, printed: false });
  });

  it('mutación: restaurar WEBOS_API_KEY en webServer.env pone en rojo el --list --reporter=json (escáner 1)', () => {
    const src = fs.readFileSync(REAL_CONFIG, 'utf8');
    const mutated = src.replace(
      'env: { MAIS_DISABLE_PTY: \'1\' },',
      'env: { MAIS_DISABLE_PTY: \'1\', WEBOS_API_KEY: webosApiKey },',
    );
    expect(mutated === src).toBe(false);
    const dir = path.join(root, 'list-mut');
    fs.mkdirSync(dir, { recursive: true });
    fs.symlinkSync(WEBOS + '/node_modules', path.join(dir, 'node_modules'));
    fs.symlinkSync(WEBOS + '/e2e', path.join(dir, 'e2e'));
    fs.writeFileSync(path.join(dir, 'playwright.config.ts'), mutated);
    const jsonOut = path.join(dir, 'results.json');
    const r = spawnSync(process.execPath, [PW, 'test', '-c', path.join(dir, 'playwright.config.ts'), '--list', '--reporter=json'], {
      cwd: dir,
      env: { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: dir, LANG: 'C.UTF-8', CI: '1', WEBOS_API_KEY: key, PLAYWRIGHT_JSON_OUTPUT_NAME: jsonOut },
      encoding: 'utf8',
    });
    if (!fs.existsSync(jsonOut) && r.stdout.trim().startsWith('{')) fs.writeFileSync(jsonOut, r.stdout);
    const target = fs.existsSync(jsonOut) ? jsonOut : (() => { const p = path.join(dir, 'out.json'); fs.writeFileSync(p, r.stdout); return p; })();
    const sc = scan([target]);
    expect({ scan: sc.code, printed: sc.out.includes(key), has: containsKey(fs.readFileSync(target)) })
      .toEqual({ scan: 1, printed: false, has: true });
  });

  it('la config real no usa reporters json ni blob, y el workflow e2e no pasa --reporter', async () => {
    const cfg = await loadConfig();
    const reporters = JSON.stringify(cfg.reporter ?? []);
    expect({ json: /['"]json['"]/.test(reporters), blob: /['"]blob['"]/.test(reporters) })
      .toEqual({ json: false, blob: false });
    const yml = fs.readFileSync(WORKFLOW, 'utf8');
    const job = (yml.match(/\n {2}e2e-tests:\n([\s\S]*?)(?=\n {2}[a-z][\w-]*:\n)/) || [])[1] ?? '';
    const run = job.split(/\n {6}- /).slice(1).find((s) => /pnpm exec playwright test/.test(s)) ?? '';
    expect(run).not.toMatch(/--reporter\b/);
    expect(run).toMatch(/scan-token-artifacts\.sh test-results playwright-report blob-report /);
    // N2: tampoco por variable de entorno (PW_TEST_REPORTER) en ningún env: del workflow.
    expect(yml).not.toMatch(/PW_TEST_REPORTER/);
  });
});

describe('H3: ejecución real del bloque run: de la CI', () => {
  const yml = fs.readFileSync(WORKFLOW, 'utf8');
  const block = extractRunBlock(yml);

  it('el bloque extraído del workflow es el que se ejecuta (y el pnpm-falso es la copia sin editar del arnés de Seguridad, por sha256 fijado)', () => {
    expect(block).toMatch(/pnpm exec playwright test/);
    expect(block).toMatch(/scan-token-artifacts\.sh/);
    expect(block).toMatch(/token_scan=ok/);
    // sha256 del pnpm-falso del arnés de Seguridad (revisión de aa6c7f19, sección 11). Sin rutas
    // fuera del repo: así el test pasa igual en un clon limpio y en la CI.
    const copia = fs.readFileSync(path.join(HARNESS, 'pnpm-falso'));
    expect(createHash('sha256').update(copia).digest('hex'))
      .toBe('ee91894d8ef79b6aa4beb7f176f428c2ec773598cf29ced4fb6dc45c2bc5c7bc');
  });

  it('con el token en stdout: no hay token_scan=ok y stdout/stderr no salen', () => {
    const r = runCiBlock(block, 'leak-stdout', root);
    expect({ tokenScanOk: r.tokenScanOk, shown: r.shown.stdout, codeOk: r.code !== 0 })
      .toEqual({ tokenScanOk: false, shown: false, codeOk: true });
    expect(r.out.includes(key)).toBe(false);
  });

  it('con el token solo en un artefacto: no hay token_scan=ok y stdout no sale', () => {
    const r = runCiBlock(block, 'leak-artifact', root);
    expect({ tokenScanOk: r.tokenScanOk, shown: r.shown.stdout, codeOk: r.code !== 0 })
      .toEqual({ tokenScanOk: false, shown: false, codeOk: true });
  });

  it('con trace.zip corrupto: no hay token_scan=ok y stdout no sale', () => {
    const r = runCiBlock(block, 'corrupt-zip', root);
    expect({ tokenScanOk: r.tokenScanOk, shown: r.shown.stdout, codeOk: r.code !== 0 })
      .toEqual({ tokenScanOk: false, shown: false, codeOk: true });
  });

  it('sin token, pnpm falla: token_scan=ok y stdout/stderr sí salen; exit 1', () => {
    const r = runCiBlock(block, 'clean-fail', root);
    expect({ tokenScanOk: r.tokenScanOk, stdout: r.shown.stdout, stderr: r.shown.stderr, code: r.code })
      .toEqual({ tokenScanOk: true, stdout: true, stderr: true, code: 1 });
  });

  it('sin token, todo bien: token_scan=ok, stdout sale, exit 0', () => {
    const r = runCiBlock(block, 'clean-ok', root);
    expect({ tokenScanOk: r.tokenScanOk, stdout: r.shown.stdout, code: r.code })
      .toEqual({ tokenScanOk: true, stdout: true, code: 0 });
  });

  it('mutación M6 (scan || true): con token en stdout habría token_scan=ok (el criterio del test real fallaría)', () => {
    const mutated = block.replace(
      /bash scripts\/scan-token-artifacts\.sh[^\n]*/,
      (m) => `${m} || true`,
    );
    expect(mutated === block).toBe(false);
    const r = runCiBlock(mutated, 'leak-stdout', root);
    expect({ tokenScanOk: r.tokenScanOk, shown: r.shown.stdout })
      .toEqual({ tokenScanOk: true, shown: true });
  });
});
