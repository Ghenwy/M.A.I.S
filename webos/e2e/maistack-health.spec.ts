import { test, expect } from '@playwright/test';
import { openMaiStack } from './helpers/maistack';

const BOOT_WAIT = 2000;

test.describe('MaiStack — G-7 Project Health Panel', () => {

  test('should render the Health tab button in the sidebar navigation', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Assert: sidebar tab list contains Health tab
    const sidebar = page.locator('aside.sidebar');
    await expect(sidebar).toBeVisible({ timeout: 5000 });

    const healthTab = sidebar.locator('[role="tab"][aria-controls="sidebar-panel-health"]');
    await expect(healthTab).toBeVisible({ timeout: 5000 });
    await page.screenshot({ path: 'webos/e2e/screenshots/maistack-health.png' });
  });

  test('should activate the health panel tabpanel when Health tab is clicked', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const sidebar = page.locator('aside.sidebar');
    const healthTab = sidebar.locator('[role="tab"][aria-controls="sidebar-panel-health"]');
    await expect(healthTab).toBeVisible({ timeout: 5000 });

    // Act
    await healthTab.click();
    await page.waitForTimeout(400);

    // Assert: health tab is marked as selected
    await expect(healthTab).toHaveAttribute('aria-selected', 'true');
  });

  test('should render the health-panel element after clicking the Health tab', async ({ page }) => {
    // Arrange
    test.setTimeout(20_000);
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const sidebar = page.locator('aside.sidebar');
    const healthTab = sidebar.locator('[role="tab"][aria-controls="sidebar-panel-health"]');
    await expect(healthTab).toBeVisible({ timeout: 5000 });

    // Act
    await healthTab.click();
    await page.waitForTimeout(500);

    // Assert: health panel container is attached (may show loading or score)
    const healthPanel = page.locator('.health-panel');
    await expect(healthPanel).toBeVisible({ timeout: 8000 });

    // Panel shows one of: loading skeletons, error with retry, or score display
    const hasLoading = await page.locator('.health-loading').count();
    const hasError = await page.locator('.health-error').count();
    const hasScore = await page.locator('.health-score').count();
    expect(hasLoading + hasError + hasScore).toBeGreaterThan(0);
  });

});
