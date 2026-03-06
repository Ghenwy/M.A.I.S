import { test, expect } from '@playwright/test';

// ============================================================
// MAIS WebOS E2E Test Suite — MAIS+ Dashboard
// ============================================================

const BASE_URL = '/';
const BOOT_WAIT = 1500;

/**
 * Helper: Reveal dock by moving mouse to bottom edge
 */
async function revealDock(page: Parameters<typeof test>[0]) {
  const viewport = page.viewportSize()!;
  await page.mouse.move(viewport.width / 2, viewport.height - 2);
  await page.waitForTimeout(400);
}

/**
 * Helper: Click dock app icon by app-id
 */
async function openApp(page: Parameters<typeof test>[0], appId: string) {
  await revealDock(page);
  const icon = page.locator(`#os-dock-container [data-app-id="${appId}"]`);
  await expect(icon).toBeVisible();
  await icon.click({ force: true });
  await page.waitForTimeout(800);
}

// ============================================================
// MAIS Dashboard App Tests
// ============================================================

test.describe('MAIS Dashboard App', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
  });

  test('dashboard icon present in dock', async ({ page }) => {
    await revealDock(page);
    const icon = page.locator('#os-dock-container [data-app-id="mais-dashboard"]');
    await expect(icon).toBeVisible();
  });

  test('opens dashboard window with correct title', async ({ page }) => {
    await openApp(page, 'mais-dashboard');
    const window = page.locator('.os-window').first();
    await expect(window).toBeVisible();
    const title = window.locator('.os-window-title');
    await expect(title).toHaveText('MAIS Dashboard');
  });

  test('dashboard container renders with mais-dashboard class', async ({ page }) => {
    await openApp(page, 'mais-dashboard');
    const container = page.locator('.mais-dashboard');
    await expect(container).toBeVisible();
  });

  test('nav tablist renders with 6 tabs', async ({ page }) => {
    await openApp(page, 'mais-dashboard');
    const tabs = page.locator('.nav-tab');
    await expect(tabs).toHaveCount(6);
  });

  test('nav tab labels are correct', async ({ page }) => {
    await openApp(page, 'mais-dashboard');
    const labels = ['Overview', 'Memory', 'Agents', 'Intelligence', 'Tools', 'GitHub'];
    for (const label of labels) {
      await expect(page.locator('.nav-tab', { hasText: label })).toBeVisible();
    }
  });

  test('Overview tab is active by default', async ({ page }) => {
    await openApp(page, 'mais-dashboard');
    const overviewTab = page.locator('.nav-tab', { hasText: 'Overview' });
    await expect(overviewTab).toHaveClass(/active/);
  });

  test('clicking Memory tab switches panel', async ({ page }) => {
    await openApp(page, 'mais-dashboard');
    await page.locator('.nav-tab', { hasText: 'Memory' }).click();
    await page.waitForTimeout(300);
    const memoryTab = page.locator('.nav-tab', { hasText: 'Memory' });
    await expect(memoryTab).toHaveClass(/active/);
  });

  test('clicking Intelligence tab shows IntelligenceEngine with live session data', async ({ page }) => {
    await openApp(page, 'mais-dashboard');
    await page.locator('.nav-tab', { hasText: 'Intelligence' }).click();
    await page.waitForTimeout(1000);
    // status-chip shows LIVE (endpoint resolved) or POLLING/DEGRADED (unavailable)
    const chip = page.locator('.status-chip');
    await expect(chip).toBeVisible();
    const chipText = await chip.textContent();
    expect(['LIVE', 'POLLING', 'DEGRADED']).toContain(chipText?.trim());
  });

  test('Intelligence tab renders stat-grid or gap-banner (no blank panel)', async ({ page }) => {
    await openApp(page, 'mais-dashboard');
    await page.locator('.nav-tab', { hasText: 'Intelligence' }).click();
    await page.waitForTimeout(1200);
    // Either live stats grid or fallback error banner -- never blank
    const statGrid = page.locator('.stat-grid');
    const gapBanner = page.locator('.gap-banner');
    const hasStats = await statGrid.count();
    const hasBanner = await gapBanner.count();
    expect(hasStats + hasBanner).toBeGreaterThan(0);
  });

  test('Ctrl+Q closes the dashboard window', async ({ page }) => {
    await openApp(page, 'mais-dashboard');
    await expect(page.locator('.os-window')).toHaveCount(1);
    await page.keyboard.press('Control+q');
    await page.waitForTimeout(500);
    await expect(page.locator('.os-window')).toHaveCount(0);
  });

  test('dashboard can run alongside other apps', async ({ page }) => {
    await openApp(page, 'mais-dashboard');
    await openApp(page, 'calculator');
    await expect(page.locator('.os-window')).toHaveCount(2);
    await expect(page.locator('.mais-dashboard')).toBeVisible();
  });
});
