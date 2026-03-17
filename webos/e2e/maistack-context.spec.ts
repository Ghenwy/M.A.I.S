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

test.describe('MaiStack — G-4 Context Bar', () => {

  test('should render the InputBar footer region inside the MaiStack window', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Assert: InputBar root is present and accessible
    const inputBar = page.locator('.input-bar');
    await expect(inputBar).toBeVisible({ timeout: 5000 });
    await page.screenshot({ path: 'webos/e2e/screenshots/maistack-context.png' });
  });

  test('should render the context bar meter element with required ARIA attributes', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Act: ContextBar renders when contextTokens > 0 OR contextLimit > 0.
    // contextLimit defaults to 128000, so .ctx-bar is always rendered.
    const ctxBar = page.locator('.ctx-bar');
    await expect(ctxBar).toBeVisible({ timeout: 5000 });

    // Assert: ARIA meter attributes are correct
    await expect(ctxBar).toHaveAttribute('role', 'meter');
    await expect(ctxBar).toHaveAttribute('aria-label', 'Context window usage');
    await expect(ctxBar).toHaveAttribute('aria-valuemin', '0');
  });

  test('should render the progress track and fill elements inside the context bar', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Act
    const ctxBar = page.locator('.ctx-bar');
    await expect(ctxBar).toBeVisible({ timeout: 5000 });

    // Assert: structural DOM elements from ContextBar.svelte
    const track = ctxBar.locator('.ctx-track');
    const fill = ctxBar.locator('.ctx-fill');
    await expect(track).toBeVisible();
    await expect(fill).toBeAttached();
  });

  test('should show a context label with token count format', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Act
    const ctxBar = page.locator('.ctx-bar');
    await expect(ctxBar).toBeVisible({ timeout: 5000 });

    // Assert: the label element is rendered (format: "N / 200K" or "0 / 128K")
    const ctxLabel = ctxBar.locator('.ctx-label');
    await expect(ctxLabel).toBeVisible();
    const labelText = await ctxLabel.textContent();
    expect(labelText?.trim().length).toBeGreaterThan(0);
    // Label must contain a slash separator per formatContextLabel
    expect(labelText).toMatch(/\//);
  });

});
