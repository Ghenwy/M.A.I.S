import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: 'http://localhost:4175',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    viewport: { width: 1400, height: 900 },
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: {
    command: 'node server.js',
    url: 'http://localhost:4175',
    reuseExistingServer: true,
    timeout: 10_000,
  },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'e2e-report' }]],
});
