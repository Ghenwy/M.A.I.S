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

/**
 * La bateria completa hace cientos de cargas de pagina contra un solo `vite dev`
 * desde una IP y agota el limite interactivo de la API (500 peticiones/min):
 * las escrituras de sesion reciben 429 y los tests de MaiStack fallan al azar
 * ("Could not start session", fork sin sesion). El webServer hereda este valor
 * de process.env, igual que WEBOS_API_KEY, para que webServer.env siga siendo
 * solo MAIS_DISABLE_PTY. Un valor ya definido en el entorno se respeta.
 */
process.env.WEBOS_API_RATE_LIMIT_PER_MINUTE ??= '10000';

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
    // The WebOS server listens on 127.0.0.1:5173 by default and exits if the port is taken.
    command: 'node server/main.ts',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: !process.env.CI,
    // WEBOS_API_KEY NO va aquí: los reporters json y blob serializan webServer.env.
    // El webServer la hereda de process.env, que esta config rellena arriba.
    env: { MAIS_DISABLE_PTY: '1' },
  },
});
