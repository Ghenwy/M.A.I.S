// @vitest-environment node
/**
 * W.1.0a — escaneo del token local en los artefactos de Playwright (M2-b,
 * Seguridad y QA de b885f7a; Cris: escanear test-results/ incluido trace.zip).
 *
 * Con `trace: 'retain-on-failure'`, la traza de un test que falla guarda las
 * cabeceras de la fixture `request`, X-API-Key incluido, DENTRO de trace.zip
 * (comprimido: un grep sobre el .zip no lo ve). scripts/scan-token-artifacts.sh
 * busca WEBOS_API_KEY en ficheros sueltos y dentro de los zip (también
 * anidados) y la CI no sube test-results/ ni playwright-report/ si lo
 * encuentra. Aquí se prueba con zips construidos en el test (deflate, como los
 * de Playwright) y se revisa el job e2e-tests. La clave es aleatoria y nunca
 * se imprime.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as zlib from 'node:zlib';
import { randomBytes } from 'node:crypto';

const WEBOS = path.resolve(__dirname, '../../..');
const SCRIPT = path.join(WEBOS, 'scripts', 'scan-token-artifacts.sh');
const WORKFLOW = path.resolve(WEBOS, '..', '.github', 'workflows', 'test-strategy.yml');
const key = randomBytes(32).toString('hex'); // nunca se imprime
let tmp = '';

type Entry = { name: string; data: Buffer | string; store?: boolean };

/** Zip mínimo (deflate o store) con cabeceras locales y directorio central. */
function makeZip(entries: Entry[]): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const e of entries) {
    const raw = Buffer.isBuffer(e.data) ? e.data : Buffer.from(e.data);
    const comp = e.store ? raw : zlib.deflateRawSync(raw);
    const method = e.store ? 0 : 8;
    const crc = zlib.crc32(raw) >>> 0;
    const name = Buffer.from(e.name);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0, 6); lh.writeUInt16LE(method, 8);
    lh.writeUInt32LE(0, 10); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(raw.length, 22);
    lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0, 8); ch.writeUInt16LE(method, 10);
    ch.writeUInt32LE(0, 12); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(raw.length, 24);
    ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(offset, 42);
    locals.push(lh, name, comp);
    centrals.push(ch, name);
    offset += 30 + name.length + comp.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

const networkWith = (k: string) => JSON.stringify({ type: 'resource-snapshot', snapshot: { request: { headers: [{ name: 'X-API-Key', value: k }] } } });
const clean = () => JSON.stringify({ type: 'resource-snapshot', snapshot: { request: { headers: [{ name: 'Accept', value: '*/*' }] } } });

function mk(rel: string, data: Buffer | string): string {
  const p = path.join(tmp, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, data);
  return p;
}

function scan(dirs: string[], env: Record<string, string | undefined> = { WEBOS_API_KEY: key }, bashArgs: string[] = []) {
  const e: Record<string, string> = { PATH: process.env.PATH ?? '/usr/bin:/bin', LANG: 'C.UTF-8' };
  for (const [k, v] of Object.entries(env)) if (v !== undefined) e[k] = v;
  const r = spawnSync('bash', [...bashArgs, SCRIPT, ...dirs.map((d) => path.join(tmp, d))], { env: e, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

beforeAll(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'w10a-scan-')); });
afterAll(() => { fs.rmSync(tmp, { recursive: true, force: true }); });

describe('scan-token-artifacts.sh', () => {
  it('existe', () => {
    expect(fs.existsSync(SCRIPT)).toBe(true);
  });

  it('artefactos limpios (ficheros y trace.zip sin el token): exit 0', () => {
    mk('c1/test-results/t/trace.zip', makeZip([{ name: '0-trace.network', data: clean() }, { name: 'test.trace', data: 'x' }]));
    mk('c1/test-results/t/test-failed-1.png', randomBytes(64));
    mk('c1/playwright-report/index.html', '<html>X-API-Key</html>');
    const r = scan(['c1/test-results', 'c1/playwright-report']);
    expect(r.code).toBe(0);
    expect(r.out.includes(key)).toBe(false);
  });

  it('token en un fichero suelto: exit 1, nombra el fichero y no muestra el valor', () => {
    mk('c2/test-results/t/error-context.md', `cabecera X-API-Key: ${key}\n`);
    const r = scan(['c2/test-results']);
    expect(r.code).toBe(1);
    expect(r.out).toContain('error-context.md');
    expect(r.out.includes(key)).toBe(false);
  });

  it('token solo dentro de trace.zip (deflate; invisible a grep sobre el .zip): exit 1', () => {
    const z = mk('c3/test-results/t/trace.zip', makeZip([{ name: 'test.trace', data: 'x' }, { name: '0-trace.network', data: networkWith(key) }]));
    expect(fs.readFileSync(z).includes(Buffer.from(key))).toBe(false);
    const r = scan(['c3/test-results']);
    expect(r.code).toBe(1);
    expect(r.out).toContain('trace.zip');
    expect(r.out.includes(key)).toBe(false);
  });

  it('token en un zip dentro de otro zip (informe HTML con la traza): exit 1', () => {
    const inner = makeZip([{ name: '0-trace.trace', data: `{"headers":{"x-api-key":"${key}"}}` }]);
    mk('c4/playwright-report/data/abc.zip', makeZip([{ name: 'trace.zip', data: inner, store: true }]));
    const r = scan(['c4/playwright-report']);
    expect(r.code).toBe(1);
    expect(r.out).toContain('abc.zip');
    expect(r.out.includes(key)).toBe(false);
  });

  it('zip sin extensión .zip (se detecta por la firma PK): exit 1', () => {
    mk('c5/playwright-report/data/7f3e9a', makeZip([{ name: '0-trace.network', data: networkWith(key) }]));
    const r = scan(['c5/playwright-report']);
    expect(r.code).toBe(1);
    expect(r.out).toContain('7f3e9a');
  });

  it('token en mayúsculas: exit 1', () => {
    mk('c6/test-results/t/log.txt', key.toUpperCase());
    expect(scan(['c6/test-results']).code).toBe(1);
  });

  it('zip corrupto: falla en cerrado (exit 3) y lo nombra', () => {
    mk('c7/test-results/t/trace.zip', Buffer.concat([Buffer.from('PK\u0003\u0004'), randomBytes(200)]));
    const r = scan(['c7/test-results']);
    expect(r.code).toBe(3);
    expect(r.out).toContain('trace.zip');
  });

  it('directorios que no existen: no hay nada que subir, exit 0', () => {
    expect(scan(['no-existe/test-results', 'no-existe/playwright-report']).code).toBe(0);
  });

  it('sin WEBOS_API_KEY o con menos de 32 caracteres: exit 2 (no se puede escanear)', () => {
    fs.mkdirSync(path.join(tmp, 'c8/test-results'), { recursive: true });
    expect(scan(['c8/test-results'], {}).code).toBe(2);
    const short = 'abcdef0123456789';
    const r = scan(['c8/test-results'], { WEBOS_API_KEY: short });
    expect(r.code).toBe(2);
    expect(r.out.includes(short)).toBe(false);
  });

  it('con bash -x tampoco muestra el valor', () => {
    const r = scan(['c3/test-results'], { WEBOS_API_KEY: key }, ['-x']);
    expect(r.code).toBe(1);
    expect(r.out.includes(key)).toBe(false);
  });
});

describe('scan-token-artifacts.sh: cobertura de todos los artefactos de Playwright', () => {
  // Cris: informe HTML, adjuntos, vídeos, junit, error-context, HAR y zip, y el
  // stdout/stderr de la ejecución. Uno sembrado por tipo: todos deben salir.
  const sembrados: Array<[string, Buffer | string]> = [
    ['c9/playwright-report/index.html', `<html><script>window.x="${key}"</script></html>`],
    ['c9/playwright-report/data/0123abcd.md', `# Page snapshot\n${key}`],
    ['c9/playwright-report/data/4567ef.zip', makeZip([{ name: '0-trace.trace', data: networkWith(key) }])],
    ['c9/playwright-report/trace/index.html', `<html>${key}</html>`],
    ['c9/test-results/t/attachments/adjunto-1.txt', `adjunto ${key}`],
    ['c9/test-results/t/video.webm', Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.from(key), randomBytes(16)])],
    ['c9/test-results/junit.xml', `<testsuite><system-out>${key}</system-out></testsuite>`],
    ['c9/test-results/t/error-context.md', `X-API-Key: ${key}`],
    ['c9/test-results/t/network.har', JSON.stringify({ log: { entries: [{ request: { headers: [{ name: 'X-API-Key', value: key }] } }] } })],
    ['c9/test-results/t/trace.zip', makeZip([{ name: 'test.trace', data: 'x' }, { name: '0-trace.network', data: networkWith(key) }])],
    ['c9/test-results/t/test-failed-1.png', Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.from(key)])],
    ['c9/e2e-stdout.log', `Running 1 test\n${key}\n`],
    ['c9/e2e-stderr.log', `Error: ${key.toUpperCase()}\n`],
  ];

  it('cada tipo con el token sembrado aparece en la salida (exit 1) y el valor no se muestra', () => {
    for (const [rel, data] of sembrados) mk(rel, data);
    const r = scan(['c9/test-results', 'c9/playwright-report', 'c9/e2e-stdout.log', 'c9/e2e-stderr.log']);
    expect(r.code).toBe(1);
    for (const [rel] of sembrados) expect(r.out).toContain(path.basename(rel));
    expect(r.out).toContain('trace.zip!/0-trace.network');
    expect(r.out).toContain('4567ef.zip!/0-trace.trace');
    expect(r.out.toLowerCase().includes(key)).toBe(false);
  });
});

describe('CI: job e2e-tests de test-strategy.yml', () => {
  const yml = fs.readFileSync(WORKFLOW, 'utf8');
  const job = (yml.match(/\n {2}e2e-tests:\n([\s\S]*?)(?=\n {2}[a-z][\w-]*:\n)/) || [])[1] ?? '';
  const steps = job.split(/\n {6}- /).slice(1);
  const step = (re: RegExp) => steps.find((s) => re.test(s)) ?? '';
  const run = step(/pnpm exec playwright test/);

  it('el paso de Playwright genera un token efímero, lo enmascara y lo exporta antes de lanzar los tests', () => {
    expect(run).toMatch(/\bid: e2e\b/);
    expect(run).toMatch(/set \+x/);
    expect(run).toMatch(/WEBOS_API_KEY="\$\(openssl rand -hex 32\)"/);
    expect(run).toMatch(/::add-mask::\$\{?WEBOS_API_KEY\}?/);
    expect(run).toMatch(/export WEBOS_API_KEY/);
    expect(run.indexOf('export WEBOS_API_KEY')).toBeLessThan(run.indexOf('pnpm exec playwright test'));
    expect(run).toMatch(/MAIS_DISABLE_PTY: '1'/);
    expect(yml).not.toMatch(/MAIS_ALLOW_PTY_FALLBACK/);
  });

  it('escanea test-results y playwright-report aunque fallen los tests, y solo entonces marca token_scan=ok', () => {
    expect(run).toMatch(/pnpm exec playwright test [^\n]*\|\| e2e_rc=\$\?/);
    const scanAt = run.indexOf('scripts/scan-token-artifacts.sh test-results playwright-report blob-report');
    const okAt = run.indexOf('token_scan=ok');
    expect(scanAt).toBeGreaterThan(run.indexOf('pnpm exec playwright test'));
    expect(okAt).toBeGreaterThan(scanAt);
    expect(run).toMatch(/token_scan=ok" >> "\$GITHUB_OUTPUT"/);
    expect(run).toMatch(/exit "\$e2e_rc"/);
  });

  it('guarda el stdout y el stderr de Playwright en ficheros y los escanea con los artefactos antes de mostrarlos', () => {
    expect(run).toMatch(/pnpm exec playwright test >"\$RUNNER_TEMP\/e2e-stdout\.log" 2>"\$RUNNER_TEMP\/e2e-stderr\.log" \|\| e2e_rc=\$\?/);
    const scanLine = (run.match(/bash scripts\/scan-token-artifacts\.sh[^\n]*/) || [''])[0];
    expect(scanLine).toContain('test-results playwright-report blob-report "$RUNNER_TEMP/e2e-stdout.log" "$RUNNER_TEMP/e2e-stderr.log"');
    const scanAt = run.indexOf(scanLine);
    expect(run.indexOf('cat "$RUNNER_TEMP/e2e-stdout.log"')).toBeGreaterThan(scanAt);
    expect(run.indexOf('cat "$RUNNER_TEMP/e2e-stderr.log" >&2')).toBeGreaterThan(scanAt);
  });

  it('los artefactos solo se suben si el escaneo pasó', () => {
    for (const re of [/name: playwright-report\n/, /name: e2e-test-results\n/]) {
      const up = step(re);
      expect(up).toMatch(/uses: actions\/upload-artifact/);
      expect(up).toMatch(/if: always\(\) && steps\.e2e\.outputs\.token_scan == 'ok'/);
    }
  });
});
