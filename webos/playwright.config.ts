import { randomBytes } from 'node:crypto';
import { defineConfig } from '@playwright/test';

/**
 * W.1.0a (AM-54): sin Origin, la API exige el token local en `X-API-Key`.
 * La fixture `request` no manda Origin, así que se genera un token aleatorio
 * en cada ejecución (o se reutiliza un WEBOS_API_KEY válido del entorno).
 *
 * M2-b: el token NO va en `use.extraHTTPHeaders` (lo mandaría el navegador en
 * todas sus peticiones, también a terceros como Google Fonts). Solo lo lleva
 * el cliente de la fixture `request` de e2e/helpers/api-request.ts (`fetch` de
 * Node, no un APIRequestContext de Playwright, para que no se trace).
 *
 * Se guarda en process.env para que los workers de Playwright (que vuelven a
 * cargar esta configuración y heredan el entorno del proceso principal) usen
 * el mismo valor. El webServer también lo hereda: Playwright 1.65.1 lo lanza
 * con `{...process.env, ...webServer.env}`. WEBOS_API_KEY no va en
 * `webServer.env`, porque los reporters json y blob serializan esa opción.
 * Si ya hay un WEBOS_API_KEY válido (por ejemplo, para reutilizar un
 * `vite dev` local), se usa ese. Ver docs/seguridad-api-local.md.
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
    // WEBOS_API_KEY NO va aquí: los reporters json y blob serializan webServer.env.
    // El webServer la hereda de process.env, que esta config rellena arriba.
    env: { MAIS_DISABLE_PTY: '1' },
  },
});
