import { test as base, expect, type APIRequestContext, type PlaywrightWorkerArgs } from '@playwright/test';

/**
 * W.1.0a — M2-b (revisión de Seguridad de b885f7a): el token local
 * (X-API-Key = WEBOS_API_KEY) solo lo lleva el APIRequestContext de la fixture
 * `request`. No va en `use.extraHTTPHeaders` de playwright.config.ts, porque
 * esa opción lo manda en TODAS las peticiones del navegador (también a
 * fonts.googleapis.com y fonts.gstatic.com). Las páginas no lo necesitan:
 * mandan Origin exacto o `Sec-Fetch-Site: same-origin`.
 *
 * El valor lo fija playwright.config.ts en process.env (los workers lo
 * heredan) y es el mismo que recibe el webServer. Nunca se imprime: si falta o
 * es corto, la fixture falla sin mostrarlo.
 *
 * Ojo: con `trace: 'retain-on-failure'`, la traza de un test que falla guarda
 * las cabeceras de este contexto. La CI escanea test-results/ y
 * playwright-report/ (incluido trace.zip) antes de subirlos, con
 * scripts/scan-token-artifacts.sh (ver docs/seguridad-api-local.md).
 *
 * Los specs que usan `request` importan `test` y `expect` de aquí, no de
 * '@playwright/test'. No usar `page.request` ni `context.request`.
 */
const MIN_KEY_LENGTH = 32;

type FixtureArgs = { playwright: Pick<PlaywrightWorkerArgs['playwright'], 'request'>; baseURL: string | undefined };

export async function apiRequestFixture(
  { playwright, baseURL }: FixtureArgs,
  use: (ctx: APIRequestContext) => Promise<void>,
): Promise<void> {
  const key = process.env.WEBOS_API_KEY;
  if (!key || key.length < MIN_KEY_LENGTH) {
    throw new Error(
      `WEBOS_API_KEY falta o tiene menos de ${MIN_KEY_LENGTH} caracteres; la genera playwright.config.ts (ver docs/seguridad-api-local.md).`,
    );
  }
  const ctx = await playwright.request.newContext({
    baseURL,
    extraHTTPHeaders: { 'X-API-Key': key },
  });
  try {
    await use(ctx);
  } finally {
    await ctx.dispose();
  }
}

export const test = base.extend<{ request: APIRequestContext }>({
  request: async ({ playwright, baseURL }, use) => {
    await apiRequestFixture({ playwright, baseURL }, use);
  },
});

export { expect };
