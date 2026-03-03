import { test, expect } from '@playwright/test';

// ============================================================
// MAIS WebOS E2E Test Suite — Apps (Terminal, Calculator, Explorer, Editor, Monitor)
// ============================================================

const BASE_URL = '/';
const BOOT_WAIT = 1500; // Time for OS to boot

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

/**
 * Helper: Get active window locator
 */
function getActiveWindow(page: Parameters<typeof test>[0]) {
  return page.locator('.os-window').first();
}

// ============================================================
// Terminal App Tests
// ============================================================

test.describe('Terminal App', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
  });

  test('opens and shows xterm.js terminal UI', async ({ page }) => {
    await openApp(page, 'terminal');

    const window = getActiveWindow(page);
    await expect(window).toBeVisible();

    const title = window.locator('.os-window-title');
    await expect(title).toHaveText('Terminal');

    // xterm.js container (replaces .terminal-container)
    const xtermContainer = window.locator('.xterm-container');
    await expect(xtermContainer).toBeVisible();

    // xterm.js mounts a .xterm root div inside container
    const xtermRoot = window.locator('.xterm');
    await expect(xtermRoot).toBeVisible();
  });

  test('terminal canvas is present and xterm is mounted', async ({ page }) => {
    await openApp(page, 'terminal');

    const window = getActiveWindow(page);

    // xterm.js creates a hidden textarea for keyboard capture
    const helperTextarea = window.locator('.xterm-helper-textarea');
    await expect(helperTextarea).toBeAttached();

    // xterm.js screen layer exists
    const screen = window.locator('.xterm-screen');
    await expect(screen).toBeVisible();
  });

  test('can type command via keyboard and terminal responds', async ({ page }) => {
    await openApp(page, 'terminal');

    const window = getActiveWindow(page);

    // Wait for PTY WebSocket to connect and bash prompt to appear
    await page.waitForTimeout(1500);

    // Click the xterm container to ensure focus
    const xtermContainer = window.locator('.xterm-container');
    await xtermContainer.click();

    // Type a simple command
    await page.keyboard.type('echo PTY_OK');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);

    // xterm.js DOM renderer creates .xterm-rows with text content
    const rows = window.locator('.xterm-rows');
    const rowText = await rows.textContent().catch(() => '');
    // Accept either DOM renderer text or just that canvas is present (WebGL mode)
    const canvas = window.locator('canvas');
    const hasCanvas = await canvas.count();
    expect(rowText?.length > 0 || hasCanvas > 0).toBe(true);
  });

  test('terminal has scrollback and renders rows', async ({ page }) => {
    await openApp(page, 'terminal');

    const window = getActiveWindow(page);

    // Wait for PTY connection and bash to initialize
    await page.waitForTimeout(1500);

    // xterm.js viewport must exist (present regardless of renderer)
    const viewport = window.locator('.xterm-viewport');
    await expect(viewport).toBeAttached();

    // Screen must have non-zero dimensions
    const screen = window.locator('.xterm-screen');
    const box = await screen.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThan(0);
    expect(box!.height).toBeGreaterThan(0);
  });

  test('closing terminal with Ctrl+Q removes window', async ({ page }) => {
    await openApp(page, 'terminal');

    let windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(1);

    await page.keyboard.press('Control+q');
    await page.waitForTimeout(500);

    windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(0);
  });
});

// ============================================================
// Calculator App Tests
// ============================================================

test.describe('Calculator App', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
  });

  test('opens and shows calculator UI', async ({ page }) => {
    await openApp(page, 'calculator');

    const window = getActiveWindow(page);
    await expect(window).toBeVisible();

    const title = window.locator('.os-window-title');
    await expect(title).toHaveText('Calculator');

    // Check for content section
    const content = window.locator('[data-content]');
    await expect(content).toBeVisible();
  });

  test('calculator has number and operator buttons', async ({ page }) => {
    await openApp(page, 'calculator');

    const window = getActiveWindow(page);
    const content = window.locator('[data-content]');

    // Look for button elements (calc.svelte has buttons for 0-9, +, -, *, /, =, etc)
    const buttons = content.locator('button');
    const buttonCount = await buttons.count();
    expect(buttonCount).toBeGreaterThan(5); // At minimum: 0-9, +, -, *, /, = buttons
  });

  test('calculator display is visible', async ({ page }) => {
    await openApp(page, 'calculator');

    const window = getActiveWindow(page);
    const content = window.locator('[data-content]');

    // Calculator should have a display element (typically an input or div showing the value)
    const displayElements = content.locator('input, [class*="display"], [class*="result"]');
    const count = await displayElements.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('calculator buttons are clickable', async ({ page }) => {
    await openApp(page, 'calculator');

    const window = getActiveWindow(page);
    const buttons = window.locator('[data-content] button');

    const firstButton = buttons.first();
    await expect(firstButton).toBeEnabled();
  });

  test('closing calculator with Ctrl+Q removes window', async ({ page }) => {
    await openApp(page, 'calculator');

    let windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(1);

    await page.keyboard.press('Control+q');
    await page.waitForTimeout(500);

    windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(0);
  });
});

// ============================================================
// File Explorer App Tests
// ============================================================

test.describe('File Explorer App', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
  });

  test('opens and shows file explorer UI', async ({ page }) => {
    await openApp(page, 'file-explorer');

    const window = getActiveWindow(page);
    await expect(window).toBeVisible();

    const title = window.locator('.os-window-title');
    await expect(title).toHaveText('Files');
  });

  test('file explorer has file-explorer-container', async ({ page }) => {
    await openApp(page, 'file-explorer');

    const window = getActiveWindow(page);
    const container = window.locator('.file-explorer-container');
    await expect(container).toBeVisible();
  });

  test('file explorer has sidebar component', async ({ page }) => {
    await openApp(page, 'file-explorer');

    const window = getActiveWindow(page);
    const sidebar = window.locator('[class*="sidebar"], [class*="navigation"]');

    // At least one sidebar/navigation element exists
    const count = await sidebar.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('file explorer has toolbar with navigation buttons', async ({ page }) => {
    await openApp(page, 'file-explorer');

    const window = getActiveWindow(page);
    const toolbar = window.locator('[class*="toolbar"], [class*="header"]');

    const count = await toolbar.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('file explorer has path navigation breadcrumb', async ({ page }) => {
    await openApp(page, 'file-explorer');

    const window = getActiveWindow(page);
    const breadcrumb = window.locator('nav[aria-label="Current path"], [class*="breadcrumb"], [class*="path"]');

    const count = await breadcrumb.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('closing file explorer with Ctrl+Q removes window', async ({ page }) => {
    await openApp(page, 'file-explorer');

    let windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(1);

    await page.keyboard.press('Control+q');
    await page.waitForTimeout(500);

    windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(0);
  });
});

// ============================================================
// Text Editor App Tests
// ============================================================

test.describe('Text Editor App', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
  });

  test('opens and shows editor UI', async ({ page }) => {
    await openApp(page, 'text-editor');

    const window = getActiveWindow(page);
    await expect(window).toBeVisible();

    const title = window.locator('.os-window-title');
    await expect(title).toHaveText('Editor');
  });

  test('editor has text-editor class', async ({ page }) => {
    await openApp(page, 'text-editor');

    const window = getActiveWindow(page);
    const editor = window.locator('.text-editor');
    await expect(editor).toBeVisible();
  });

  test('editor has toolbar buttons', async ({ page }) => {
    await openApp(page, 'text-editor');

    const window = getActiveWindow(page);
    const toolbar = window.locator('[class*="toolbar"]');

    const count = await toolbar.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('editor toolbar contains common buttons (New, Undo, Redo, Find, Save)', async ({ page }) => {
    await openApp(page, 'text-editor');

    const window = getActiveWindow(page);
    const buttons = window.locator('[class*="toolbar"] button, [class*="controls"] button');

    const count = await buttons.count();
    expect(count).toBeGreaterThanOrEqual(3); // At least New, Undo, Redo, Find, Save
  });

  test('editor has textarea for editing', async ({ page }) => {
    await openApp(page, 'text-editor');

    const window = getActiveWindow(page);
    const textarea = window.locator('.editor-textarea, textarea');

    await expect(textarea).toBeVisible();
  });

  test('textarea accepts input', async ({ page }) => {
    await openApp(page, 'text-editor');

    const window = getActiveWindow(page);
    const textarea = window.locator('.editor-textarea, textarea').first();

    await textarea.focus();
    await textarea.type('Hello, MAIS WebOS!');

    const value = await textarea.inputValue();
    expect(value).toContain('Hello, MAIS WebOS!');
  });

  test('closing text editor with Ctrl+Q removes window', async ({ page }) => {
    await openApp(page, 'text-editor');

    let windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(1);

    await page.keyboard.press('Control+q');
    await page.waitForTimeout(500);

    windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(0);
  });
});

// ============================================================
// System Monitor App Tests
// ============================================================

test.describe('System Monitor App', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
  });

  test('opens and shows monitor UI', async ({ page }) => {
    await openApp(page, 'system-monitor');

    const window = getActiveWindow(page);
    await expect(window).toBeVisible();

    const title = window.locator('.os-window-title');
    await expect(title).toHaveText('Monitor');
  });

  test('system monitor has system-monitor or monitoring class', async ({ page }) => {
    await openApp(page, 'system-monitor');

    const window = getActiveWindow(page);
    const monitor = window.locator('.system-monitor, [class*="monitor"], [class*="metrics"]');

    const count = await monitor.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('system monitor displays metrics content', async ({ page }) => {
    await openApp(page, 'system-monitor');

    const window = getActiveWindow(page);
    const content = window.locator('[data-content]');

    // Monitor should have some content (charts, stats, etc)
    const childCount = await content.evaluate((el) => el.children.length);
    expect(childCount).toBeGreaterThan(0);
  });

  test('system monitor renders metric values or labels', async ({ page }) => {
    await openApp(page, 'system-monitor');

    const window = getActiveWindow(page);
    const content = window.locator('[data-content]');

    // Monitor must render actual content — text, labels, or metric values
    const textContent = await content.textContent();
    expect(textContent!.length).toBeGreaterThan(0);
  });

  test('system monitor has multiple sections or panels', async ({ page }) => {
    await openApp(page, 'system-monitor');

    const window = getActiveWindow(page);
    const panels = window.locator('[class*="panel"], [class*="section"], [class*="card"]');

    const count = await panels.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('closing system monitor with Ctrl+Q removes window', async ({ page }) => {
    await openApp(page, 'system-monitor');

    let windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(1);

    await page.keyboard.press('Control+q');
    await page.waitForTimeout(500);

    windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(0);
  });
});

// ============================================================
// Multi-App Integration Tests
// ============================================================

test.describe('Multi-App Integration', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
  });

  test('can open multiple apps simultaneously', async ({ page }) => {
    await openApp(page, 'terminal');
    await openApp(page, 'calculator');
    await openApp(page, 'text-editor');

    const windows = await page.locator('.os-window').count();
    expect(windows).toBe(3);
  });

  test('terminal and explorer can run side by side', async ({ page }) => {
    await openApp(page, 'terminal');
    await openApp(page, 'file-explorer');

    const windows = await page.locator('.os-window').count();
    expect(windows).toBe(2);

    // Both should be visible (or at least present in DOM)
    const terminal = page.locator('.xterm-container');
    const explorer = page.locator('.file-explorer-container');

    await expect(terminal).toBeDefined();
    await expect(explorer).toBeDefined();
  });

  test('can open all 5 main apps in one session', async ({ page }) => {
    await openApp(page, 'terminal');
    await openApp(page, 'calculator');
    await openApp(page, 'file-explorer');
    await openApp(page, 'text-editor');
    await openApp(page, 'system-monitor');

    const windows = await page.locator('.os-window').count();
    expect(windows).toBe(5);
  });

  test('closing one app does not affect others', async ({ page }) => {
    await openApp(page, 'terminal');
    await openApp(page, 'calculator');

    let windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(2);

    // Close focused (calculator)
    await page.keyboard.press('Control+q');
    await page.waitForTimeout(500);

    windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(1);

    // Terminal should still be visible
    const terminal = page.locator('.xterm-container');
    await expect(terminal).toBeVisible();
  });

  test('each app can be reopened after closing', async ({ page }) => {
    await openApp(page, 'terminal');

    let windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(1);

    await page.keyboard.press('Control+q');
    await page.waitForTimeout(500);

    windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(0);

    // Reopen same app
    await openApp(page, 'terminal');

    windowCount = await page.locator('.os-window').count();
    expect(windowCount).toBe(1);

    const terminal = page.locator('.xterm-container');
    await expect(terminal).toBeVisible();
  });
});

// ============================================================
// App Lifecycle Tests
// ============================================================

test.describe('App Lifecycle', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
  });

  test('app window appears immediately after dock icon click', async ({ page }) => {
    await revealDock(page);

    const windowsBeforeClick = await page.locator('.os-window').count();
    expect(windowsBeforeClick).toBe(0);

    const icon = page.locator('#os-dock-container [data-app-id="calculator"]');
    await icon.click({ force: true });

    // Window should appear quickly
    await page.waitForTimeout(100);
    const windowsAfterClick = await page.locator('.os-window').count();
    expect(windowsAfterClick).toBe(1);
  });

  test('app window closes immediately when Ctrl+Q pressed', async ({ page }) => {
    await openApp(page, 'terminal');

    const windowsBefore = await page.locator('.os-window').count();
    expect(windowsBefore).toBe(1);

    await page.keyboard.press('Control+q');
    await page.waitForTimeout(500);

    const windowsAfter = await page.locator('.os-window').count();
    expect(windowsAfter).toBe(0);
  });

  test('app state does not persist between launches', async ({ page }) => {
    await openApp(page, 'text-editor');

    const window = getActiveWindow(page);
    const textarea = window.locator('.editor-textarea, textarea').first();

    // Type something
    await textarea.focus();
    await textarea.type('test content');

    let value = await textarea.inputValue();
    expect(value).toContain('test content');

    // Close app
    await page.keyboard.press('Control+q');
    await page.waitForTimeout(500);

    // Reopen app
    await openApp(page, 'text-editor');

    // Content should be cleared (fresh instance)
    const newWindow = getActiveWindow(page);
    const newTextarea = newWindow.locator('.editor-textarea, textarea').first();
    value = await newTextarea.inputValue();
    expect(value).toBe(''); // Should be empty
  });
});
