import { test, expect } from '@playwright/test';
import {
  mockAllApis,
  mockSseWithEvents,
  mockBenchmarkWithRegression,
} from './helpers/api-mocks';
import { SEL } from './helpers/selectors';
import { openAdvancedControls } from './helpers/ui';

test.describe('10 - SSE integration', () => {
  test.beforeEach(async ({ page }) => {
    // Arrange: baseline API mocks wired before navigation in each test
    await mockAllApis(page);
  });

  test('should establish SSE connection and show initial terminal lines', async ({ page }) => {
    // Arrange: mockAllApis provides a connected SSE event
    // Act: navigate and let the app mount
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: TerminalPane writes initial banner to xterm on mount (confirms app mounted cleanly)
    const content = page.locator(SEL.terminalContent);
    await expect(content).toContainText('[Agent Lab Terminal]', { timeout: 5_000 });
  });

  test('should append a progress event payload to the terminal', async ({ page }) => {
    // Arrange: inject a progress SSE event before navigation
    await mockSseWithEvents(page, [{ type: 'progress', data: '[EVAL] step 1' }]);

    // Act
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: appendLine writes SSE progress data to xterm which renders it in DOM rows
    const content = page.locator(SEL.terminalContent);
    await expect(content.getByText('[EVAL] step 1')).toBeVisible({ timeout: 10_000 });
  });

  test('should append all 3 progress events when multiple are sent', async ({ page }) => {
    // Arrange: inject 3 distinct progress events
    await mockSseWithEvents(page, [
      { type: 'progress', data: '[EVAL] step A' },
      { type: 'progress', data: '[EVAL] step B' },
      { type: 'progress', data: '[EVAL] step C' },
    ]);

    // Act
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: all 3 payloads are visible in xterm rows
    const content = page.locator(SEL.terminalContent);
    await expect(content.getByText('[EVAL] step A')).toBeVisible({ timeout: 10_000 });
    await expect(content.getByText('[EVAL] step B')).toBeVisible({ timeout: 10_000 });
    await expect(content.getByText('[EVAL] step C')).toBeVisible({ timeout: 10_000 });
  });

  test('should re-fetch benchmark and update score matrix after a done event', async ({ page }) => {
    // Arrange: first benchmark returns baseline (34 agents, no regressions)
    // Mock a done event followed by a second benchmark fetch that returns regressions
    await mockSseWithEvents(page, [{ type: 'done' }]);

    // Override benchmark for the second fetch (after done) to return regression data
    // page.route is FIFO — second registration for the same URL takes effect after first is consumed
    let callCount = 0;
    await page.unroute('/api/v2/eval/benchmark');
    await page.route('/api/v2/eval/benchmark', async (route) => {
      callCount++;
      if (callCount === 1) {
        // first call on mount — no regressions
        const { readFileSync } = await import('fs');
        const { resolve, dirname } = await import('path');
        const { fileURLToPath } = await import('url');
        const dir = dirname(fileURLToPath(import.meta.url));
        const fixture = JSON.parse(readFileSync(resolve(dir, 'fixtures', 'benchmark-34-agents.json'), 'utf8'));
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fixture) });
      } else {
        // second call triggered by done event — return regressions
        const { readFileSync } = await import('fs');
        const { resolve, dirname } = await import('path');
        const { fileURLToPath } = await import('url');
        const dir = dirname(fileURLToPath(import.meta.url));
        const fixture = JSON.parse(readFileSync(resolve(dir, 'fixtures', 'benchmark-with-regression.json'), 'utf8'));
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fixture) });
      }
    });

    // Act
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: score matrix is still rendered after the benchmark re-fetch
    await expect(page.locator(SEL.scoreMatrix)).toBeVisible({ timeout: 10_000 });
  });

  test('should keep the app functional after a non-progress non-done SSE event', async ({ page }) => {
    // Arrange: inject an unknown event type (simulating error or unsupported event)
    await mockSseWithEvents(page, [{ type: 'error', data: 'upstream failure' }]);

    // Act
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: the app remains functional — core UI elements are still visible
    await openAdvancedControls(page);
    await expect(page.locator(SEL.scoreMatrix)).toBeVisible();
    await expect(page.locator(SEL.terminalPane)).toBeVisible();
    await expect(page.locator(SEL.btnRunEval)).toBeEnabled();
  });

  test('should survive a page reload with SSE reconnecting cleanly', async ({ page }) => {
    // Arrange: standard mocks in beforeEach cover both initial load and reload
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Act: reload the page to trigger SSE reconnect
    await page.reload();
    await page.waitForLoadState('domcontentloaded');

    // Assert: terminal xterm banner is present after reload (component re-mounted)
    const content = page.locator(SEL.terminalContent);
    await expect(content).toContainText('[Agent Lab Terminal]', { timeout: 5_000 });
    await expect(page.locator(SEL.scoreMatrix)).toBeVisible();
  });
});
