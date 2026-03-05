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

  test('nav tablist renders with 5 tabs', async ({ page }) => {
    await openApp(page, 'mais-dashboard');
    const tabs = page.locator('.nav-tab');
    await expect(tabs).toHaveCount(5);
  });

  test('nav tab labels are correct', async ({ page }) => {
    await openApp(page, 'mais-dashboard');
    const labels = ['Overview', 'Memory', 'Agents', 'Intelligence', 'Tools'];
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

  test('clicking Intelligence tab shows IntelligenceEngine DEGRADED state', async ({ page }) => {
    await openApp(page, 'mais-dashboard');
    await page.locator('.nav-tab', { hasText: 'Intelligence' }).click();
    await page.waitForTimeout(500);
    const degradedChip = page.locator('.degraded-chip');
    await expect(degradedChip).toBeVisible();
    await expect(degradedChip).toContainText('DEGRADED');
  });

  test('F-GC-01 gap banner is visible in Intelligence tab', async ({ page }) => {
    await openApp(page, 'mais-dashboard');
    await page.locator('.nav-tab', { hasText: 'Intelligence' }).click();
    await page.waitForTimeout(500);
    const gapBanner = page.locator('.gap-banner');
    await expect(gapBanner).toBeVisible();
    await expect(gapBanner).toContainText('RUNNABILITY_GAP');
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
