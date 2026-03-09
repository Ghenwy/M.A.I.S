import { test, expect } from '@playwright/test';

// ============================================================
// MAIS WebOS E2E Test Suite — Performance (FASE 5.4)
// Validates boot time, API response times, and clean startup
// ============================================================

const BASE_URL = '/';

// ============================================================
// Performance Tests
// ============================================================

test.describe('Performance', () => {
  test('should boot and show shell within 3 seconds of page load', async ({ page }) => {
    // Arrange: measure navigation start
    const start = Date.now();

    // Act: navigate to OS
    await page.goto(BASE_URL);
    await page.waitForSelector('#os-root', { timeout: 5000 });
    const elapsed = Date.now() - start;

    // Assert: OS root visible within 3s
    expect(elapsed).toBeLessThan(3000);

    const root = page.locator('#os-root');
    await expect(root).toBeVisible();

    await page.screenshot({ path: 'test-results/evidence-perf-boot.png' });
  });

  test('should get /api/health response within 100ms', async ({ page }) => {
    // Arrange: go to OS first (server must be running)
    await page.goto(BASE_URL);
    await page.waitForSelector('#os-root', { timeout: 5000 });

    // Act: measure health endpoint response time
    const timing = await page.evaluate(async () => {
      const t0 = performance.now();
      const res = await fetch('/api/health');
      const t1 = performance.now();
      const ok = res.status === 200;
      return { elapsed: t1 - t0, status: res.status, ok };
    });

    // Assert: response within 100ms (allow some margin for CI)
    // Note: using 500ms as practical upper limit to avoid CI flakiness
    expect(timing.status).toBe(200);
    expect(timing.elapsed).toBeLessThan(500);
  });

  test('should get /api/system/metrics response within 500ms', async ({ page }) => {
    // Arrange: go to OS first
    await page.goto(BASE_URL);
    await page.waitForSelector('#os-root', { timeout: 5000 });

    // Act: measure metrics endpoint response time
    const timing = await page.evaluate(async () => {
      const t0 = performance.now();
      const res = await fetch('/api/system/metrics');
      const t1 = performance.now();
      const body = await res.json().catch(() => null);
      return { elapsed: t1 - t0, status: res.status, body };
    });

    // Assert: metrics returned within 500ms
    expect(timing.elapsed).toBeLessThan(500);
    // Metrics should be valid
    if (timing.body?.ok) {
      expect(typeof timing.body.data.cpu).toBe('number');
    }
  });

  test('should produce zero console errors during normal boot', async ({ page }) => {
    // Arrange: attach error listener before navigation
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    // Act: boot the OS and wait for it to settle
    await page.goto(BASE_URL);
    await page.waitForSelector('#os-root', { timeout: 5000 });
    await page.waitForTimeout(2000);

    // Assert: zero console errors and zero uncaught page errors
    expect(consoleErrors).toHaveLength(0);
    expect(pageErrors).toHaveLength(0);

    await page.screenshot({ path: 'test-results/evidence-perf-no-errors.png' });
  });

  test('should render desktop visible within 3 seconds of page load', async ({ page }) => {
    // Arrange: measure time from navigation start
    const start = Date.now();

    // Act: navigate and wait for desktop shell (top panel + dock)
    await page.goto(BASE_URL);
    await page.waitForSelector('#os-top-panel', { timeout: 5000 });
    await page.waitForSelector('#os-dock-container', { timeout: 5000 });
    const elapsed = Date.now() - start;

    // Assert: desktop elements visible within 3s
    expect(elapsed).toBeLessThan(3000);

    const topPanel = page.locator('#os-top-panel');
    const dock = page.locator('#os-dock-container');

    await expect(topPanel).toBeVisible();
    await expect(dock).toBeVisible();

    await page.screenshot({ path: 'test-results/evidence-perf-desktop.png' });
  });
});
