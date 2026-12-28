import * as http from 'node:http';
import { expect, test, type Page } from '@playwright/test';
import { openDockApp } from '../e2e/helpers/dock';

/** What went wrong on the page: uncaught errors and failed requests to the server. */
function watchFailures(page: Page, baseURL = ''): string[] {
  const failures: string[] = [];
  page.on('pageerror', (error) => {
    failures.push(`pageerror: ${error.message}`);
  });
  page.on('response', (response) => {
    const url = response.url();
    const isOwn = url.startsWith(baseURL);
    if (isOwn && response.status() >= 400) {
      failures.push(`${response.status()} ${url}`);
    }
  });
  return failures;
}

/** Status of a GET with a chosen Host header, which neither fetch nor the browser lets you set. */
function statusWithHost(baseURL: string | undefined, path: string, host: string): Promise<number> {
  const target = new URL(path, baseURL);
  return new Promise((resolve, reject) => {
    const request = http.get(target, { headers: { Host: host } }, (response) => {
      response.resume();
      resolve(response.statusCode ?? 0);
    });
    request.on('error', reject);
  });
}

test.describe('pnpm start: the build without Vite', () => {
  test('boots the desktop from built files, with WEBOS_ROOT and no failed request', async ({ page, baseURL }) => {
    const failures = watchFailures(page, baseURL);

    await page.goto('/');
    await expect(page.locator('#os-dock-container [data-app-id]').first()).toBeAttached();

    const html = await page.content();
    expect(html).toContain('/assets/');
    expect(html).not.toContain('/@vite/client');
    const maisRoot = await page.evaluate(() => (window as { WEBOS_ROOT?: string }).WEBOS_ROOT);
    expect(maisRoot).toBeTruthy();
    expect(failures).toEqual([]);
  });

  test('opens an app, which loads its own chunk', async ({ page, baseURL }) => {
    const failures = watchFailures(page, baseURL);
    await page.goto('/');

    await openDockApp(page, 'file-explorer', 1000);

    await expect(page.locator('.os-window').first()).toBeVisible();
    expect(failures).toEqual([]);
  });

  test('answers a same-origin API read from the page', async ({ page }) => {
    await page.goto('/');

    const reply = await page.evaluate(async () => {
      const response = await fetch('/api/system/info');
      const body = await response.json() as { ok: boolean };
      return { status: response.status, ok: body.ok };
    });

    expect(reply).toEqual({ status: 200, ok: true });
  });

  test('keeps the Host check and the API guard in front of the build', async ({ baseURL }) => {
    const foreignPage = await statusWithHost(baseURL, '/', 'evil.example');
    const foreignApi = await statusWithHost(baseURL, '/api/system/info', 'evil.example');
    const noCredential = await fetch(`${baseURL}/api/system/info`);
    const nonCanonical = await fetch(`${baseURL}/API/system/info`);

    expect(foreignPage).toBe(403);
    expect(foreignApi).toBe(403);
    expect(noCredential.status).toBe(401);
    expect(nonCanonical.status).toBe(400);
  });
});
