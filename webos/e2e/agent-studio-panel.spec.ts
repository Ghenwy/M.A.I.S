import { test, expect } from '@playwright/test';

const BASE_URL = '/';
const BOOT_WAIT = 1500;

async function revealDock(page: import('@playwright/test').Page): Promise<void> {
  const viewport = page.viewportSize()!;
  await page.mouse.move(viewport.width / 2, viewport.height - 2);
  await page.waitForTimeout(400);
}

async function openDashboard(page: import('@playwright/test').Page): Promise<void> {
  await revealDock(page);
  const icon = page.locator('#os-dock-container [data-app-id="mais-dashboard"]');
  await expect(icon).toBeVisible();
  await icon.click({ force: true });
  await page.waitForTimeout(1200);
}

test.describe('Agent Studio Panel', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
    await openDashboard(page);
  });

  test('renders Agent Studio inside Quality with sub-tabs and refresh', async ({ page }) => {
    const window = page.locator('.os-window').first();
    await window.locator('.dashboard-nav .nav-tab', { hasText: 'Quality' }).click();
    await page.waitForTimeout(600);

    const panel = window.locator('.agent-studio-panel');
    await expect(panel).toBeVisible();
    await expect(panel.locator('.card-title')).toContainText('Agent Studio');

    const subTabs = panel.locator('.studio-sub-tabs .sub-tab');
    await expect(subTabs).toHaveCount(3);
    await expect(subTabs.nth(0)).toContainText('Overview');
    await expect(subTabs.nth(1)).toContainText('Iterations');
    await expect(subTabs.nth(2)).toContainText('Signals');

    await expect(panel.locator('.refresh-btn')).toBeVisible();
    await expect(panel.locator('.workspace-card[data-workspace="v1"]')).toBeVisible();
    await expect(panel.locator('.workspace-card[data-workspace="v2"]')).toBeVisible();
  });

  test('shows overview cards side by side on desktop', async ({ page }) => {
    const window = page.locator('.os-window').first();
    await window.locator('.dashboard-nav .nav-tab', { hasText: 'Quality' }).click();
    await page.waitForTimeout(600);

    const v1Card = window.locator('.agent-studio-panel .workspace-card[data-workspace="v1"]');
    const v2Card = window.locator('.agent-studio-panel .workspace-card[data-workspace="v2"]');
    const v1Box = await v1Card.boundingBox();
    const v2Box = await v2Card.boundingBox();

    expect(v1Box).not.toBeNull();
    expect(v2Box).not.toBeNull();
    expect(Math.abs((v1Box?.y ?? 0) - (v2Box?.y ?? 0))).toBeLessThan(24);
    expect((v2Box?.x ?? 0)).toBeGreaterThan((v1Box?.x ?? 0));
  });

  test('stacks overview cards on mobile viewport', async ({ browser }) => {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });

    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
    await openDashboard(page);

    const window = page.locator('.os-window').first();
    await window.locator('.dashboard-nav .nav-tab', { hasText: 'Quality' }).click();
    await page.waitForTimeout(600);

    const v1Card = window.locator('.agent-studio-panel .workspace-card[data-workspace="v1"]');
    const v2Card = window.locator('.agent-studio-panel .workspace-card[data-workspace="v2"]');
    const v1Box = await v1Card.boundingBox();
    const v2Box = await v2Card.boundingBox();

    expect(v1Box).not.toBeNull();
    expect(v2Box).not.toBeNull();
    expect((v2Box?.y ?? 0)).toBeGreaterThan((v1Box?.y ?? 0));

    await page.close();
  });
});
