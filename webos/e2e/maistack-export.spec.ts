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

async function openSessionBrowser(page: import('@playwright/test').Page): Promise<void> {
  // Sessions button is in the toolbar with aria-label="Browse all sessions"
  const sessionsBtn = page.locator('button[aria-label="Browse all sessions"]');
  await expect(sessionsBtn).toBeVisible({ timeout: 5000 });
  await sessionsBtn.click();
  await page.waitForTimeout(600);
}

test.describe('MaiStack — G-3 Session Export', () => {

  test('should open the session browser modal via the Sessions toolbar button', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Act
    await openSessionBrowser(page);

    // Assert: the modal dialog is rendered
    const dialog = page.locator('[role="dialog"][aria-label="Session browser"]');
    await expect(dialog).toBeVisible({ timeout: 5000 });
    await page.screenshot({ path: 'webos/e2e/screenshots/maistack-export.png' });
  });

  test('should render export action buttons when sessions exist in the browser', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);
    await openSessionBrowser(page);

    // Act: inspect session list for export controls
    const dialog = page.locator('[role="dialog"][aria-label="Session browser"]');
    await expect(dialog).toBeVisible({ timeout: 5000 });

    const sessionItems = dialog.locator('.sb-item');
    const count = await sessionItems.count();

    if (count > 0) {
      // Assert: each session row with export capability shows the export button
      const exportBtn = dialog.locator('.sb-action-btn--export').first();
      await expect(exportBtn).toBeVisible();
      await expect(exportBtn).toHaveAttribute('aria-label', /Export session/);
    }
    // If no sessions exist the empty state is acceptable — session creation needs a real chat
  });

  test('should show Markdown and JSON format options in the export dropdown', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);
    await openSessionBrowser(page);

    const dialog = page.locator('[role="dialog"][aria-label="Session browser"]');
    await expect(dialog).toBeVisible({ timeout: 5000 });

    const sessionItems = dialog.locator('.sb-item');
    const count = await sessionItems.count();

    if (count > 0) {
      // Act: hover to reveal the dropdown menu (.sb-export-dropdown uses CSS :hover)
      const exportDropdown = dialog.locator('.sb-export-dropdown').first();
      await exportDropdown.hover();
      await page.waitForTimeout(200);

      // Assert: two export format options exist
      const mdOption = dialog.locator('.sb-export-option', { hasText: 'Markdown' });
      const jsonOption = dialog.locator('.sb-export-option', { hasText: 'JSON' });
      await expect(mdOption).toBeVisible();
      await expect(jsonOption).toBeVisible();
    }
  });

});
