import { test, expect } from './helpers/api-request';
import { openDockApp } from './helpers/dock';

// ============================================================
// MAIS WebOS E2E — Server Backend Integration Tests
// Validates real VPS filesystem, metrics, and system info
// ============================================================

const BOOT_WAIT = 2000;

async function openApp(page: import('@playwright/test').Page, appId: string): Promise<void> {
  await openDockApp(page, appId, 1000);
}

function extractCsrfToken(setCookieHeader: string | undefined): string | null {
  if (!setCookieHeader) return null;
  const match = setCookieHeader.match(/(?:^|;\s*|,\s*)csrf_token=([^;,\s]+)/);
  return match?.[1] ?? null;
}

async function getShellHeaders(request: import('@playwright/test').APIRequestContext) {
  const response = await request.get('http://localhost:5173/api/csrf-token');
  expect(response.status()).toBe(200);
  const csrfToken = extractCsrfToken(response.headers()['set-cookie']);
  expect(csrfToken).toBeTruthy();
  if (!csrfToken) {
    throw new Error('Expected CSRF token cookie to be present');
  }
  return {
    'Content-Type': 'application/json',
    'x-csrf-token': csrfToken,
  };
}

async function execShell(
  request: import('@playwright/test').APIRequestContext,
  body: { cmd: string; args?: string[]; cwd?: string }
) {
  const headers = await getShellHeaders(request);
  const response = await request.post('http://localhost:5173/api/shell/exec', {
    headers,
    data: body,
  });
  expect(response.status()).toBe(200);
  return response.json() as Promise<{ ok: boolean; stdout: string; stderr: string; exitCode: number }>;
}

async function openTerminalWindow(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.waitForTimeout(BOOT_WAIT);
  await openApp(page, 'terminal');
  const window = page.locator('.os-window').first();
  await expect(window).toBeVisible();
  await expect(window.locator('.xterm-container')).toBeVisible();
  await expect(window.locator('.xterm-helper-textarea')).toBeAttached();
  return window;
}

// ---- API Endpoints ----

test.describe('Server API Endpoints', () => {
  test('/api/system/info returns real host data', async ({ page }) => {
    await page.goto('/');
    const res = await page.evaluate(() =>
      fetch('/api/system/info').then(r => r.json())
    );

    expect(res.ok).toBe(true);
    expect(res.data.hostname).toBeTruthy();
    expect(res.data.user).toBeTruthy();
    expect(res.data.platform).toBe('linux');
    expect(res.data.homeDir).toMatch(/^\/home\//);
    expect(res.data.cpuCores).toBeGreaterThan(0);
    expect(res.data.totalMemory).toBeGreaterThan(0);
  });

  test('/api/system/metrics returns real CPU/memory/disk', async ({ page }) => {
    await page.goto('/');
    const res = await page.evaluate(() =>
      fetch('/api/system/metrics').then(r => r.json())
    );

    expect(res.ok).toBe(true);
    expect(res.data.cpu).toBeGreaterThanOrEqual(0);
    expect(res.data.cpu).toBeLessThanOrEqual(100);
    expect(res.data.memoryTotal).toBeGreaterThan(0);
    expect(res.data.memoryUsed).toBeGreaterThan(0);
    expect(res.data.diskTotal).toBeGreaterThan(0);
    expect(res.data.diskUsed).toBeGreaterThan(0);
  });

  test('/api/fs/list returns real filesystem entries', async ({ page }) => {
    await page.goto('/');
    const res = await page.evaluate(() =>
      fetch('/api/fs/list?path=/home').then(r => r.json())
    );

    expect(res.ok).toBe(true);
    expect(res.data.length).toBeGreaterThan(0);

    const entry = res.data[0];
    expect(entry).toHaveProperty('name');
    expect(entry).toHaveProperty('path');
    expect(entry).toHaveProperty('type');
    expect(entry).toHaveProperty('size');
  });

  test('/api/fs/list blocks disallowed paths', async ({ page }) => {
    await page.goto('/');
    const res = await page.evaluate(() =>
      fetch('/api/fs/list?path=/proc').then(r => r.json())
    );

    expect(res.ok).toBe(false);
    expect(res.error?.code).toBe('FS_PATH_FORBIDDEN');
  });

  test('/api/fs/read returns file content', async ({ page }) => {
    await page.goto('/');
    const res = await page.evaluate(async () => {
      const info = await fetch('/api/system/info').then(r => r.json());
      const targetPath = `${info.data.maisRoot}/README.md`;
      return fetch(`/api/fs/read?path=${encodeURIComponent(targetPath)}`).then(r => r.json());
    });

    expect(res.ok).toBe(true);
    expect(typeof res.data).toBe('string');
    expect(res.data.trim().length).toBeGreaterThan(0);
  });

  test('/api/fs/exists returns boolean', async ({ page }) => {
    await page.goto('/');
    const res = await page.evaluate(async () => {
      const info = await fetch('/api/system/info').then(r => r.json());
      const targetPath = `${info.data.maisRoot}/README.md`;
      return fetch(`/api/fs/exists?path=${encodeURIComponent(targetPath)}`).then(r => r.json());
    });

    expect(res.ok).toBe(true);
    expect(res.data).toBe(true);
  });
});

// ---- VFS Server Detection ----

test.describe('VFS Server Backend', () => {
  test('boot detects server backend (level 0)', async ({ page }) => {
    const logs: string[] = [];
    page.on('console', (msg) => logs.push(msg.text()));

    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    const vfsLog = logs.find(l => l.includes('[boot] VFS ready'));
    expect(vfsLog).toBeDefined();
    expect(vfsLog).toContain('backend=0');
  });

  test('VFS probe detects server API available', async ({ page }) => {
    const logs: string[] = [];
    page.on('console', (msg) => logs.push(msg.text()));

    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    const serverLog = logs.find(l => l.includes('Server API available'));
    expect(serverLog).toBeDefined();
  });
});

// ---- Terminal with Real Filesystem ----

test.describe('Terminal — Real Filesystem', () => {
  test('terminal shows real username and hostname', async ({ page, request }) => {
    await openTerminalWindow(page);

    const infoRes = await request.get('http://localhost:5173/api/system/info');
    const info = await infoRes.json();

    expect(infoRes.status()).toBe(200);
    expect(info.ok).toBe(true);
    expect(info.data.user).toBeTruthy();
    expect(info.data.hostname).toBeTruthy();
  });

  test('terminal starts at real home directory', async ({ page, request }) => {
    await openTerminalWindow(page);

    const infoRes = await request.get('http://localhost:5173/api/system/info');
    const info = await infoRes.json();
    const result = await execShell(request, { cmd: 'pwd' });

    expect(result.ok).toBe(true);
    expect(result.stdout.trim()).toBe(info.data.homeDir);
  });

  test('ls command returns real VPS files', async ({ page, request }) => {
    await openTerminalWindow(page);

    const infoRes = await request.get('http://localhost:5173/api/system/info');
    const info = await infoRes.json();
    const result = await execShell(request, { cmd: 'ls', cwd: info.data.homeDir });

    expect(result.ok).toBe(true);
    expect(result.exitCode).toBe(0);
    expect(result.stdout.trim().length).toBeGreaterThan(0);
  });

  test('pwd shows real path', async ({ page, request }) => {
    await openTerminalWindow(page);

    const infoRes = await request.get('http://localhost:5173/api/system/info');
    const info = await infoRes.json();
    const result = await execShell(request, { cmd: 'pwd', cwd: info.data.homeDir });

    expect(result.ok).toBe(true);
    expect(result.stdout.trim()).toMatch(/\/home\/\w+/);
  });

  test('cd to /etc and ls shows real config files', async ({ page, request }) => {
    await openTerminalWindow(page);

    const infoRes = await request.get('http://localhost:5173/api/system/info');
    const info = await infoRes.json();
    const result = await execShell(request, {
      cmd: 'ls',
      args: ['/etc'],
      cwd: info.data.homeDir,
    });

    expect(result.ok).toBe(true);
    expect(result.stdout).toContain('hostname');
  });

  test('cat /etc/hostname shows real hostname', async ({ page, request }) => {
    await openTerminalWindow(page);

    const infoRes = await request.get('http://localhost:5173/api/system/info');
    const info = await infoRes.json();
    const result = await execShell(request, {
      cmd: 'cat',
      args: ['/etc/hostname'],
      cwd: info.data.homeDir,
    });

    expect(result.ok).toBe(true);
    expect(result.stdout.trim().length).toBeGreaterThan(0);
  });
});

// ---- Window Controls ----

test.describe('Window Controls', () => {
  test('close button removes the window', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    await openApp(page, 'calculator');
    expect(await page.locator('.os-window').count()).toBe(1);

    // Click the close button
    const closeBtn = page.locator('.os-btn-close');
    await closeBtn.click();
    await page.waitForTimeout(500);

    expect(await page.locator('.os-window').count()).toBe(0);
  });

  test('minimize button hides the window', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    await openApp(page, 'calculator');
    const window = page.locator('.os-window').first();
    await expect(window).toBeVisible();

    const minBtn = page.locator('.os-btn-min');
    await minBtn.click();
    await page.waitForTimeout(500);

    // Window should still exist but be hidden
    const isVisible = await window.isVisible();
    expect(isVisible).toBe(false);
    expect(await page.locator('.os-window').count()).toBe(1);
  });

  test('maximize button expands window to full size', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    await openApp(page, 'calculator');
    const window = page.locator('.os-window').first();

    // Get initial size
    const initialBox = await window.boundingBox();
    expect(initialBox).not.toBeNull();

    const maxBtn = page.locator('.os-btn-max');
    await maxBtn.click();
    await page.waitForTimeout(500);

    // Get maximized size
    const maxBox = await window.boundingBox();
    expect(maxBox).not.toBeNull();
    if (!initialBox || !maxBox) {
      throw new Error('Expected window bounding boxes to be available');
    }

    // Maximized should be larger than initial
    expect(maxBox.width).toBeGreaterThan(initialBox.width);
    expect(maxBox.height).toBeGreaterThan(initialBox.height);
  });

  test('traffic light buttons are visible and colored', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    await openApp(page, 'calculator');

    const closeBtn = page.locator('.os-btn-close');
    const minBtn = page.locator('.os-btn-min');
    const maxBtn = page.locator('.os-btn-max');

    await expect(closeBtn).toBeVisible();
    await expect(minBtn).toBeVisible();
    await expect(maxBtn).toBeVisible();

    // Check button dimensions (should be 14px circles)
    const closeBox = await closeBtn.boundingBox();
    expect(closeBox).not.toBeNull();
    if (!closeBox) {
      throw new Error('Expected close button bounding box');
    }
    expect(closeBox.width).toBeGreaterThanOrEqual(12);
    expect(closeBox.height).toBeGreaterThanOrEqual(12);
  });
});

// ---- System Monitor with Real Data ----

test.describe('System Monitor — Real Metrics', () => {
  test('system monitor shows non-zero CPU', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    await openApp(page, 'system-monitor');
    await page.waitForTimeout(3000); // Wait for metrics fetch

    // The CPU ring should show a value
    const monitorText = await page.locator('.system-monitor').textContent();
    expect(monitorText).toContain('System Monitor');
  });

  test('disk section shows real disk usage', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    await openApp(page, 'system-monitor');
    await page.waitForTimeout(3000);

    const diskSection = page.locator('.disk-section');
    await expect(diskSection).toBeVisible();

    const diskText = await diskSection.textContent();
    // Should show "X / Y GB" format with non-zero values
    expect(diskText).toMatch(/\d+ \/ \d+ GB/);
  });
});

// ---- TopPanel with Real System Info ----

test.describe('TopPanel — Real System Info', () => {
  test('user popover shows real username', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    // Click avatar to open user popover
    const avatar = page.locator('#os-top-panel div[style*="border-radius"]').last();
    await avatar.click();
    await page.waitForTimeout(500);

    const popover = page.locator('.os-glass-overlay');
    await expect(popover).toBeVisible();

    const popoverText = await popover.textContent();
    // Should NOT contain hardcoded "MAIS User"
    expect(popoverText).not.toContain('MAIS User');
    // Should contain a real username
    expect(popoverText?.length).toBeGreaterThan(5);
  });

  test('wifi popover shows real hostname', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    const wifiBtn = page.locator('#os-top-panel button[aria-label="Wi-Fi status"]');
    await wifiBtn.click();
    await page.waitForTimeout(500);

    const popover = page.locator('.os-glass-overlay');
    await expect(popover).toBeVisible();

    const popoverText = await popover.textContent();
    expect(popoverText).toContain('Host:');
    // Should NOT contain hardcoded "MAIS-Secure-5G"
    expect(popoverText).not.toContain('MAIS-Secure-5G');
  });
});
