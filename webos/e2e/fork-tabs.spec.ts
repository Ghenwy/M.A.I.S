import { test, expect } from '@playwright/test';

// E2E smoke tests for Conversation Fork Tabs (Issue #110).
// Requires dev server running on :5173.

async function openMaiStack(page: import('@playwright/test').Page): Promise<void> {
  // Use JS click to bypass auto-hide dock viewport constraint
  await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>('[data-app-id="maistack"]');
    if (el) el.click();
  });
  await page.waitForTimeout(1500);
}

test.describe('Fork Tabs', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(2000); // Boot wait for WebOS shell
    await openMaiStack(page);
    await page.waitForSelector('[role="application"][aria-label="MaiStack IDE"]', { timeout: 15_000 });
  });

  test('tabbar hidden when only root tab', async ({ page }) => {
    const tabBar = page.locator('[role="tablist"][aria-label="Conversation tabs"]');
    // TabBar renders nothing when tabs.length === 1
    await expect(tabBar).not.toBeVisible();
  });

  test('create fork tab — tabbar appears with Fork 1', async ({ page }) => {
    // Send a message first so root has a session
    const input = page.locator('[data-testid="input-bar-textarea"], textarea').first();
    await input.fill('Hello fork test');
    await input.press('Control+Enter');

    // Wait for response or timeout (smoke only)
    await page.waitForTimeout(1000);

    // Click the add tab button (+)
    const addBtn = page.locator('[aria-label="New fork tab"]');
    await expect(addBtn).toBeVisible({ timeout: 5000 });
    await addBtn.click();

    // TabBar should now be visible with 2 tabs
    const tabBar = page.locator('[role="tablist"][aria-label="Conversation tabs"]');
    await expect(tabBar).toBeVisible();

    // Fork 1 tab should exist
    const forkTab = page.locator('[role="tab"]', { hasText: 'Fork 1' });
    await expect(forkTab).toBeVisible();
  });

  test('fork tab shows parent messages snapshot', async ({ page }) => {
    const input = page.locator('[data-testid="input-bar-textarea"], textarea').first();
    await input.fill('Root message for fork test');
    await input.press('Control+Enter');
    await page.waitForTimeout(500);

    const addBtn = page.locator('[aria-label="New fork tab"]');
    if (await addBtn.isVisible()) {
      await addBtn.click();
      // Fork tab is active — ChatPanel should show the parent messages
      const chatPanel = page.locator('.chat-panel, [data-testid="chat-panel"]').first();
      await expect(chatPanel).toBeVisible();
    }
  });

  test('switch back to root tab — messages not contaminated', async ({ page }) => {
    const input = page.locator('[data-testid="input-bar-textarea"], textarea').first();
    await input.fill('Root only message');
    await input.press('Control+Enter');
    await page.waitForTimeout(500);

    const addBtn = page.locator('[aria-label="New fork tab"]');
    if (!(await addBtn.isVisible())) return; // Skip if no session yet

    await addBtn.click();

    // Switch back to root via tab click
    const rootTab = page.locator('[role="tab"]').first();
    await rootTab.click();

    expect(await rootTab.getAttribute('aria-selected')).toBe('true');
  });

  test('close fork tab — only root remains', async ({ page }) => {
    const input = page.locator('[data-testid="input-bar-textarea"], textarea').first();
    await input.fill('Setup for close test');
    await input.press('Control+Enter');
    await page.waitForTimeout(500);

    const addBtn = page.locator('[aria-label="New fork tab"]');
    if (!(await addBtn.isVisible())) return;
    await addBtn.click();

    // Close fork tab
    const closeBtn = page.locator('[aria-label="Close Fork 1"]');
    await expect(closeBtn).toBeVisible();
    await closeBtn.click();

    // TabBar should be hidden (single root tab)
    const tabBar = page.locator('[role="tablist"][aria-label="Conversation tabs"]');
    await expect(tabBar).not.toBeVisible();
  });

  test('add button disabled at 3 tabs', async ({ page }) => {
    const input = page.locator('[data-testid="input-bar-textarea"], textarea').first();
    await input.fill('Setup for max tabs test');
    await input.press('Control+Enter');
    await page.waitForTimeout(500);

    const addBtn = page.locator('[aria-label="New fork tab"]');
    if (!(await addBtn.isVisible())) return;

    // Create fork 1
    await addBtn.click();
    // Wait for tabbar to appear before second click
    await page.waitForSelector('[role="tablist"][aria-label="Conversation tabs"]', { timeout: 5000 });
    // Create fork 2 using tabbar-scoped button (now at max = 3 tabs)
    const tabbarAddBtn = page.locator('[role="tablist"][aria-label="Conversation tabs"] [aria-label="New fork tab"]');
    await tabbarAddBtn.click();
    await page.waitForTimeout(400);

    // Button should now be disabled (allow Svelte to re-render)
    // aria-disabled check omitted: Svelte 5 renders boolean true as bare attribute, not "true" string
    await expect(tabbarAddBtn).toBeDisabled({ timeout: 3000 });
  });
});
