import { test, expect } from '@playwright/test';
import { mockAllApis, mockEvalRun, mockRsiRun } from './helpers/api-mocks';
import { SEL } from './helpers/selectors';
import { openAdvancedControls } from './helpers/ui';

test.describe('03 - Control panel', () => {
  test.beforeEach(async ({ page }) => {
    await mockAllApis(page);
    await mockEvalRun(page);
    await mockRsiRun(page);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await openAdvancedControls(page);
  });

  test('should show all three action buttons in an enabled state on load', async ({ page }) => {
    // Arrange: page is loaded in idle state (running=false)
    // Act: locate each button
    const runEval = page.locator(SEL.btnRunEval);
    const rsiCycle = page.locator(SEL.btnRsiCycle);
    const diagnose = page.locator(SEL.btnDiagnose);
    // Assert: all buttons are visible and not disabled
    await expect(runEval).toBeVisible();
    await expect(runEval).toBeEnabled();
    await expect(rsiCycle).toBeVisible();
    await expect(rsiCycle).toBeEnabled();
    await expect(diagnose).toBeVisible();
    await expect(diagnose).toBeEnabled();
  });

  test('should label the three buttons with their canonical action names', async ({ page }) => {
    // Arrange: page loaded in beforeEach
    // Act: read button text content
    const runEvalText = await page.locator(SEL.btnRunEval).textContent();
    const rsiCycleText = await page.locator(SEL.btnRsiCycle).textContent();
    const diagnoseText = await page.locator(SEL.btnDiagnose).textContent();
    // Assert: labels match the expected strings (trim whitespace)
    expect(runEvalText?.trim()).toBe('RUN EVAL');
    expect(rsiCycleText?.trim()).toBe('RSI CYCLE');
    expect(diagnoseText?.trim()).toBe('DIAGNOSE');
  });

  test('should have the correct data-testid attributes on each button', async ({ page }) => {
    // Arrange: page loaded in beforeEach
    // Act: verify selectors resolve to exactly one element each
    await expect(page.locator('[data-testid="btn-run-eval"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="btn-rsi-cycle"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="btn-diagnose"]')).toHaveCount(1);
  });

  test('should disable all three buttons while a POST is in flight', async ({ page }) => {
    // Arrange: override /api/v2/eval/run with a route that never resolves (hangs)
    let resolveHang!: () => void;
    const hangPromise = new Promise<void>((res) => { resolveHang = res; });
    await page.route('/api/v2/eval/run', async (route) => {
      await hangPromise; // block indefinitely during the test
      await route.fulfill({ status: 200, body: '{}' });
    });

    // Act: click the button and immediately check disabled state
    await page.locator(SEL.btnRunEval).click();

    // Assert: buttons are disabled while the request is pending
    await expect(page.locator(SEL.btnRunEval)).toBeDisabled();
    await expect(page.locator(SEL.btnRsiCycle)).toBeDisabled();
    await expect(page.locator(SEL.btnDiagnose)).toBeDisabled();

    // Cleanup: unblock the hanging route to let page teardown succeed
    resolveHang();
  });

  test('should send POST to /api/v2/eval/run when RUN EVAL is clicked', async ({ page }) => {
    // Arrange: set up request interception before clicking
    const [request] = await Promise.all([
      page.waitForRequest('/api/v2/eval/run'),
      page.locator(SEL.btnRunEval).click(),
    ]);
    // Assert: the request was a POST to the correct endpoint
    expect(request.method()).toBe('POST');
    expect(request.url()).toContain('/api/v2/eval/run');
  });

  test('should send POST to /api/v2/rsi/run when RSI CYCLE is clicked', async ({ page }) => {
    // Arrange: set up request interception before clicking
    const [request] = await Promise.all([
      page.waitForRequest('/api/v2/rsi/run'),
      page.locator(SEL.btnRsiCycle).click(),
    ]);
    // Assert: the request was a POST to the RSI run endpoint
    expect(request.method()).toBe('POST');
    expect(request.url()).toContain('/api/v2/rsi/run');
  });

  test('should include mode=diagnose in the POST body when DIAGNOSE is clicked', async ({ page }) => {
    // Arrange: intercept the POST before clicking
    const [request] = await Promise.all([
      page.waitForRequest('/api/v2/rsi/run'),
      page.locator(SEL.btnDiagnose).click(),
    ]);
    // Act: parse the request body
    const body = request.postDataJSON() as Record<string, unknown>;
    // Assert: body is a non-null object and mode is set to diagnose
    expect(typeof body).toBe('object');
    expect(body['mode']).toBe('diagnose');
  });

  test('should re-enable all buttons after the POST resolves', async ({ page }) => {
    // Arrange: mockEvalRun resolves immediately (set up in beforeEach)
    // Act: click and wait for the request to complete
    await page.locator(SEL.btnRunEval).click();
    // Wait for the network to go idle so the try/finally has run
    await page.waitForLoadState('domcontentloaded');
    // Assert: buttons are enabled again (running=false)
    await expect(page.locator(SEL.btnRunEval)).toBeEnabled();
    await expect(page.locator(SEL.btnRsiCycle)).toBeEnabled();
    await expect(page.locator(SEL.btnDiagnose)).toBeEnabled();
  });
});
