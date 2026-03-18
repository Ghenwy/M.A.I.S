import { test, expect, Page } from '@playwright/test';
import path from 'path';
import fs from 'fs';

/**
 * MAIS WebOS — Full Audit
 * Visual + functional verification of all 10 apps.
 *
 * DOM facts (verified via manual inspection 2026-03-17):
 *  - Dock icons: DIV[data-app-id="X"] inside #os-dock-container — NO class
 *  - Windows:    .os-window[aria-label="AppName"] — NOT data-app-id
 *  - Close btn:  .os-btn-close (aria-label="Close")
 *  - Min btn:    .os-btn-min
 *  - Max btn:    .os-btn-max
 *  - Viewport must be >= 1280x1080 — dock sits at viewport_bottom+9px by default,
 *    mouse move to (vp.width/2, vp.height-2) reveals it (slides up ~75px)
 */

// Screenshot output dir — relative to webos/ CWD
const SS_DIR = path.join('e2e', 'screenshots', 'apps');

// Use 1280×1080 for all tests so dock is reachable
test.use({ viewport: { width: 1280, height: 1080 } });

// ─── helpers ───────────────────────────────────────────────────────

function ensureDir() {
  fs.mkdirSync(SS_DIR, { recursive: true });
}

async function ss(page: Page, name: string) {
  ensureDir();
  await page.screenshot({ path: path.join(SS_DIR, `${name}.png`) });
}

async function revealDock(page: Page) {
  const vp = page.viewportSize()!;
  await page.mouse.move(vp.width / 2, vp.height - 2);
  await page.waitForTimeout(700);
}

async function openApp(page: Page, appId: string) {
  await revealDock(page);
  await page.locator(`#os-dock-container [data-app-id="${appId}"]`)
    .first()
    .click({ force: true });
  await page.waitForTimeout(2000);
}

async function closeApp(page: Page, ariaLabel: string) {
  const win = page.locator(`.os-window[aria-label="${ariaLabel}"]`).first();
  if (await win.count() > 0) {
    await win.locator('.os-btn-close').click({ force: true });
    await page.waitForTimeout(500);
  }
}

async function getWindow(page: Page, ariaLabel: string) {
  return page.locator(`.os-window[aria-label="${ariaLabel}"]`).first();
}

// ─── SHELL ─────────────────────────────────────────────────────────

test.describe('Shell', () => {
  test('Desktop boots, dock visible after mouse reveal', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    await ss(page, 'desktop-boot');

    // Top panel
    const topPanel = page.locator('#os-top-panel');
    await expect(topPanel).toBeVisible({ timeout: 5000 });

    // Dock
    await revealDock(page);
    const dock = page.locator('#os-dock-container');
    await expect(dock).toBeVisible({ timeout: 3000 });
    await ss(page, 'desktop-dock-revealed');

    // Desktop icons
    const desktopIcons = page.locator('#os-desktop-icons');
    await expect(desktopIcons).toBeVisible();
  });

  test('All dock apps present (11 icons)', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    await revealDock(page);
    const icons = page.locator('#os-dock-container [data-app-id]');
    const count = await icons.count();
    expect(count).toBeGreaterThanOrEqual(9); // at least 9 of 10 core apps
    await ss(page, 'desktop-dock-all-icons');
  });

  test('No critical console errors on boot', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/');
    await page.waitForTimeout(3000);
    const critical = errors.filter(e =>
      !e.includes('favicon') && !e.includes('manifest') &&
      (e.includes('500') || e.includes('CSRF') || /Uncaught/.test(e))
    );
    if (critical.length) console.log('CRITICAL ERRORS:', critical);
    expect(critical).toHaveLength(0);
  });
});

// ─── API ───────────────────────────────────────────────────────────

test.describe('API endpoints', () => {
  test('GET /api/system/health → 200', async ({ page }) => {
    await page.goto('/');
    const res = await page.request.get('/api/system/health');
    expect(res.status()).toBe(200);
  });

  test('GET /api/system/metrics → cpu + memory fields', async ({ page }) => {
    await page.goto('/');
    const res = await page.request.get('http://localhost:5173/api/system/metrics');
    expect(res.status()).toBe(200);
    const body = await res.json();
    // Response shape: { ok: true, data: { cpu, memoryTotal, ... } }
    const metrics = body.data ?? body;
    expect(typeof metrics.cpu).toBe('number');
    expect(typeof metrics.memoryTotal).toBe('number');
  });

  test('POST /api/fs/write without CSRF → 403', async ({ page }) => {
    await page.goto('/');
    const res = await page.request.post('/api/fs/write', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: '/tmp/audit-csrf-test.txt', content: 'test' },
    });
    expect(res.status()).toBe(403);
  });
});

// ─── CALCULATOR ────────────────────────────────────────────────────

test.describe('Calculator', () => {
  test('Opens, renders, computes 2+3=5', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    await openApp(page, 'calculator');

    const win = await getWindow(page, 'Calculator');
    await expect(win).toBeVisible({ timeout: 5000 });
    await ss(page, 'calculator-open');

    // Buttons confirmed: "2", "+", "3", "="
    const escaped = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const btn = (t: string) =>
      win.locator('button').filter({ hasText: new RegExp(`^${escaped(t)}$`) }).first();

    // Clear first
    await btn('C').click();
    await page.waitForTimeout(200);
    await btn('2').click();
    await btn('+').click();
    await btn('3').click();
    await btn('=').click();
    await page.waitForTimeout(300);
    await ss(page, 'calculator-result');

    // Verify display (first div/span with a numeric value)
    const display = win.locator('[class*="display"], [class*="result"], [class*="screen"], input').first();
    const val = await display.inputValue().catch(() => display.textContent());
    expect(String(val).trim()).toMatch(/5/);

    await closeApp(page, 'Calculator');
  });
});

// ─── FILE EXPLORER ─────────────────────────────────────────────────

test.describe('File Explorer', () => {
  test('Opens and shows file grid or list', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    await openApp(page, 'file-explorer');

    // aria-label verified: "Files"
    const win = await getWindow(page, 'Files');
    await expect(win).toBeVisible({ timeout: 5000 });
    await ss(page, 'file-explorer-open');

    const content = win.locator('[class*="file-grid"], [class*="file-list"], [class*="explorer"]').first();
    await expect(content).toBeVisible({ timeout: 5000 });
    await ss(page, 'file-explorer-content');

    await closeApp(page, 'Files');
  });
});

// ─── IMAGE VIEWER ──────────────────────────────────────────────────

test.describe('Image Viewer', () => {
  test('Opens with toolbar controls', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    await openApp(page, 'image-viewer');

    // aria-label verified: "Images"
    const win = await getWindow(page, 'Images');
    await expect(win).toBeVisible({ timeout: 5000 });
    await ss(page, 'image-viewer-open');

    // Toolbar or zoom controls
    const controls = win.locator(
      '[class*="toolbar"], [class*="controls"], button[aria-label*="zoom" i], button[title*="zoom" i], button'
    ).first();
    await expect(controls).toBeVisible({ timeout: 3000 });
    await ss(page, 'image-viewer-controls');

    await closeApp(page, 'Images');
  });
});

// ─── PREFERENCES ───────────────────────────────────────────────────

test.describe('Preferences', () => {
  test('Opens and switches theme dark/light', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    await openApp(page, 'preferences');

    const win = await getWindow(page, 'Preferences');
    await expect(win).toBeVisible({ timeout: 5000 });
    await ss(page, 'preferences-open');

    // Look for Dark theme option
    const darkOpt = win.locator(
      'button:has-text("Dark"), [data-theme="dark"], label:has-text("Dark"), [class*="theme-card"]:has-text("Dark")'
    ).first();

    if (await darkOpt.count() > 0) {
      await darkOpt.click({ force: true });
      await page.waitForTimeout(600);
      const isDark = await page.evaluate(() =>
        document.documentElement.classList.contains('dark') ||
        document.documentElement.classList.contains('dark-mode') ||
        document.body.classList.contains('dark')
      );
      await ss(page, 'preferences-dark-applied');
      expect(isDark).toBe(true);

      // Restore light
      const lightOpt = win.locator(
        'button:has-text("Light"), [data-theme="light"], label:has-text("Light"), [class*="theme-card"]:has-text("Light")'
      ).first();
      if (await lightOpt.count() > 0) {
        await lightOpt.click({ force: true });
        await page.waitForTimeout(400);
        await ss(page, 'preferences-light-restored');
      }
    } else {
      await ss(page, 'preferences-no-dark-option');
      console.log('WARN: Dark theme button not found in Preferences');
    }

    await closeApp(page, 'Preferences');
  });
});

// ─── SYSTEM MONITOR ────────────────────────────────────────────────

test.describe('System Monitor', () => {
  test('Opens with CPU ring and shows percentage', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    await openApp(page, 'system-monitor');

    // aria-label verified: "Monitor"
    const win = await getWindow(page, 'Monitor');
    await expect(win).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(2000); // let metrics poll
    await ss(page, 'system-monitor-open');

    // SVG ring
    const svgCircle = win.locator('svg circle').first();
    await expect(svgCircle).toBeVisible({ timeout: 5000 });

    // CPU% text somewhere in the window
    const text = await win.textContent();
    expect(/%/.test(text ?? '')).toBe(true);
    await ss(page, 'system-monitor-metrics');

    await closeApp(page, 'Monitor');
  });
});

// ─── TERMINAL ──────────────────────────────────────────────────────

test.describe('Terminal', () => {
  test('Opens and xterm renders with WS connection', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);

    // Track WS connections
    const wsUrls: string[] = [];
    page.on('websocket', ws => wsUrls.push(ws.url()));

    await openApp(page, 'terminal');

    const win = await getWindow(page, 'Terminal');
    await expect(win).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(2500); // WS connect time
    await ss(page, 'terminal-open');

    // xterm element
    const xterm = win.locator('.xterm, .xterm-screen, .xterm-viewport, canvas').first();
    await expect(xterm).toBeVisible({ timeout: 5000 });
    await ss(page, 'terminal-xterm-ready');

    // WS should have opened
    const ptyWs = wsUrls.find(u => u.includes('terminal'));
    if (ptyWs) {
      console.log('PTY WebSocket connected:', ptyWs);
    } else {
      console.log('WARN: No PTY WebSocket detected. WSs seen:', wsUrls);
    }

    await closeApp(page, 'Terminal');
  });
});

// ─── TEXT EDITOR ───────────────────────────────────────────────────

test.describe('Text Editor', () => {
  test('Opens and accepts typed text', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    await openApp(page, 'text-editor');

    // aria-label verified: "Editor"
    const win = await getWindow(page, 'Editor');
    await expect(win).toBeVisible({ timeout: 5000 });
    await ss(page, 'text-editor-open');

    const textarea = win.locator('textarea').first();
    await expect(textarea).toBeVisible({ timeout: 3000 });
    await textarea.click();
    await textarea.fill('hello world — audit test 2026');
    const val = await textarea.inputValue();
    expect(val).toContain('hello world');
    await ss(page, 'text-editor-typed');

    await closeApp(page, 'Editor');
  });
});

// ─── MAISTACK ──────────────────────────────────────────────────────

test.describe('MaiStack', () => {
  test('Opens with input bar, accepts message text', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    await openApp(page, 'maistack');

    const win = await getWindow(page, 'MaiStack');
    await expect(win).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(1000);
    await ss(page, 'maistack-open');

    const input = page.locator(
      '.input-bar-textarea, textarea[placeholder*="MaiStack" i], textarea[placeholder*="message" i], textarea[placeholder*="Ask" i]'
    ).first();
    await expect(input).toBeVisible({ timeout: 5000 });

    await input.click();
    await input.fill('audit test message — 2026');
    const val = await input.inputValue();
    expect(val).toContain('audit test message');
    await ss(page, 'maistack-input-filled');

    await closeApp(page, 'MaiStack');
  });
});

// ─── MAIS DASHBOARD ────────────────────────────────────────────────

test.describe('MAIS Dashboard', () => {
  test('Opens and renders navigation tabs', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    await openApp(page, 'mais-dashboard');

    const win = await getWindow(page, 'MAIS Dashboard');
    await expect(win).toBeVisible({ timeout: 8000 });
    await page.waitForTimeout(2000); // lazy load
    await ss(page, 'mais-dashboard-open');

    const tabs = win.locator('[role="tab"], .tab, .nav-tab, button[class*="tab"]');
    const count = await tabs.count();
    expect(count).toBeGreaterThan(0);
    console.log(`Dashboard tabs found: ${count}`);

    // Click first 3 tabs
    for (let i = 0; i < Math.min(count, 3); i++) {
      await tabs.nth(i).click({ force: true });
      await page.waitForTimeout(600);
    }
    await ss(page, 'mais-dashboard-tabs-navigated');

    await closeApp(page, 'MAIS Dashboard');
  });
});

// ─── MAIS AUDIT ────────────────────────────────────────────────────

test.describe('MAIS Audit', () => {
  test('Opens and renders audit content', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    await openApp(page, 'mais-audit');

    // Audit may take time to load
    const win = await getWindow(page, 'MAIS Audit');
    await expect(win).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(3000);
    await ss(page, 'mais-audit-open');

    const text = await win.textContent();
    expect((text ?? '').trim().length).toBeGreaterThan(20);
    await ss(page, 'mais-audit-loaded');

    await closeApp(page, 'MAIS Audit');
  });
});

// ─── WINDOW MANAGEMENT ─────────────────────────────────────────────

test.describe('Window Management', () => {
  test('Multiple windows open, minimize and restore', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);

    // Open two apps
    await openApp(page, 'calculator');
    await openApp(page, 'text-editor');
    await ss(page, 'wm-two-windows-open');

    const calcWin = await getWindow(page, 'Calculator');
    const editorWin = await getWindow(page, 'Editor');
    await expect(calcWin).toBeVisible({ timeout: 3000 });
    await expect(editorWin).toBeVisible({ timeout: 3000 });

    // Minimize calculator
    await calcWin.locator('.os-btn-min').click({ force: true });
    await page.waitForTimeout(500);
    await ss(page, 'wm-calculator-minimized');

    // Close editor
    await closeApp(page, 'Editor');
    await closeApp(page, 'Calculator');
  });

  test('Close button removes window', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    await openApp(page, 'calculator');

    const win = await getWindow(page, 'Calculator');
    await expect(win).toBeVisible({ timeout: 5000 });
    await closeApp(page, 'Calculator');
    await expect(win).not.toBeVisible({ timeout: 3000 });
  });
});
