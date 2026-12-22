// @vitest-environment node
/**
 * W.1.0a — M2-b (revisión de Seguridad de b885f7a; QA coincide): el token
 * local de Playwright (X-API-Key) no va en `use.extraHTTPHeaders`, porque esa
 * opción lo manda en TODAS las peticiones del navegador (también a
 * fonts.googleapis.com / fonts.gstatic.com) y queda en las trazas. Solo lo
 * lleva el cliente de la fixture `request` (e2e/helpers/api-request.ts), que
 * no es un APIRequestContext de Playwright para que no se trace (ver
 * w1-0a-traza-api-sin-token.test.ts).
 *
 * No se lanza Playwright ni ningún navegador ni `vite dev`: se importa la
 * configuración, se ejecuta la fixture contra un eco propio en 127.0.0.1:0 y
 * se revisan los specs y el documento. El token es aleatorio y nunca se imprime.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as path from 'node:path';
import { randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';

const WEBOS = path.resolve(__dirname, '../../..');
const E2E = path.join(WEBOS, 'e2e');
const HELPER = path.join(E2E, 'helpers', 'api-request.ts');
const DOC = path.join(WEBOS, 'docs', 'seguridad-api-local.md');

const savedKey = process.env.WEBOS_API_KEY;
const fakeKey = randomBytes(32).toString('hex'); // nunca se imprime

/** Lo que estos tests leen de playwright.config.ts (webServer es un único objeto). */
type ConfigLeida = {
  use?: { extraHTTPHeaders?: Record<string, string> };
  projects?: Array<{ use?: unknown }>;
  webServer: { env: Record<string, string> };
};

async function loadConfig(): Promise<ConfigLeida> {
  vi.resetModules();
  const modulo = await import('../../../playwright.config.ts');
  return modulo.default as unknown as ConfigLeida;
}

afterAll(() => {
  if (savedKey === undefined) delete process.env.WEBOS_API_KEY; else process.env.WEBOS_API_KEY = savedKey;
});

describe('M2-b: playwright.config.ts', () => {
  it('use (navegador) no lleva X-API-Key ni el valor del token', async () => {
    process.env.WEBOS_API_KEY = fakeKey;
    const cfg = await loadConfig();
    const headers = cfg.use?.extraHTTPHeaders ?? {};
    expect(Object.keys(headers).map((k) => k.toLowerCase())).not.toContain('x-api-key');
    expect(JSON.stringify(cfg.use ?? {})).not.toContain(fakeKey);
    for (const p of cfg.projects ?? []) {
      expect(JSON.stringify(p.use ?? {})).not.toContain(fakeKey);
    }
  });

  it('webServer.env solo tiene MAIS_DISABLE_PTY; el token queda en process.env (reutiliza uno válido)', async () => {
    process.env.WEBOS_API_KEY = fakeKey;
    const cfg = await loadConfig();
    expect(Object.keys(cfg.webServer.env)).toEqual(['MAIS_DISABLE_PTY']);
    expect(cfg.webServer.env.MAIS_DISABLE_PTY).toBe('1');
    expect(process.env.WEBOS_API_KEY).toBe(fakeKey);
    expect(JSON.stringify(cfg).includes(fakeKey)).toBe(false);
  });

  it('sin clave previa genera una de 64 hex en process.env, no en webServer.env', async () => {
    delete process.env.WEBOS_API_KEY;
    const cfg = await loadConfig();
    expect(process.env.WEBOS_API_KEY).toMatch(/^[0-9a-f]{64}$/);
    expect(Object.keys(cfg.webServer.env)).toEqual(['MAIS_DISABLE_PTY']);
    expect(JSON.stringify(cfg).includes(process.env.WEBOS_API_KEY!)).toBe(false);
  });
});

describe('M2-b: fixture request con X-API-Key', () => {
  let echo: http.Server;
  let port = 0;
  const seen: Array<{ url: string; key: string | undefined }> = [];

  beforeAll(async () => {
    echo = http.createServer((req, res) => {
      seen.push({ url: req.url ?? '', key: req.headers['x-api-key'] as string | undefined });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{"ok":true}');
    });
    await new Promise<void>((r) => echo.listen(0, '127.0.0.1', r));
    port = (echo.address() as AddressInfo).port;
  });

  afterAll(async () => {
    echo?.closeAllConnections?.();
    await new Promise((r) => echo?.close(r));
  });

  it('el helper existe y exporta test, expect y apiRequestFixture', async () => {
    expect(fs.existsSync(HELPER)).toBe(true);
    const mod = await import('../../../e2e/helpers/api-request.ts');
    expect(typeof mod.test).toBe('function');
    expect(typeof mod.expect).toBe('function');
    expect(typeof mod.apiRequestFixture).toBe('function');
  });

  it('la fixture crea un cliente que manda X-API-Key = WEBOS_API_KEY', async () => {
    process.env.WEBOS_API_KEY = fakeKey;
    const { apiRequestFixture } = await import('../../../e2e/helpers/api-request.ts');
    seen.length = 0;
    let status = 0;
    await apiRequestFixture({ baseURL: `http://127.0.0.1:${port}` }, async (ctx) => {
      const r = await ctx.get('/api/system/health');
      status = r.status();
    });
    expect(status).toBe(200);
    expect(seen).toHaveLength(1);
    expect(seen[0].url).toBe('/api/system/health');
    expect(seen[0].key === fakeKey).toBe(true);
  });

  it('la fixture falla en cerrado si WEBOS_API_KEY falta o es corta (sin imprimir el valor ni hacer peticiones)', async () => {
    const { apiRequestFixture } = await import('../../../e2e/helpers/api-request.ts');
    const use = vi.fn(async () => {});
    delete process.env.WEBOS_API_KEY;
    await expect(apiRequestFixture({ baseURL: 'http://127.0.0.1:1' }, use)).rejects.toThrow(/WEBOS_API_KEY/);
    const short = 'abc123';
    process.env.WEBOS_API_KEY = short;
    const err = await apiRequestFixture({ baseURL: 'http://127.0.0.1:1' }, use).catch((e: Error) => e);
    expect(String((err as Error).message)).toMatch(/WEBOS_API_KEY/);
    expect(String((err as Error).message)).not.toContain(short);
    expect(use).not.toHaveBeenCalled();
  });
});

describe('M2-b: specs e2e', () => {
  const specs = fs.readdirSync(E2E).filter((f) => f.endsWith('.spec.ts'));
  const usesRequestFixture = (src: string) => /\(\s*\{[^}]*\brequest\b[^}]*\}\s*\)\s*=>/.test(src);

  it('ningún spec usa page.request ni context.request (irían sin token, o con él si vuelve a use)', () => {
    const offenders = specs.filter((f) => /\b(page|context)(\(\))?\.request\b/.test(fs.readFileSync(path.join(E2E, f), 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('todo spec que usa la fixture request importa test de ./helpers/api-request', () => {
    const users = specs.filter((f) => usesRequestFixture(fs.readFileSync(path.join(E2E, f), 'utf8')));
    expect(users.length).toBeGreaterThanOrEqual(5);
    const wrong = users.filter((f) => !/import\s*\{[^}]*\btest\b[^}]*\}\s*from\s*'\.\/helpers\/api-request'/.test(fs.readFileSync(path.join(E2E, f), 'utf8')));
    expect(wrong).toEqual([]);
  });
});

describe('M2-b: docs/seguridad-api-local.md (l.42 y l.59 de b885f7a)', () => {
  const doc = fs.readFileSync(DOC, 'utf8');
  it('no afirma que el token de Playwright no se escribe en ningún fichero ni log', () => {
    expect(doc).not.toContain('No se escribe en ningún fichero ni log');
    expect(doc).not.toMatch(/lo manda en `use\.extraHTTPHeaders`/);
    expect(doc).toMatch(/trace\.zip/);
  });
  it('dice qué procesos hijo SÍ heredan WEBOS_API_KEY (R1), no solo que la PTY no la hereda', () => {
    expect(doc).toMatch(/shell-exec/);
    expect(doc).toMatch(/shell-stream/);
    expect(doc).toMatch(/system-info/);
  });
});
