import { test, expect } from '@playwright/test';
import { mockAllApis, mockBenchmarkWithRegression } from './helpers/api-mocks';
import { SEL } from './helpers/selectors';

test.describe('07 - RegressionAlert', () => {
  test.beforeEach(async ({ page }) => {
    // Arrange: set up baseline mocks before navigation
    await mockAllApis(page);
  });

  test('should be absent from the DOM when there are no regressions', async ({ page }) => {
    // Arrange: mockAllApis uses benchmark-34-agents.json which has no regressions
    // Act: navigate and wait for data load
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: the element is fully absent from the DOM (not just hidden)
    // RegressionAlert uses {#if regressions.length > 0} — no DOM node when false
    await expect(page.locator(SEL.regressionAlert)).not.toBeAttached();
  });

  test('should be visible in the DOM when regressions are present', async ({ page }) => {
    // Arrange: override benchmark to one with regressions before navigation
    await mockBenchmarkWithRegression(page);

    // Act: navigate and wait for data to render
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: regression-alert is attached and visible
    await expect(page.locator(SEL.regressionAlert)).toBeVisible();
  });

  test('should display the delta value for each regressed agent', async ({ page }) => {
    // Arrange: fixture has deux regressions both with delta -12
    await mockBenchmarkWithRegression(page);

    // Act
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: the numeric delta "-12" is rendered inside the alert
    const alert = page.locator(SEL.regressionAlert);
    await expect(alert).toBeVisible();
    await expect(alert.getByText('-12').first()).toBeVisible();
  });

  test('should show agent names without the mais_ prefix', async ({ page }) => {
    // Arrange: fixture regressions include mais_back_one and mais_front_two
    // RegressionAlert renders reg.agent.replace('mais_', '') → "back_one" / "front_two"
    await mockBenchmarkWithRegression(page);

    // Act
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: "back_one" is displayed (prefix stripped), not the full agent name
    const alert = page.locator(SEL.regressionAlert);
    await expect(alert).toBeVisible();
    await expect(alert.getByText('back_one')).toBeVisible();
  });
});
