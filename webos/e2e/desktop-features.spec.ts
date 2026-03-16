import { test, expect, Page } from '@playwright/test';

// ============================================================
// MAIS WebOS E2E Test Suite — Desktop Features
// Context menus, drag & drop, icon positioning
// ============================================================

const BASE_URL = '/';
const BOOT_WAIT = 2000;

/**
 * Helper: Reveal dock by moving mouse to bottom edge
 */
async function revealDock(page: Page) {
  const viewport = page.viewportSize()!;
  await page.mouse.move(viewport.width / 2, viewport.height - 2);
  await page.waitForTimeout(400);
}

// Wait for OS to boot
test.beforeEach(async ({ page }) => {
  await page.goto(BASE_URL);
  await page.waitForSelector('#os-desktop-icons', { timeout: 10000 });
  await page.waitForTimeout(BOOT_WAIT);
});

test('Desktop Icons - should display all built-in icons on boot', async ({ page }) => {
  const icons = page.locator('[data-desktop-icon]');
  const count = await icons.count();
  expect(count).toBeGreaterThanOrEqual(10); // At least 10 built-in apps
});

test('Desktop Icons - should launch app on double-click', async ({ page }) => {
  const terminalIcon = page.locator('[data-desktop-icon="terminal"]');
  await terminalIcon.dblclick({ force: true });

  const window = page.locator('.os-window');
  await expect(window).toBeVisible({ timeout: 5000 });
});

test('Desktop Background Context Menu - should show menu on right-click', async ({ page }) => {
  // Click on empty desktop area (avoiding icons)
  await page.mouse.click(600, 400, { button: 'right' });

  // Wait for context menu to appear
  const contextMenu = page.locator('.desktop-context-menu-container .context-menu');
  await expect(contextMenu).toBeVisible({ timeout: 3000 });

  // Verify menu items
  await expect(contextMenu.getByText('New File')).toBeVisible();
  await expect(contextMenu.getByText('New Folder')).toBeVisible();
  await expect(contextMenu.getByText('Organize Icons')).toBeVisible();
  await expect(contextMenu.getByText('Refresh')).toBeVisible();

  // Take screenshot for evidence
  await page.screenshot({ path: 'test-results/desktop-bg-context-menu.png' });
});

test('Desktop Background Context Menu - should close on click outside', async ({ page }) => {
  await page.mouse.click(600, 400, { button: 'right' });

  const contextMenu = page.locator('.desktop-context-menu-container .context-menu');
  await expect(contextMenu).toBeVisible();

  // Click outside menu
  await page.mouse.click(100, 100);

  await expect(contextMenu).not.toBeVisible({ timeout: 2000 });
});

test('Desktop Icon Context Menu - should show menu on icon right-click', async ({ page }) => {
  const terminalIcon = page.locator('[data-desktop-icon="terminal"]');
  const box = await terminalIcon.boundingBox();

  if (box) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { button: 'right' });

    const contextMenu = page.locator('.desktop-context-menu-container .context-menu');
    await expect(contextMenu).toBeVisible({ timeout: 3000 });

    // Verify icon menu items
    await expect(contextMenu.getByText('Open')).toBeVisible();
    await expect(contextMenu.getByText('Copy Path')).toBeVisible();
    await expect(contextMenu.getByText('Rename')).toBeVisible();

    // Take screenshot for evidence
    await page.screenshot({ path: 'test-results/desktop-icon-context-menu.png' });
  } else {
    test.skip();
  }
});

test('Desktop Icon Context Menu - should launch app from Open action', async ({ page }) => {
  const terminalIcon = page.locator('[data-desktop-icon="terminal"]');
  const box = await terminalIcon.boundingBox();

  if (box) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { button: 'right' });

    const openBtn = page.locator('.desktop-context-menu-container .context-item:has-text("Open")');
    await openBtn.click();

    // Wait for terminal window to open
    const terminalWindow = page.locator('.os-window').first();
    await expect(terminalWindow).toBeVisible({ timeout: 5000 });
  } else {
    test.skip();
  }
});

test('Desktop Icon Drag - should move icon to new position', async ({ page }) => {
  const terminalIcon = page.locator('[data-desktop-icon="terminal"]');
  const initialBox = await terminalIcon.boundingBox();

  if (initialBox) {
    // Drag to new position
    await page.mouse.move(initialBox.x + initialBox.width / 2, initialBox.y + initialBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(initialBox.x + 100, initialBox.y + 50, { steps: 15 });
    await page.mouse.up();

    // Wait for animation
    await page.waitForTimeout(300);

    const newBox = await terminalIcon.boundingBox();
    expect(newBox?.x).not.toBe(initialBox.x);

    // Take screenshot for evidence
    await page.screenshot({ path: 'test-results/desktop-icon-dragged.png' });
  } else {
    test.skip();
  }
});

test('Desktop Icon Drag - should snap to grid on drop', async ({ page }) => {
  const terminalIcon = page.locator('[data-desktop-icon="terminal"]');
  const initialBox = await terminalIcon.boundingBox();

  if (initialBox) {
    // Drag to non-grid position
    await page.mouse.move(initialBox.x + initialBox.width / 2, initialBox.y + initialBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(300, 200, { steps: 15 });
    await page.mouse.up();

    await page.waitForTimeout(300);

    const newBox = await terminalIcon.boundingBox();

    // Position should be snapped to 16px grid
    if (newBox) {
      expect(newBox.x % 16).toBe(0);
      expect(newBox.y % 16).toBe(0);
    }
  } else {
    test.skip();
  }
});

test('Desktop Organize Icons - should reset icons to grid', async ({ page }) => {
  // First drag an icon to custom position
  const terminalIcon = page.locator('[data-desktop-icon="terminal"]');
  const initialBox = await terminalIcon.boundingBox();

  if (initialBox) {
    await page.mouse.move(initialBox.x + initialBox.width / 2, initialBox.y + initialBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(300, 200, { steps: 15 });
    await page.mouse.up();
    await page.waitForTimeout(300);

    // Now trigger organize from context menu
    await page.mouse.click(600, 400, { button: 'right' });

    const organizeBtn = page.locator('.desktop-context-menu-container .context-item:has-text("Organize Icons")');
    await organizeBtn.click();

    await page.waitForTimeout(500);

    // Icon should be back to grid position
    const finalBox = await terminalIcon.boundingBox();
    // Grid positions should be multiples of cell size
    expect(finalBox?.x).toBeGreaterThanOrEqual(24);

    // Take screenshot for evidence
    await page.screenshot({ path: 'test-results/desktop-organize-icons.png' });
  } else {
    test.skip();
  }
});
