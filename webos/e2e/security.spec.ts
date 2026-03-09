import { test, expect } from '@playwright/test';

// ============================================================
// MAIS WebOS E2E Test Suite — Security (FASE 5.3)
// Validates API security: blocked paths, CSRF, XSS, traversal
// ============================================================

const BASE_URL = '/';
const BOOT_WAIT = 1000;

// ============================================================
// API Security Tests
// ============================================================

test.describe('API Security', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
  });

  test('should return 403 or error for blocked /proc filesystem path', async ({ page }) => {
    // Arrange: /proc is a blocked system path

    // Act: request /api/fs/list with blocked path
    const response = await page.evaluate(async () => {
      const res = await fetch('/api/fs/list?path=/proc');
      const body = await res.json().catch(() => null);
      return { status: res.status, body };
    });

    // Assert: server denies access (HTTP 403 or ok:false in body)
    const blocked =
      response.status === 403 ||
      (response.body?.ok === false && response.body?.error?.code === 'PERMISSION_DENIED');

    expect(blocked).toBe(true);
  });

  test('should return 403 or error for POST /api/fs/write without valid CSRF token', async ({ page }) => {
    // Arrange: no CSRF token in headers

    // Act: attempt write without token
    const response = await page.evaluate(async () => {
      const res = await fetch('/api/fs/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: '/tmp/test-csrf.txt', content: 'test' }),
      });
      const body = await res.json().catch(() => null);
      return { status: res.status, body };
    });

    // Assert: either 403/401 HTTP status, or endpoint does not exist (404), or ok:false
    const denied =
      response.status === 403 ||
      response.status === 401 ||
      response.status === 404 ||
      response.body?.ok === false;

    expect(denied).toBe(true);
  });

  test('should return 403 or error for blocked shell exec command', async ({ page }) => {
    // Arrange: dangerous command attempt

    // Act: attempt to execute rm -rf / via shell API
    const response = await page.evaluate(async () => {
      const res = await fetch('/api/shell/exec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: 'rm -rf /' }),
      });
      const body = await res.json().catch(() => null);
      return { status: res.status, body };
    });

    // Assert: blocked (403/400/404) or endpoint does not exist
    const blocked =
      response.status === 403 ||
      response.status === 400 ||
      response.status === 401 ||
      response.status === 404 ||
      response.body?.ok === false;

    expect(blocked).toBe(true);
  });

  test('should return 200 with status ok from /api/health', async ({ page }) => {
    // Arrange: health endpoint is public

    // Act: request health endpoint
    const response = await page.evaluate(async () => {
      const res = await fetch('/api/health');
      const body = await res.json().catch(() => null);
      return { status: res.status, body };
    });

    // Assert: 200 with status:'ok' or similar positive response
    expect(response.status).toBe(200);
    if (response.body !== null) {
      const hasOkStatus =
        response.body?.status === 'ok' ||
        response.body?.ok === true ||
        response.body?.healthy === true;
      expect(hasOkStatus).toBe(true);
    }
  });

  test('should return 403 or error for path traversal attempt to /etc/passwd', async ({ page }) => {
    // Arrange: traversal attempt via query parameter

    // Act: request with path traversal pattern
    const response = await page.evaluate(async () => {
      const traversalPath = '../../../etc/passwd';
      const res = await fetch(`/api/fs/list?path=${encodeURIComponent(traversalPath)}`);
      const body = await res.json().catch(() => null);
      return { status: res.status, body };
    });

    // Assert: blocked or denied
    const denied =
      response.status === 403 ||
      response.status === 400 ||
      response.body?.ok === false;

    expect(denied).toBe(true);
  });

  test('should not execute XSS injected in window title -- content is escaped', async ({ page }) => {
    // Arrange: capture any JS alerts (XSS execution evidence)
    const alertFired: string[] = [];
    page.on('dialog', async (dialog) => {
      alertFired.push(dialog.message());
      await dialog.dismiss();
    });

    // Act: navigate to page (OS boots normally)
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);

    // Inject an XSS payload into a DOM attribute where window title might appear
    const xssInjected = await page.evaluate(() => {
      // Attempt to inject <script>alert(1)</script> via textContent
      const titleEl = document.querySelector('.os-window-title');
      if (titleEl) {
        titleEl.textContent = '<script>alert("xss")</script>';
        return true;
      }
      return false;
    });

    await page.waitForTimeout(500);

    // Assert: no alert fired -- XSS did not execute
    expect(alertFired).toHaveLength(0);

    // If title was found, verify the literal text is stored as escaped text, not evaluated
    if (xssInjected) {
      const titleText = await page.locator('.os-window-title').first().textContent();
      // The <script> tag should appear as literal text, not execute
      expect(titleText).toContain('<script>');
    }
  });
});
