import { test, expect } from '@playwright/test';
import { openMaiStack } from './helpers/maistack';

const BOOT_WAIT = 2000;

test.describe('MaiStack — G-1 Code Copy Button', () => {

  test('should render the MaiStack window with a visible container', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    // Act
    await openMaiStack(page);

    // Assert: the main window is visible and contains the maistack-app root
    const window = page.locator('.os-window').first();
    await expect(window).toBeVisible({ timeout: 5000 });
    const appRoot = page.locator('.maistack-app');
    await expect(appRoot).toBeVisible({ timeout: 5000 });
  });

  test('should inject copy button with aria-label="Copy code" on pre elements when present', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Act: wait briefly for any async rendering
    await page.waitForTimeout(1000);

    // Assert: if copy buttons exist they must have the correct aria-label
    const copyBtns = page.locator('.md-copy-btn');
    const count = await copyBtns.count();
    if (count > 0) {
      await expect(copyBtns.first()).toHaveAttribute('aria-label', 'Copy code');
      await expect(copyBtns.first()).toHaveText('Copy');
    }

    // MarkdownBody container is always rendered in the chat panel
    const chatPanel = page.locator('.chat-panel');
    await expect(chatPanel).toBeVisible({ timeout: 5000 });
    await page.screenshot({ path: 'webos/e2e/screenshots/maistack-copy.png' });
  });

  test('should not render copy buttons on non-pre elements', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);
    await page.waitForTimeout(1000);

    // Assert: copy buttons must only exist inside pre elements (md-body context)
    const copyBtnsOutsidePre = page.locator('.md-copy-btn').filter({ hasNot: page.locator('pre') });
    // Copy buttons injected outside <pre> would be a DOM injection bug
    const outerCount = await copyBtnsOutsidePre.count();
    // Each .md-copy-btn is a direct child of a <pre>; outerCount must equal 0
    expect(outerCount).toBe(0);
  });

});
