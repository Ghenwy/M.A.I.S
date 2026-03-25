import { test, expect } from '@playwright/test';
import { mockAllApis } from './helpers/api-mocks';
import { SEL } from './helpers/selectors';
import { openAdvancedControls } from './helpers/ui';

test.describe('12 - Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    // Arrange: mock all APIs then navigate
    await mockAllApis(page);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await openAdvancedControls(page);
  });

  test('should have non-empty visible labels on all 3 action buttons', async ({ page }) => {
    // Arrange: buttons are rendered by EvalControlPanel with static text content
    const btnRunEval = page.locator(SEL.btnRunEval);
    const btnRsiCycle = page.locator(SEL.btnRsiCycle);
    const btnDiagnose = page.locator(SEL.btnDiagnose);

    // Act + Assert: each button has a non-empty text label
    const runEvalText = (await btnRunEval.textContent())?.trim() ?? '';
    const rsiCycleText = (await btnRsiCycle.textContent())?.trim() ?? '';
    const diagnoseText = (await btnDiagnose.textContent())?.trim() ?? '';

    expect(runEvalText.length).toBeGreaterThan(0);
    expect(rsiCycleText.length).toBeGreaterThan(0);
    expect(diagnoseText.length).toBeGreaterThan(0);
  });

  test('should render the score matrix header and interactive agent rows', async ({ page }) => {
    // Arrange: ScoreMatrix uses a compact interactive list layout
    // Act: locate the header and the first rendered agent row
    const header = page.locator(SEL.scoreMatrixHeader);
    const firstRow = page.locator('[data-testid^="agent-row-"]').first();

    // Assert: the list is visible and exposes an interactive row
    await expect(header).toBeVisible();
    await expect(header).toContainText('AGENTS');
    await expect(firstRow).toBeVisible();
    await expect(firstRow).toHaveAttribute('role', 'button');
  });

  test('should keep agent rows keyboard-focusable', async ({ page }) => {
    // Arrange: agent rows are rendered as role=button items with tabindex=0
    // Act: inspect the first agent row
    const firstRow = page.locator('[data-testid^="agent-row-"]').first();
    const tabIndex = await firstRow.getAttribute('tabindex');

    // Assert: the row stays in the natural keyboard order
    expect(tabIndex).toBe('0');
  });

  test('should have each action button reachable via keyboard (tabIndex not -1)', async ({ page }) => {
    // Arrange: buttons must be in the natural tab order for keyboard users
    const buttons = [SEL.btnRunEval, SEL.btnRsiCycle, SEL.btnDiagnose];

    for (const sel of buttons) {
      // Act: read the tabIndex attribute value (null means default 0)
      const tabIndex = await page.locator(sel).getAttribute('tabindex');

      // Assert: tabindex is either absent (natural order) or >= 0; never -1
      // A null tabindex means the element uses the default tab order (accessible)
      const tabIndexValue = tabIndex === null ? 0 : parseInt(tabIndex, 10);
      expect(tabIndexValue).toBeGreaterThanOrEqual(0);
    }
  });

  test('should not mark any action button with aria-hidden', async ({ page }) => {
    // Arrange: interactive buttons must never be hidden from assistive technology
    const buttons = [SEL.btnRunEval, SEL.btnRsiCycle, SEL.btnDiagnose];

    for (const sel of buttons) {
      // Act: read the aria-hidden attribute
      const ariaHidden = await page.locator(sel).getAttribute('aria-hidden');

      // Assert: no button should have aria-hidden="true"
      expect(ariaHidden).not.toBe('true');
    }
  });
});
