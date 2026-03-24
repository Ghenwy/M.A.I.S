import { test, expect } from '@playwright/test';
import {
  mockAllApis,
  mockEvalRun,
  mockRsiRun,
  mockEvalRunFailure,
} from './helpers/api-mocks';
import { SEL } from './helpers/selectors';
import { openAdvancedControls } from './helpers/ui';

test.describe('11 - Running state (try/finally safety)', () => {
  test.beforeEach(async ({ page }) => {
    // Arrange: wire all APIs before navigation
    await mockAllApis(page);
  });

  test('should re-enable buttons after RUN EVAL POST completes successfully', async ({ page }) => {
    // Arrange: mock eval/run to return 200 immediately
    await mockEvalRun(page);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await openAdvancedControls(page);

    // Act: click RUN EVAL and wait for the POST to finish
    await page.locator(SEL.btnRunEval).click();

    // Assert: all 3 buttons re-enable after the try/finally block resolves
    await expect(page.locator(SEL.btnRunEval)).toBeEnabled({ timeout: 5_000 });
    await expect(page.locator(SEL.btnRsiCycle)).toBeEnabled({ timeout: 5_000 });
    await expect(page.locator(SEL.btnDiagnose)).toBeEnabled({ timeout: 5_000 });
  });

  test('should re-enable buttons after RSI CYCLE POST completes successfully', async ({ page }) => {
    // Arrange: mock rsi/run to return 200 immediately
    await mockRsiRun(page);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await openAdvancedControls(page);

    // Act: click RSI CYCLE
    await page.locator(SEL.btnRsiCycle).click();

    // Assert: buttons are re-enabled after the handler's finally block executes
    await expect(page.locator(SEL.btnRsiCycle)).toBeEnabled({ timeout: 5_000 });
    await expect(page.locator(SEL.btnRunEval)).toBeEnabled({ timeout: 5_000 });
    await expect(page.locator(SEL.btnDiagnose)).toBeEnabled({ timeout: 5_000 });
  });

  test('should re-enable buttons even when the POST returns a 500 error', async ({ page }) => {
    // Arrange: mock eval/run to return 500 — this exercises the finally branch
    await mockEvalRunFailure(page);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await openAdvancedControls(page);

    // Act: click RUN EVAL which will receive an error response
    await page.locator(SEL.btnRunEval).click();

    // Assert: running=false is set in the finally block regardless of error
    await expect(page.locator(SEL.btnRunEval)).toBeEnabled({ timeout: 5_000 });
    await expect(page.locator(SEL.btnRsiCycle)).toBeEnabled({ timeout: 5_000 });
    await expect(page.locator(SEL.btnDiagnose)).toBeEnabled({ timeout: 5_000 });
  });

  test('should disable all buttons while a POST request is in flight', async ({ page }) => {
    // Arrange: stall the route so we can inspect mid-flight disabled state
    let resolveRoute!: () => void;
    await page.route('/api/v2/eval/run', (route) => {
      new Promise<void>((res) => { resolveRoute = res; }).then(() =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, data: { message: 'eval complete' } }),
        })
      );
    });

    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await openAdvancedControls(page);

    // Act: click RUN EVAL — route is stalled, running=true is set synchronously
    await page.locator(SEL.btnRunEval).click();

    // Assert mid-flight: all 3 buttons are disabled while the fetch is pending
    await expect(page.locator(SEL.btnRunEval)).toBeDisabled();
    await expect(page.locator(SEL.btnRsiCycle)).toBeDisabled();
    await expect(page.locator(SEL.btnDiagnose)).toBeDisabled();

    // Cleanup: release the stalled route and wait for re-enable
    resolveRoute();
    await expect(page.locator(SEL.btnRunEval)).toBeEnabled({ timeout: 5_000 });
  });

  test('should send the request as HTTP POST to /api/v2/eval/run', async ({ page }) => {
    // Arrange: capture the actual request method
    let capturedMethod = '';
    await page.route('/api/v2/eval/run', (route) => {
      capturedMethod = route.request().method();
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, data: { message: 'eval complete' } }),
      });
    });

    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await openAdvancedControls(page);

    // Act: trigger the RUN EVAL action
    await page.locator(SEL.btnRunEval).click();

    // Wait for the button to re-enable (confirms POST completed)
    await expect(page.locator(SEL.btnRunEval)).toBeEnabled({ timeout: 5_000 });

    // Assert: the request was a POST
    expect(capturedMethod).toBe('POST');
  });
});
