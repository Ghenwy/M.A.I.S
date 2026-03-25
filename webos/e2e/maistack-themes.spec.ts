import { test, expect } from '@playwright/test';
import { openMaiStack } from './helpers/maistack';

const BOOT_WAIT = 2000;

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

  test('should initialize with a valid persisted or default syntax theme', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Act
    const syntaxSelect = page.locator('#maistack-syntax-theme-select');
    await expect(syntaxSelect).toBeVisible({ timeout: 5000 });

    // E2E contract: the control must initialize with a valid known theme.
    // The exact value can be a persisted user choice; the pure default fallback
    // is already covered by SyntaxThemes unit tests.
    const value = await syntaxSelect.inputValue();
    expect(['mais-warm', 'github-light', 'github-dark', 'monokai', 'dracula']).toContain(value);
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
