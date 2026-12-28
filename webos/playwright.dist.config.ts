import { defineConfig } from '@playwright/test';

/**
 * Smoke test of `pnpm start`: the build in dist/ served by the WebOS server
 * without Vite. The full suite (playwright.config.ts) runs against `pnpm dev`.
 *
 * Run: `pnpm run test:e2e:dist` (it builds first). It listens on its own port,
 * so a `pnpm dev` on 5173 does not get in the way.
 *
 * The specs only use the browser, which is same-origin, so they need no
 * WEBOS_API_KEY. Traces, screenshots and reports stay off: nothing is uploaded.
 */
const DIST_PORT = '5183';
const DIST_URL = `http://127.0.0.1:${DIST_PORT}`;

export default defineConfig({
  testDir: './e2e-dist',
  outputDir: './test-results-dist',
  timeout: 30_000,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: DIST_URL,
    headless: true,
    screenshot: 'off',
    trace: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
  webServer: {
    command: 'node server/main.ts --dist',
    url: DIST_URL,
    reuseExistingServer: false,
    env: { MAIS_DISABLE_PTY: '1', WEBOS_PORT: DIST_PORT },
  },
});
