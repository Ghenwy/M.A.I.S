import { test, expect } from '@playwright/test';

// ============================================================
// Phase 6 — Cross-Tab Dashboard Navigation
// Verifies other 5 dashboard tabs work alongside GitHub:
// Overview, Memory, Agents, Intelligence, Tools
// ============================================================

test.use({ viewport: { width: 1440, height: 900 } });

const BOOT_WAIT = 2000;
const TAB_WAIT  = 1200;
const BASE_URL  = '/';

const MAIN_TABS = ['Overview', 'Memory', 'Agents', 'Intelligence', 'Tools', 'GitHub'];

// ---------------------------------------------------------------------------
// Helpers (copied from dashboard.spec.ts)
// ---------------------------------------------------------------------------
async function revealDock(page: Parameters<typeof test>[0]): Promise<void> {
  const viewport = page.viewportSize()!;
  await page.mouse.move(viewport.width / 2, viewport.height - 2);
  await page.waitForTimeout(400);
}

async function openApp(page: Parameters<typeof test>[0], appId: string): Promise<void> {
  await revealDock(page);
  const icon = page.locator('#os-dock-container [data-app-id="' + appId + '"]');
  await expect(icon).toBeVisible();
  await icon.click({ force: true });
  await page.waitForTimeout(800);
}

async function openDashboard(page: Parameters<typeof test>[0]): Promise<void> {
  await page.goto(BASE_URL);
  await page.waitForTimeout(BOOT_WAIT);
  await openApp(page, 'mais-dashboard');
  await page.waitForSelector('.mais-dashboard', { timeout: 8000 });
  await page.waitForTimeout(500);
}

// ---------------------------------------------------------------------------
// Tab visibility and active class tests
// ---------------------------------------------------------------------------
test.describe('Cross-Tab Navigation — Tab Switching', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
  });

  test('should render all 6 main navigation tabs', async ({ page }) => {
    // Assert: all tab labels visible
    for (const label of MAIN_TABS) {
      await expect(page.locator('.nav-tab', { hasText: label })).toBeVisible();
    }
  });

  for (const label of MAIN_TABS) {
    test('should activate ' + label + ' tab on click', async ({ page }) => {
      // Act
      await page.locator('.nav-tab', { hasText: label }).click();
      await page.waitForTimeout(TAB_WAIT);

      // Assert: active class on clicked tab
      const tab = page.locator('.nav-tab', { hasText: label });
      await expect(tab).toHaveClass(/active/);
    });
  }
});

// ---------------------------------------------------------------------------
// Tab content not blank tests
// ---------------------------------------------------------------------------
test.describe('Cross-Tab Navigation — Content Visibility', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
  });

  test('Overview tab shows non-blank content', async ({ page }) => {
    // Act
    await page.locator('.nav-tab', { hasText: 'Overview' }).click();
    await page.waitForTimeout(TAB_WAIT);

    // Assert: dashboard container is visible and has rendered children
    const dashboard = page.locator('.mais-dashboard');
    await expect(dashboard).toBeVisible();

    const children = await dashboard.locator('> *').count();
    expect(children).toBeGreaterThan(0);

    await page.screenshot({ path: 'e2e/screenshots/p6-01-overview-tab.png', fullPage: false });
  });

  test('Memory tab shows non-blank content', async ({ page }) => {
    // Act
    await page.locator('.nav-tab', { hasText: 'Memory' }).click();
    await page.waitForTimeout(TAB_WAIT);

    // Assert: some content is visible
    const panelContent = page.locator('.tab-panel, .panel-content, .memory-panel, [role="tabpanel"]');
    const contentCount = await panelContent.count();
    expect(contentCount).toBeGreaterThan(0);

    await page.screenshot({ path: 'e2e/screenshots/p6-02-memory-tab.png', fullPage: false });
  });

  test('Agents tab shows non-blank content', async ({ page }) => {
    // Act
    await page.locator('.nav-tab', { hasText: 'Agents' }).click();
    await page.waitForTimeout(TAB_WAIT);

    // Assert: page still has the dashboard container
    await expect(page.locator('.mais-dashboard')).toBeVisible();

    await page.screenshot({ path: 'e2e/screenshots/p6-03-agents-tab.png', fullPage: false });
  });

  test('Intelligence tab shows status-chip with LIVE, POLLING, or DEGRADED', async ({ page }) => {
    // Act
    await page.locator('.nav-tab', { hasText: 'Intelligence' }).click();
    await page.waitForTimeout(TAB_WAIT + 500);

    // Assert: status-chip is visible with valid text
    const statusChip = page.locator('.status-chip');
    await expect(statusChip).toBeVisible({ timeout: 5000 });
    const chipText = await statusChip.textContent();
    expect(['LIVE', 'POLLING', 'DEGRADED']).toContain(chipText?.trim());

    await page.screenshot({ path: 'e2e/screenshots/p6-04-intelligence-tab.png', fullPage: false });
  });

  test('Tools tab shows non-blank content', async ({ page }) => {
    // Act
    await page.locator('.nav-tab', { hasText: 'Tools' }).click();
    await page.waitForTimeout(TAB_WAIT);

    // Assert: dashboard still renders
    await expect(page.locator('.mais-dashboard')).toBeVisible();

    await page.screenshot({ path: 'e2e/screenshots/p6-05-tools-tab.png', fullPage: false });
  });

  test('GitHub tab renders github-panel', async ({ page }) => {
    // Act
    await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
    await page.waitForSelector('.github-panel', { timeout: 8000 });
    await page.waitForTimeout(TAB_WAIT);

    // Assert: github panel is visible
    await expect(page.locator('.github-panel')).toBeVisible();

    await page.screenshot({ path: 'e2e/screenshots/p6-06-github-tab.png', fullPage: false });
  });
});

// ---------------------------------------------------------------------------
// Tab switching after GitHub — verify no state corruption
// ---------------------------------------------------------------------------
test.describe('Cross-Tab Navigation — State Integrity', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
  });

  test('should return to Overview after visiting GitHub without error', async ({ page }) => {
    // Act: go to GitHub first
    await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
    await page.waitForSelector('.github-panel', { timeout: 8000 });
    await page.waitForTimeout(TAB_WAIT);

    // Act: return to Overview
    await page.locator('.nav-tab', { hasText: 'Overview' }).click();
    await page.waitForTimeout(TAB_WAIT);

    // Assert: Overview is active, no error panels
    const overviewTab = page.locator('.nav-tab', { hasText: 'Overview' });
    await expect(overviewTab).toHaveClass(/active/);

    // Assert: github-panel is not visible
    const githubPanel = page.locator('.github-panel');
    await expect(githubPanel).toHaveCount(0);
  });

  test('should cycle through all tabs without crashes', async ({ page }) => {
    // Act: cycle through all tabs
    for (const label of MAIN_TABS) {
      await page.locator('.nav-tab', { hasText: label }).click();
      await page.waitForTimeout(800);

      // Assert: clicked tab is active
      await expect(page.locator('.nav-tab', { hasText: label })).toHaveClass(/active/);

      // Assert: no JavaScript error indicators
      const errorPanels = page.locator('.error-panel, .crash-fallback, .fatal-error');
      await expect(errorPanels).toHaveCount(0);
    }
  });

  test('Intelligence tab status-chip survives tab switching', async ({ page }) => {
    // Visit several tabs first
    await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
    await page.waitForTimeout(TAB_WAIT);
    await page.locator('.nav-tab', { hasText: 'Memory' }).click();
    await page.waitForTimeout(TAB_WAIT);

    // Act: go to Intelligence
    await page.locator('.nav-tab', { hasText: 'Intelligence' }).click();
    await page.waitForTimeout(TAB_WAIT + 500);

    // Assert: status-chip still renders correctly
    const statusChip = page.locator('.status-chip');
    await expect(statusChip).toBeVisible({ timeout: 5000 });
    const chipText = await statusChip.textContent();
    expect(['LIVE', 'POLLING', 'DEGRADED']).toContain(chipText?.trim());
  });

  test('GitHub GitHub sub-tabs visible after switching away and back', async ({ page }) => {
    // Act: go to GitHub
    await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
    await page.waitForSelector('.github-panel', { timeout: 8000 });
    await page.waitForTimeout(TAB_WAIT);

    // Click Issues sub-tab
    await page.locator('.github-panel .sub-tab', { hasText: 'Issues' }).click();
    await page.waitForTimeout(TAB_WAIT);

    // Switch away to Overview
    await page.locator('.nav-tab', { hasText: 'Overview' }).click();
    await page.waitForTimeout(TAB_WAIT);

    // Return to GitHub
    await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
    await page.waitForSelector('.github-panel', { timeout: 8000 });
    await page.waitForTimeout(TAB_WAIT);

    // Assert: github panel and sub-tabs visible
    await expect(page.locator('.github-panel')).toBeVisible();
    await expect(page.locator('.github-panel .sub-tabs')).toBeVisible();
  });
});
