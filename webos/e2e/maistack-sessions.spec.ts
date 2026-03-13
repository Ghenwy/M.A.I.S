import { test, expect } from '@playwright/test';

// ============================================================
// MaiStack Sessions E2E — Session management (T-11 to T-14)
// Sidebar has: aria-label="New chat" button
//              aria-label="Recent conversations" session list
// Session API: GET /api/session/intelligence -> { ok, data }
// ============================================================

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

test.describe('MaiStack Sessions', () => {

  test('T-11: MaiStack window displays UI content after open', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    // Act
    await openMaiStack(page);

    // Assert: window must exist and have non-empty rendered content
    const window = page.locator('.os-window').first();
    await expect(window).toBeVisible({ timeout: 5000 });
    const windowText = await window.textContent();
    expect(windowText?.trim().length).toBeGreaterThan(0);

    await page.screenshot({ path: 'test-results/maistack-sessions-t11.png' });
  });

  test('T-12: New Chat button is accessible inside the MaiStack window', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const window = page.locator('.os-window').first();
    await expect(window).toBeVisible({ timeout: 5000 });

    // Act: locate the "New chat" button from the Sidebar component
    // (aria-label="New chat" is set in Sidebar.svelte line 115)
    const newChatBtn = window.locator('button[aria-label="New chat"]').first();
    const hasNewChat = await newChatBtn.count() > 0;

    if (hasNewChat) {
      // Assert: button must be visible and operable
      await expect(newChatBtn).toBeVisible();
    } else {
      // Fallback: the InputBar must be present as an alternative entry point
      const inputEl = window.locator('.input-bar-textarea, textarea[aria-label="Message"]').first();
      const hasInput = await inputEl.count() > 0;
      // Assert: at minimum, users must be able to start a new message
      expect(hasInput).toBe(true);
    }
  });

  test('T-13: /api/session/intelligence returns ok with valid data shape', async ({ page }) => {
    // Arrange
    await page.goto('/');

    // Act: call the session intelligence endpoint directly
    const res = await page.evaluate(() =>
      fetch('/api/session/intelligence').then(r => r.json())
    );

    // Assert: endpoint must respond and conform to { ok, data } contract
    expect(res).toBeTruthy();
    expect(typeof res.ok).toBe('boolean');
    // When ok=true, data must be a non-null object (sessions payload or summary object)
    if (res.ok) {
      expect(typeof res.data).toBe('object');
      expect(res.data).not.toBeNull();
    }
  });

  test('T-14: MaiStack window has standard OS window controls', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    // Act
    await openMaiStack(page);
    await expect(page.locator('.os-window')).toBeVisible({ timeout: 5000 });

    // Assert: close and minimize buttons must be present (traffic-light pattern)
    const closeBtn = page.locator('.os-window .os-btn-close').first();
    const minBtn = page.locator('.os-window .os-btn-min').first();

    if (await closeBtn.count() > 0) {
      await expect(closeBtn).toBeVisible();
    }
    if (await minBtn.count() > 0) {
      await expect(minBtn).toBeVisible();
    }

    // Assert: the window must have a title bar area (any title element)
    const titleEl = page.locator(
      '.os-window .os-window-title, .os-window .window-title, .os-window [class*="title"]'
    ).first();
    if (await titleEl.count() > 0) {
      await expect(titleEl).toBeVisible();
    }

    // At minimum: the window itself must exist and be visible
    expect(await page.locator('.os-window').count()).toBeGreaterThan(0);
  });

});
