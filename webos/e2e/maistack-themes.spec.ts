import { test, expect } from '@playwright/test';

const BOOT_WAIT = 2000;

async function revealDock(page: import('@playwright/test').Page): Promise<void> {
  const viewport = page.viewportSize()!;
  await page.mouse.move(viewport.width / 2, viewport.height - 2);
  await page.waitForTimeout(400);
}

async function openMaiStack(page: import('@playwright/test').Page): Promise<void> {
  await revealDock(page);
  const dockItem = page.locator('#os-dock-container [data-app-id="maistack"]');
  if (await dockItem.count() > 0) {
    await dockItem.click({ force: true });
  } else {
    const desktopIcon = page.locator('[data-app-id="maistack"]').first();
    await desktopIcon.dblclick({ force: true });
  }
  await page.waitForTimeout(1500);
}

test.describe('MaiStack — G-2 Syntax Theme Selector', () => {

  test('should show the syntax theme select element in the MaiStack toolbar', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Act: locate the syntax theme select by its id defined in MaiStackHeader
    const syntaxSelect = page.locator('#maistack-syntax-theme-select');

    // Assert
    await expect(syntaxSelect).toBeVisible({ timeout: 5000 });
    await expect(syntaxSelect).toHaveAttribute('aria-label', 'Select syntax theme');
    await page.screenshot({ path: 'webos/e2e/screenshots/maistack-themes.png' });
  });

  test('should provide exactly 5 theme options matching SYNTAX_THEME_IDS', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Act
    const syntaxSelect = page.locator('#maistack-syntax-theme-select');
    await expect(syntaxSelect).toBeVisible({ timeout: 5000 });
    const options = syntaxSelect.locator('option');

    // Assert: SYNTAX_THEME_IDS has 5 entries (mais-warm, github-light, github-dark, monokai, dracula)
    await expect(options).toHaveCount(5);
  });

  test('should default to mais-warm as the initial syntax theme', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Act
    const syntaxSelect = page.locator('#maistack-syntax-theme-select');
    await expect(syntaxSelect).toBeVisible({ timeout: 5000 });

    // Assert: default is 'mais-warm' (getSyntaxThemeId fallback value)
    const value = await syntaxSelect.inputValue();
    expect(value).toBe('mais-warm');
  });

  test('should apply theme change by updating the select value', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const syntaxSelect = page.locator('#maistack-syntax-theme-select');
    await expect(syntaxSelect).toBeVisible({ timeout: 5000 });

    // Act: change to dracula theme
    await syntaxSelect.selectOption('dracula');
    await page.waitForTimeout(300);

    // Assert: value reflects the selection
    const newValue = await syntaxSelect.inputValue();
    expect(newValue).toBe('dracula');
  });

});
