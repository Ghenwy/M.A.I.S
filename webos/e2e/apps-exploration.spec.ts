// @vitest-environment node
import { test, expect } from '@playwright/test';

/**
 * WebOS Apps Comprehensive Exploration
 * MAIS+ Playwright - Full App Coverage Analysis
 *
 * Goal: Launch all 10 apps, verify functionality, capture evidence
 * Strategy: Single test per app with multiple checks
 */

test.describe('WebOS Apps Exploration', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    // Wait for boot sequence
    await page.waitForTimeout(3000);
  });

  test('Calculator app exploration', async ({ page }) => {
    // Launch calculator
    await page.locator('.dock-icon[data-app-id="calculator"]').click();
    await page.waitForTimeout(1500);

    // Verify window opened
    const window = page.locator('.window[data-app-id="calculator"]').first();
    await expect(window).toBeVisible();

    // Verify focused
    await expect(window).toHaveAttribute('data-focused', 'true');

    // Screenshot
    await page.screenshot({
      path: 'test-results/calculator-exploration.png'
    });

    // Close
    await window.locator('.window-close-button').click();
    await page.waitForTimeout(500);
  });

  test('File Explorer app exploration', async ({ page }) => {
    await page.locator('.dock-icon[data-app-id="file-explorer"]').click();
    await page.waitForTimeout(1500);

    const window = page.locator('.window[data-app-id="file-explorer"]').first();
    await expect(window).toBeVisible();

    // Check for grid view
    const gridView = window.locator('.file-grid, .file-list').first();
    await expect(gridView).toBeVisible();

    await page.screenshot({
      path: 'test-results/file-explorer-exploration.png'
    });

    await window.locator('.window-close-button').click();
    await page.waitForTimeout(500);
  });

  test('Image Viewer app exploration', async ({ page }) => {
    await page.locator('.dock-icon[data-app-id="image-viewer"]').click();
    await page.waitForTimeout(1500);

    const window = page.locator('.window[data-app-id="image-viewer"]').first();
    await expect(window).toBeVisible();

    await page.screenshot({
      path: 'test-results/image-viewer-exploration.png'
    });

    await window.locator('.window-close-button').click();
    await page.waitForTimeout(500);
  });

  test('MAIS Audit app exploration', async ({ page }) => {
    await page.locator('.dock-icon[data-app-id="mais-audit"]').click();
    await page.waitForTimeout(2000); // Audit takes longer to load

    const window = page.locator('.window[data-app-id="mais-audit"]').first();
    await expect(window).toBeVisible();

    // Check for health score
    const healthScore = window.locator('[data-testid="health-score"], .health-score').first();
    await expect(healthScore).toBeVisible({ timeout: 5000 });

    await page.screenshot({
      path: 'test-results/mais-audit-exploration.png'
    });

    await window.locator('.window-close-button').click();
    await page.waitForTimeout(500);
  });

  test('MAIS Dashboard app exploration', async ({ page }) => {
    await page.locator('.dock-icon[data-app-id="mais-dashboard"]').click();
    await page.waitForTimeout(2000);

    const window = page.locator('.window[data-app-id="mais-dashboard"]').first();
    await expect(window).toBeVisible();

    // Check for tabs
    const tabs = window.locator('.tab, [role="tab"]');
    const tabCount = await tabs.count();
    expect(tabCount).toBeGreaterThan(0);

    await page.screenshot({
      path: 'test-results/mais-dashboard-exploration.png'
    });

    await window.locator('.window-close-button').click();
    await page.waitForTimeout(500);
  });

  test('MaiStack app exploration', async ({ page }) => {
    await page.locator('.dock-icon[data-app-id="maistack"]').click();
    await page.waitForTimeout(2000);

    const window = page.locator('.window[data-app-id="maistack"]').first();
    await expect(window).toBeVisible();

    // Check for chat input
    const chatInput = window.locator('textarea[placeholder*="message"], .chat-input').first();
    await expect(chatInput).toBeVisible({ timeout: 5000 });

    await page.screenshot({
      path: 'test-results/maistack-exploration.png'
    });

    await window.locator('.window-close-button').click();
    await page.waitForTimeout(500);
  });

  test('Preferences app exploration', async ({ page }) => {
    await page.locator('.dock-icon[data-app-id="preferences"]').click();
    await page.waitForTimeout(1500);

    const window = page.locator('.window[data-app-id="preferences"]').first();
    await expect(window).toBeVisible();

    // Check for theme toggle
    const themeToggle = window.locator('[data-testid="theme-toggle"], .theme-toggle').first();
    await expect(themeToggle).toBeVisible();

    await page.screenshot({
      path: 'test-results/preferences-exploration.png'
    });

    await window.locator('.window-close-button').click();
    await page.waitForTimeout(500);
  });

  test('System Monitor app exploration', async ({ page }) => {
    await page.locator('.dock-icon[data-app-id="system-monitor"]').click();
    await page.waitForTimeout(2000); // Metrics take time to load

    const window = page.locator('.window[data-app-id="system-monitor"]').first();
    await expect(window).toBeVisible();

    // Check for CPU ring
    const cpuRing = window.locator('.cpu-ring, [data-testid="cpu-ring"]').first();
    await expect(cpuRing).toBeVisible({ timeout: 5000 });

    await page.screenshot({
      path: 'test-results/system-monitor-exploration.png'
    });

    await window.locator('.window-close-button').click();
    await page.waitForTimeout(500);
  });

  test('Terminal app exploration', async ({ page }) => {
    await page.locator('.dock-icon[data-app-id="terminal"]').click();
    await page.waitForTimeout(2000); // WS connection takes time

    const window = page.locator('.window[data-app-id="terminal"]').first();
    await expect(window).toBeVisible();

    // Check for terminal canvas/div
    const terminal = window.locator('.xterm canvas, .terminal').first();
    await expect(terminal).toBeVisible({ timeout: 5000 });

    await page.screenshot({
      path: 'test-results/terminal-exploration.png'
    });

    await window.locator('.window-close-button').click();
    await page.waitForTimeout(500);
  });

  test('Text Editor app exploration', async ({ page }) => {
    await page.locator('.dock-icon[data-app-id="text-editor"]').click();
    await page.waitForTimeout(1500);

    const window = page.locator('.window[data-app-id="text-editor"]').first();
    await expect(window).toBeVisible();

    // Check for textarea
    const textarea = window.locator('textarea').first();
    await expect(textarea).toBeVisible();

    await page.screenshot({
      path: 'test-results/text-editor-exploration.png'
    });

    await window.locator('.window-close-button').click();
    await page.waitForTimeout(500);
  });
});
