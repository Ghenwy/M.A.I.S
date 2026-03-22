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

test.describe('MaiStack — G-6 Permission Mode Selector', () => {

  test('should render the permission selector container in the MaiStack toolbar', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Assert: .perm-selector wrapper is present in the toolbar
    const permSelector = page.locator('.perm-selector');
    await expect(permSelector).toBeVisible({ timeout: 5000 });
    await page.screenshot({ path: 'webos/e2e/screenshots/maistack-permissions.png' });
  });

  test('should render the perm-select native dropdown with aria-label', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Act
    const permSelect = page.locator('select.perm-select');
    await expect(permSelect).toBeVisible({ timeout: 5000 });

    // Assert: accessible select with label
    await expect(permSelect).toHaveAttribute('aria-label', 'Permission mode');
  });

  test('should provide exactly 4 permission mode options matching PERMISSION_MODES', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Act
    const permSelect = page.locator('select.perm-select');
    await expect(permSelect).toBeVisible({ timeout: 5000 });

    // Assert: 4 modes defined in PermissionMode.ts: bypass, plan, ask, deny
    const options = permSelect.locator('option');
    await expect(options).toHaveCount(4);

    const optionValues = await options.evaluateAll((els: HTMLOptionElement[]) =>
      els.map((el) => el.value),
    );
    expect(optionValues).toContain('bypass');
    expect(optionValues).toContain('plan');
    expect(optionValues).toContain('ask');
    expect(optionValues).toContain('deny');
  });

  test('should default to "bypass" permission mode per getDefaultMode contract', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Act
    const permSelect = page.locator('select.perm-select');
    await expect(permSelect).toBeVisible({ timeout: 5000 });

    // Assert: initial value is bypass (backward-compat contract in PermissionMode.ts)
    const currentValue = await permSelect.inputValue();
    expect(currentValue).toBe('bypass');
  });

});
