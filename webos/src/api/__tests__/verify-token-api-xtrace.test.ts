// @vitest-environment node
/**
 * W.1.0a — QA-W10a-01 (QA de b885f7a): verify-token-api.sh no puede mostrar
 * WEBOS_API_KEY con xtrace (`bash -x`, `set -x` heredado por SHELLOPTS), ni con
 * una clave corta, ni en `ps`. Se ejecuta una copia del script cuyo único
 * cambio es el origen (http://localhost:5173 → eco propio en 127.0.0.1:0); el
 * resto es idéntico y se comprueba. No se arranca vite dev. La clave de prueba
 * es aleatoria y nunca se imprime.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as os from 'node:os';
import * as path from 'node:path';
import { randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';

const SCRIPT = path.resolve(__dirname, '../verify-token-api.sh');
const ORIGIN = 'http://localhost:5173';
let echo: http.Server;
let port = 0;
let dir = '';
let copy = '';
const seenKeys: string[] = [];

function runScript(args: string[], env: Record<string, string>): Promise<{ code: number; out: string }> {
  return new Promise((resolve) => {
    const child = spawn('bash', [...args, copy], {
      env: { PATH: process.env.PATH ?? '/usr/bin:/bin', LANG: 'C.UTF-8', ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', (code) => resolve({ code: code ?? -1, out }));
  });
}

beforeAll(async () => {
  echo = http.createServer((req, res) => {
    seenKeys.push(String(req.headers['x-api-key'] ?? ''));
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"ok":true}');
  });
  await new Promise<void>((r) => echo.listen(0, '127.0.0.1', r));
  port = (echo.address() as AddressInfo).port;
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w10a-verify-'));
  copy = path.join(dir, 'verify-token-api.sh');
  const src = fs.readFileSync(SCRIPT, 'utf8');
  fs.writeFileSync(copy, src.split(ORIGIN).join(`http://127.0.0.1:${port}`), { mode: 0o700 });
});

afterAll(async () => {
  echo?.closeAllConnections?.();
  await new Promise((r) => echo?.close(r));
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('QA-W10a-01: verify-token-api.sh no filtra WEBOS_API_KEY', () => {
  it('la copia solo cambia el origen', () => {
    const src = fs.readFileSync(SCRIPT, 'utf8');
    const cp = fs.readFileSync(copy, 'utf8');
    expect(src).toContain(ORIGIN);
    expect(cp.split(`http://127.0.0.1:${port}`).join(ORIGIN)).toBe(src);
  });

  it('bash -x con clave válida: la manda en X-API-Key y no aparece en la salida', async () => {
    const key = randomBytes(32).toString('hex');
    seenKeys.length = 0;
    const r = await runScript(['-x'], { WEBOS_API_KEY: key });
    expect(seenKeys.filter((k) => k === key).length).toBeGreaterThanOrEqual(9);
    expect(r.out.includes(key)).toBe(false);
    expect(r.out).toContain('Test Summary');
  }, 60_000);

  it('SHELLOPTS=xtrace (set -x heredado): no aparece en la salida', async () => {
    const key = randomBytes(32).toString('hex');
    seenKeys.length = 0;
    const r = await runScript([], { WEBOS_API_KEY: key, SHELLOPTS: 'xtrace' });
    expect(seenKeys.some((k) => k === key)).toBe(true);
    expect(r.out.includes(key)).toBe(false);
  }, 60_000);

  it('bash -x con clave corta: exit 2 y no aparece en la salida', async () => {
    const key = randomBytes(11).toString('hex'); // 22 caracteres
    seenKeys.length = 0;
    const r = await runScript(['-x'], { WEBOS_API_KEY: key });
    expect(r.code).toBe(2);
    expect(r.out).toContain('menos de 32 caracteres');
    expect(r.out.includes(key)).toBe(false);
    expect(seenKeys).toEqual([]);
  });

  it('bash -x sin clave: exit 2 y no llama al servidor', async () => {
    seenKeys.length = 0;
    const r = await runScript(['-x'], {});
    expect(r.code).toBe(2);
    expect(r.out).toContain('falta la variable WEBOS_API_KEY');
    expect(seenKeys).toEqual([]);
  });

  it('el valor no va en la línea de órdenes de curl (ps)', () => {
    const src = fs.readFileSync(SCRIPT, 'utf8');
    for (const line of src.split('\n').filter((l) => /\bcurl\b/.test(l))) {
      expect(line).not.toMatch(/WEBOS_API_KEY/);
    }
  });
});
