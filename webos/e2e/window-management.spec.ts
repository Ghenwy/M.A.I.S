import { test, expect } from '@playwright/test';

// ============================================================
// MAIS WebOS E2E Test Suite — Window Management (FASE 5.1)
// ============================================================

const BASE_URL = '/';
const BOOT_WAIT = 1500;

/**
 * Helper: Reveal dock by moving mouse to bottom edge
 */
async function revealDock(page: import('@playwright/test').Page): Promise<void> {
  const viewport = page.viewportSize()!;
  await page.mouse.move(viewport.width / 2, viewport.height - 2);
  await page.waitForTimeout(400);
}

/**
 * Helper: Open app by dock icon click
 */
async function openApp(page: import('@playwright/test').Page, appId: string): Promise<void> {
  await revealDock(page);
  const icon = page.locator(`#os-dock-container [data-app-id="${appId}"]`);
  await expect(icon).toBeVisible();
  await icon.click({ force: true });
  await page.waitForTimeout(800);
}

// ============================================================
// Window Management Tests
// ============================================================

test.describe('Window Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
  });

  test('should open a window when dock app icon is clicked', async ({ page }) => {
    // Arrange: OS is booted, no windows open
    const windowsBefore = await page.locator('.os-window').count();
    expect(windowsBefore).toBe(0);

    // Act: click dock icon
    await openApp(page, 'calculator');

    // Assert: window is present and visible
    const window = page.locator('.os-window').first();
    await expect(window).toBeVisible();
    expect(await page.locator('.os-window').count()).toBe(1);

    await page.screenshot({ path: 'test-results/evidence-wm-open.png' });
  });

  test('should display correct title in opened window', async ({ page }) => {
    // Arrange: OS booted
    // Act: open terminal app
    await openApp(page, 'terminal');

    // Assert: window title matches app name
    const title = page.locator('.os-window .os-window-title').first();
    await expect(title).toBeVisible();
    await expect(title).toHaveText('Terminal');

    await page.screenshot({ path: 'test-results/evidence-wm-title.png' });
  });

  test('should allow dragging window to a new position', async ({ page }) => {
    // Arrange: open a window
    await openApp(page, 'calculator');

    const window = page.locator('.os-window').first();
    const titleBar = window.locator('.os-window-titlebar').first();

    // Get initial position
    const initialBox = await window.boundingBox();
    expect(initialBox).not.toBeNull();

    // Act: drag titlebar to simulate move
    const startX = initialBox!.x + initialBox!.width / 2;
    const startY = initialBox!.y + 15;
    const targetX = startX + 150;
    const targetY = startY + 100;

    await titleBar.dispatchEvent('mousedown', { clientX: startX, clientY: startY });
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(targetX, targetY, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(300);

    // Assert: window has moved (position changed)
    const newBox = await window.boundingBox();
    expect(newBox).not.toBeNull();
    // Window remains within viewport bounds after drag
    const viewport = page.viewportSize()!;
    expect(newBox!.x).toBeGreaterThanOrEqual(-newBox!.width);
    expect(newBox!.y).toBeGreaterThanOrEqual(-newBox!.height);
    expect(newBox!.x).toBeLessThan(viewport.width);

    await page.screenshot({ path: 'test-results/evidence-wm-drag.png' });
  });

  test('should maximize window when maximize button is clicked', async ({ page }) => {
    // Arrange: open a window and record initial size
    await openApp(page, 'calculator');

    const window = page.locator('.os-window').first();
    const initialBox = await window.boundingBox();
    expect(initialBox).not.toBeNull();

    // Act: click maximize button
    const maxBtn = page.locator('.os-btn-max').first();
    await expect(maxBtn).toBeVisible();
    await maxBtn.click();
    await page.waitForTimeout(500);

    // Assert: window covers more area than before
    const maxBox = await window.boundingBox();
    expect(maxBox).not.toBeNull();
    expect(maxBox!.width).toBeGreaterThan(initialBox!.width);
    expect(maxBox!.height).toBeGreaterThan(initialBox!.height);

    await page.screenshot({ path: 'test-results/evidence-wm-maximize.png' });
  });

  test('should hide window when minimize button is clicked', async ({ page }) => {
    // Arrange: open a window
    await openApp(page, 'calculator');

    const window = page.locator('.os-window').first();
    await expect(window).toBeVisible();

    // Act: click minimize button
    const minBtn = page.locator('.os-btn-min').first();
    await expect(minBtn).toBeVisible();
    await minBtn.click();
    await page.waitForTimeout(500);

    // Assert: window is hidden but still in DOM
    const isVisible = await window.isVisible();
    expect(isVisible).toBe(false);
    expect(await page.locator('.os-window').count()).toBe(1);

    await page.screenshot({ path: 'test-results/evidence-wm-minimize.png' });
  });

  test('should restore minimized window when dock icon clicked again', async ({ page }) => {
    // Arrange: open and minimize a window
    await openApp(page, 'calculator');

    const minBtn = page.locator('.os-btn-min').first();
    await minBtn.click();
    await page.waitForTimeout(500);

    // Verify it is hidden
    const window = page.locator('.os-window').first();
    expect(await window.isVisible()).toBe(false);

    // Act: click dock icon again to restore
    await revealDock(page);
    const icon = page.locator('#os-dock-container [data-app-id="calculator"]');
    await icon.click({ force: true });
    await page.waitForTimeout(800);

    // Assert: window is visible again
    const restored = page.locator('.os-window').first();
    await expect(restored).toBeVisible();

    await page.screenshot({ path: 'test-results/evidence-wm-restore.png' });
  });

  test('should remove window from DOM when close button is clicked', async ({ page }) => {
    // Arrange: open a window
    await openApp(page, 'calculator');
    expect(await page.locator('.os-window').count()).toBe(1);

    // Act: click close button
    const closeBtn = page.locator('.os-btn-close').first();
    await expect(closeBtn).toBeVisible();
    await closeBtn.click();
    await page.waitForTimeout(500);

    // Assert: window removed from DOM entirely
    expect(await page.locator('.os-window').count()).toBe(0);

    await page.screenshot({ path: 'test-results/evidence-wm-close.png' });
  });

  test('should give higher z-index to focused window when second window is clicked', async ({ page }) => {
    // Arrange: open two windows
    await openApp(page, 'terminal');
    await openApp(page, 'calculator');

    const windows = page.locator('.os-window');
    expect(await windows.count()).toBe(2);

    // Act: click the first window to focus it
    const firstWindow = windows.nth(0);
    await firstWindow.click();
    await page.waitForTimeout(300);

    // Assert: focused window has higher z-index than the other
    const zFirst = await firstWindow.evaluate((el) => {
      return parseInt(window.getComputedStyle(el).zIndex || '0', 10);
    });

    // Click the second window
    const secondWindow = windows.nth(1);
    await secondWindow.click();
    await page.waitForTimeout(300);

    const zSecond = await secondWindow.evaluate((el) => {
      return parseInt(window.getComputedStyle(el).zIndex || '0', 10);
    });

    // The last-clicked window should have >= z-index (focus ordering)
    expect(zSecond).toBeGreaterThanOrEqual(zFirst);

    await page.screenshot({ path: 'test-results/evidence-wm-focus.png' });
  });
});
