import { randomBytes } from 'node:crypto';
import { defineConfig } from '@playwright/test';

/**
 * W.1.0a (AM-54): sin Origin, la API exige el token local en `X-API-Key`.
 * La fixture `request` no manda Origin, así que se genera un token aleatorio
 * en cada ejecución y se pasa al webServer como WEBOS_API_KEY.
 *
 * M2-b: el token NO va en `use.extraHTTPHeaders` (lo mandaría el navegador en
 * todas sus peticiones, también a terceros como Google Fonts). Solo lo lleva
 * el APIRequestContext de la fixture `request` de e2e/helpers/api-request.ts.
 *
 * Se guarda en process.env para que los workers de Playwright (que vuelven a
 * cargar esta configuración y heredan el entorno del proceso principal) usen
 * el mismo valor que el webServer. Si ya hay un WEBOS_API_KEY válido (por
 * ejemplo, para reutilizar un `vite dev` local), se usa ese. No se escribe en
 * un fichero ni en un log, pero la traza de un test fallido guarda las
 * cabeceras de la fixture `request`. Ver docs/seguridad-api-local.md.
 */
const existingKey = process.env.WEBOS_API_KEY;
const webosApiKey = existingKey && existingKey.length >= 32
  ? existingKey
  : randomBytes(32).toString('hex');
process.env.WEBOS_API_KEY = webosApiKey;

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:5173',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
  webServer: {
    command: 'pnpm exec vite dev --host 127.0.0.1 --strictPort --port 5173',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: !process.env.CI,
    env: {
      MAIS_DISABLE_PTY: '1',
      WEBOS_API_KEY: webosApiKey,
    },
  },
});
