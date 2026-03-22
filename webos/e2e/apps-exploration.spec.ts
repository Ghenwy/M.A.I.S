import { test, expect, Page } from '@playwright/test';

/**
 * WebOS Apps Comprehensive Exploration
 * MAIS+ Playwright - Full App Coverage Analysis
 *
 * Goal: Launch all 10 apps, verify functionality, capture evidence
 * Strategy: Single test per app with multiple checks
 *
 * DOM facts (verified 2026-03-17):
 *  - Dock icons: DIV[data-app-id] inside #os-dock-container — no class
 *  - Windows: .os-window[aria-label="<Name>"] — NOT data-app-id
 *  - Close: .os-btn-close  Min: .os-btn-min  Max: .os-btn-max
 *  - Viewport 1280x1080 required — dock sits ~9px below bottom edge,
 *    mousemove to (vw/2, vh-2) reveals it
 *
 * App aria-labels: Calculator, Files, Images, Preferences, Monitor,
 *   Terminal, Editor, MaiStack, MAIS Dashboard, MAIS Audit
 */

// 1280×1080 ensures dock is reachable after mouse reveal
test.use({ viewport: { width: 1280, height: 1080 } });

async function revealDock(page: Page) {
  const vp = page.viewportSize()!;
  await page.mouse.move(vp.width / 2, vp.height - 2);
  await page.waitForTimeout(600);
}

async function launchApp(page: Page, appId: string) {
  await revealDock(page);
  await page.locator(`#os-dock-container [data-app-id="${appId}"]`)
    .first()
    .click({ force: true });
  await page.waitForTimeout(1500);
}

async function closeWindow(page: Page, ariaLabel: string) {
  const win = page.locator(`.os-window[aria-label="${ariaLabel}"]`).first();
  if (await win.count() > 0) {
    await win.locator('.os-btn-close').click({ force: true });
    await page.waitForTimeout(400);
  }
}

test.describe('WebOS Apps Exploration', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
  });

  test('Calculator app exploration', async ({ page }) => {
    await launchApp(page, 'calculator');

    const win = page.locator('.os-window[aria-label="Calculator"]').first();
    await expect(win).toBeVisible({ timeout: 5000 });
    await expect(win).toHaveAttribute('aria-label', 'Calculator');

    await page.screenshot({ path: 'test-results/calculator-exploration.png' });

    await closeWindow(page, 'Calculator');
  });

  test('File Explorer app exploration', async ({ page }) => {
    await launchApp(page, 'file-explorer');

    const win = page.locator('.os-window[aria-label="Files"]').first();
    await expect(win).toBeVisible({ timeout: 5000 });

    const gridView = win.locator('[class*="file-grid"], [class*="file-list"]').first();
    await expect(gridView).toBeVisible({ timeout: 5000 });

    await page.screenshot({ path: 'test-results/file-explorer-exploration.png' });

    await closeWindow(page, 'Files');
  });

  test('Image Viewer app exploration', async ({ page }) => {
    await launchApp(page, 'image-viewer');

    const win = page.locator('.os-window[aria-label="Images"]').first();
    await expect(win).toBeVisible({ timeout: 5000 });

    await page.screenshot({ path: 'test-results/image-viewer-exploration.png' });

    await closeWindow(page, 'Images');
  });

  test('MAIS Audit app exploration', async ({ page }) => {
    await launchApp(page, 'mais-audit');

    const win = page.locator('.os-window[aria-label="MAIS Audit"]').first();
    await expect(win).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(2000);

    const text = await win.textContent();
    expect((text ?? '').trim().length).toBeGreaterThan(10);

    await page.screenshot({ path: 'test-results/mais-audit-exploration.png' });

    await closeWindow(page, 'MAIS Audit');
  });

  test('MAIS Dashboard app exploration', async ({ page }) => {
    await launchApp(page, 'mais-dashboard');

    const win = page.locator('.os-window[aria-label="MAIS Dashboard"]').first();
    await expect(win).toBeVisible({ timeout: 8000 });
    await page.waitForTimeout(2000);

    const tabs = win.locator('[role="tab"], .tab, .nav-tab, button[class*="tab"]');
    const tabCount = await tabs.count();
    expect(tabCount).toBeGreaterThan(0);

    await page.screenshot({ path: 'test-results/mais-dashboard-exploration.png' });

    await closeWindow(page, 'MAIS Dashboard');
  });

  test('MaiStack app exploration', async ({ page }) => {
    await launchApp(page, 'maistack');
    await page.waitForTimeout(500);

    const win = page.locator('.os-window[aria-label="MaiStack"]').first();
    await expect(win).toBeVisible({ timeout: 5000 });

    const chatInput = page.locator(
      '.input-bar-textarea, textarea[placeholder*="MaiStack" i], textarea[placeholder*="Ask" i]'
    ).first();
    await expect(chatInput).toBeVisible({ timeout: 5000 });

    await page.screenshot({ path: 'test-results/maistack-exploration.png' });

    await closeWindow(page, 'MaiStack');
  });

  test('Preferences app exploration', async ({ page }) => {
    await launchApp(page, 'preferences');

    const win = page.locator('.os-window[aria-label="Preferences"]').first();
    await expect(win).toBeVisible({ timeout: 5000 });

    await page.screenshot({ path: 'test-results/preferences-exploration.png' });

    await closeWindow(page, 'Preferences');
  });

  test('System Monitor app exploration', async ({ page }) => {
    await launchApp(page, 'system-monitor');
    await page.waitForTimeout(2000);

    const win = page.locator('.os-window[aria-label="Monitor"]').first();
    await expect(win).toBeVisible({ timeout: 5000 });

    const cpuRing = win.locator('.cpu-ring, svg circle').first();
    await expect(cpuRing).toBeVisible({ timeout: 5000 });

    await page.screenshot({ path: 'test-results/system-monitor-exploration.png' });

    await closeWindow(page, 'Monitor');
  });

  test('Terminal app exploration', async ({ page }) => {
    await launchApp(page, 'terminal');
    await page.waitForTimeout(2000);

    const win = page.locator('.os-window[aria-label="Terminal"]').first();
    await expect(win).toBeVisible({ timeout: 5000 });

    const terminal = win.locator('.xterm, .xterm-screen, canvas').first();
    await expect(terminal).toBeVisible({ timeout: 5000 });

    await page.screenshot({ path: 'test-results/terminal-exploration.png' });

    await closeWindow(page, 'Terminal');
  });

  test('Text Editor app exploration', async ({ page }) => {
    await launchApp(page, 'text-editor');

    const win = page.locator('.os-window[aria-label="Editor"]').first();
    await expect(win).toBeVisible({ timeout: 5000 });

    const textarea = win.locator('textarea').first();
    await expect(textarea).toBeVisible({ timeout: 3000 });

    await page.screenshot({ path: 'test-results/text-editor-exploration.png' });

    await closeWindow(page, 'Editor');
  });
});
