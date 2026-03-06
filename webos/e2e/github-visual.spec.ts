import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

// ============================================================
// Phase 4 — GitHub Panel Visual Captures
// Systematic screenshots of all states, tabs, and viewports.
// Saved to: webos/e2e/screenshots/
// ============================================================

test.use({ viewport: { width: 1440, height: 900 } });

const BOOT_WAIT = 2000;
const TAB_WAIT  = 2500;
const BASE_URL  = '/';
const OUTDIR    = 'e2e/screenshots';

const GITHUB_SUB_TABS = [
  { id: 'ci',         label: 'CI' },
  { id: 'issues',     label: 'Issues' },
  { id: 'prs',        label: 'PRs' },
  { id: 'branches',   label: 'Branches' },
  { id: 'milestones', label: 'Milestones' },
  { id: 'dora',       label: 'DORA' },
  { id: 'velocity',   label: 'Velocity' },
  { id: 'analytics',  label: 'Analytics' },
];

test.beforeAll(() => {
  fs.mkdirSync(OUTDIR, { recursive: true });
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
async function revealDock(page: Parameters<typeof test>[0]): Promise<void> {
  const viewport = page.viewportSize()!;
  await page.mouse.move(viewport.width / 2, viewport.height - 2);
  await page.waitForTimeout(400);
}

async function openApp(page: Parameters<typeof test>[0], appId: string): Promise<void> {
  await revealDock(page);
  const icon = page.locator(`#os-dock-container [data-app-id="${appId}"]`);
  await expect(icon).toBeVisible();
  await icon.click({ force: true });
  await page.waitForTimeout(800);
}

async function openGithubPanel(page: Parameters<typeof test>[0]): Promise<void> {
  await page.goto(BASE_URL);
  await page.waitForTimeout(BOOT_WAIT);
  await openApp(page, 'mais-dashboard');
  await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
  await page.waitForSelector('.github-panel', { timeout: 8000 });
  await page.waitForTimeout(800);
}

async function shot(
  page: Parameters<typeof test>[0],
  name: string,
  clip?: { x: number; y: number; width: number; height: number }
): Promise<void> {
  const dest = path.join(OUTDIR, `${name}.png`);
  await page.screenshot({ path: dest, fullPage: false, ...(clip ? { clip } : {}) });
}

// ---------------------------------------------------------------------------
// V-01: Full viewport 1440x900
// ---------------------------------------------------------------------------
test('V-01 full viewport GitHub panel 1440x900', async ({ page }) => {
  await openGithubPanel(page);
  await page.waitForTimeout(TAB_WAIT);
  await shot(page, 'visual-01-full-viewport-1440');
});

// ---------------------------------------------------------------------------
// V-02: Panel header (icon + title + sub-tab bar)
// ---------------------------------------------------------------------------
test('V-02 panel header with icon title and sub-tab bar', async ({ page }) => {
  await openGithubPanel(page);

  const header = page.locator('.github-panel .panel-header');
  await expect(header).toBeVisible();
  const box = await header.boundingBox();
  if (box) {
    await shot(page, 'visual-02-panel-header', {
      x: Math.max(0, box.x),
      y: Math.max(0, box.y),
      width: box.width,
      height: box.height,
    });
  } else {
    await shot(page, 'visual-02-panel-header');
  }
});

// ---------------------------------------------------------------------------
// V-03: Sub-tab bar at 900px viewport (narrow)
// ---------------------------------------------------------------------------
test('V-03 sub-tab bar at narrow 900px viewport', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto(BASE_URL);
  await page.waitForTimeout(BOOT_WAIT);
  await openApp(page, 'mais-dashboard');
  await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
  await page.waitForSelector('.github-panel', { timeout: 8000 });
  await page.waitForTimeout(600);

  const subTabs = page.locator('.github-panel .sub-tabs');
  await expect(subTabs).toBeVisible();
  const box = await subTabs.boundingBox();
  if (box) {
    await shot(page, 'visual-03-subtab-bar-900w', {
      x: Math.max(0, box.x),
      y: Math.max(0, box.y),
      width: box.width,
      height: box.height + 4,
    });
  } else {
    await shot(page, 'visual-03-subtab-bar-900w');
  }
});

// ---------------------------------------------------------------------------
// V-04-08: Table sub-tabs (CI, Issues, PRs, Branches, Milestones)
// ---------------------------------------------------------------------------
const TABLE_TABS = [
  { id: 'ci',         label: 'CI',         shotId: 'visual-04-table-ci' },
  { id: 'issues',     label: 'Issues',     shotId: 'visual-05-table-issues' },
  { id: 'prs',        label: 'PRs',        shotId: 'visual-06-table-prs' },
  { id: 'branches',   label: 'Branches',   shotId: 'visual-07-table-branches' },
  { id: 'milestones', label: 'Milestones', shotId: 'visual-08-table-milestones' },
];

for (const tab of TABLE_TABS) {
  test(`${tab.shotId} ${tab.label} table with all columns visible`, async ({ page }) => {
    await openGithubPanel(page);

    // CI is default, others require click
    if (tab.id !== 'ci') {
      await page.locator('.github-panel .sub-tab', { hasText: tab.label }).click();
    }
    await page.waitForTimeout(TAB_WAIT);

    // Screenshot full panel with table
    await shot(page, tab.shotId);

    // Verify the panel body has content
    const panelBody = page.locator('.github-panel .panel-body');
    await expect(panelBody).toBeVisible();
  });
}

// ---------------------------------------------------------------------------
// V-09-11: Card sub-tabs (DORA, Velocity, Analytics)
// ---------------------------------------------------------------------------
const CARD_TABS = [
  { label: 'DORA',      shotId: 'visual-09-card-dora' },
  { label: 'Velocity',  shotId: 'visual-10-card-velocity' },
  { label: 'Analytics', shotId: 'visual-11-card-analytics' },
];

for (const tab of CARD_TABS) {
  test(`${tab.shotId} ${tab.label} card view`, async ({ page }) => {
    await openGithubPanel(page);
    await page.locator('.github-panel .sub-tab', { hasText: tab.label }).click();
    await page.waitForTimeout(TAB_WAIT);

    await shot(page, tab.shotId);

    const panelBody = page.locator('.github-panel .panel-body');
    await expect(panelBody).toBeVisible();
  });
}

// ---------------------------------------------------------------------------
// V-12: Config-notice state (via route.fulfill mock)
// ---------------------------------------------------------------------------
test('V-12 config-notice state via mocked 503 on CI endpoint', async ({ page }) => {
  // Mock CI endpoint to return not-configured
  await page.route('/api/github/ci', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: false, configured: false, error: 'GitHub token not configured' }),
    });
  });

  await openGithubPanel(page);
  await page.waitForTimeout(TAB_WAIT);

  // CI should show config-notice
  const configNotice = page.locator('.config-notice');
  const isVisible = await configNotice.isVisible().catch(() => false);

  // Screenshot regardless — captures actual rendered state
  await shot(page, 'visual-12-config-notice-mock');

  if (isVisible) {
    const box = await configNotice.boundingBox();
    if (box) {
      await shot(page, 'visual-12-config-notice-zoom', {
        x: Math.max(0, box.x - 8),
        y: Math.max(0, box.y - 8),
        width: box.width + 16,
        height: box.height + 16,
      });
    }
  }
});

// ---------------------------------------------------------------------------
// V-13: Error state via mocked error response
// ---------------------------------------------------------------------------
test('V-13 error state via mocked API error on issues endpoint', async ({ page }) => {
  // Mock issues endpoint to return error
  await page.route('/api/github/issues', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: false, configured: true, error: 'API rate limit exceeded' }),
    });
  });

  await openGithubPanel(page);
  await page.locator('.github-panel .sub-tab', { hasText: 'Issues' }).click();
  await page.waitForTimeout(TAB_WAIT);

  await shot(page, 'visual-13-error-state-mock');

  // Check if error-state is visible and clip it
  const errorState = page.locator('.error-state');
  const isVisible = await errorState.isVisible().catch(() => false);
  if (isVisible) {
    const box = await errorState.boundingBox();
    if (box) {
      await shot(page, 'visual-13-error-state-zoom', {
        x: Math.max(0, box.x - 8),
        y: Math.max(0, box.y - 8),
        width: box.width + 16,
        height: box.height + 16,
      });
    }
  }
});

// ---------------------------------------------------------------------------
// V-14: Empty state via mocked empty array
// ---------------------------------------------------------------------------
test('V-14 empty state via mocked empty array on PRs endpoint', async ({ page }) => {
  // Mock PRs endpoint to return empty array
  await page.route('/api/github/prs', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  await openGithubPanel(page);
  await page.locator('.github-panel .sub-tab', { hasText: 'PRs' }).click();
  await page.waitForTimeout(TAB_WAIT);

  await shot(page, 'visual-14-empty-state-mock');

  const emptyState = page.locator('.empty-state');
  const isVisible = await emptyState.isVisible().catch(() => false);
  if (isVisible) {
    const box = await emptyState.boundingBox();
    if (box) {
      await shot(page, 'visual-14-empty-state-zoom', {
        x: Math.max(0, box.x - 8),
        y: Math.max(0, box.y - 8),
        width: box.width + 16,
        height: box.height + 16,
      });
    }
  }
});

// ---------------------------------------------------------------------------
// V-15: Issue modal open
// ---------------------------------------------------------------------------
test('V-15 issue modal open with all form fields', async ({ page }) => {
  await openGithubPanel(page);
  await page.locator('.github-panel .sub-tab', { hasText: 'Issues' }).click();
  await page.waitForTimeout(TAB_WAIT);

  const btn = page.locator('.btn-new-issue');
  await expect(btn).toBeVisible({ timeout: 6000 });
  await btn.click();
  await page.waitForSelector('.modal-card', { timeout: 5000 });
  await page.waitForTimeout(300);

  await shot(page, 'visual-15-issue-modal-open');

  // Also clip modal card for clean close-up
  const modalCard = page.locator('.modal-card');
  const box = await modalCard.boundingBox();
  if (box) {
    const vp = page.viewportSize()!;
    await shot(page, 'visual-15-issue-modal-card-zoom', {
      x: Math.max(0, box.x - 16),
      y: Math.max(0, box.y - 16),
      width: Math.min(box.width + 32, vp.width),
      height: Math.min(box.height + 32, vp.height),
    });
  }
});

// ---------------------------------------------------------------------------
// V-16: Light mode view
// ---------------------------------------------------------------------------
test('V-16 light mode GitHub panel', async ({ page }) => {
  await openGithubPanel(page);

  // Switch to light mode via JS
  await page.evaluate(() => {
    document.querySelectorAll('[data-theme]').forEach((el) => el.setAttribute('data-theme', 'light'));
  });
  await page.waitForTimeout(400);
  await page.waitForTimeout(TAB_WAIT);

  await shot(page, 'visual-16-light-mode');
});

// ---------------------------------------------------------------------------
// V-17: Latest-badge row (CI with data)
// ---------------------------------------------------------------------------
test('V-17 latest-badge row when CI data is available', async ({ page }) => {
  // Mock CI to return a fake run
  await page.route('/api/github/ci', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          id: 1001,
          name: 'CI Pipeline',
          head_branch: 'main',
          status: 'completed',
          conclusion: 'success',
          created_at: new Date().toISOString(),
          html_url: 'https://github.com/example/repo/actions/runs/1001',
        },
      ]),
    });
  });

  await openGithubPanel(page);
  await page.waitForTimeout(TAB_WAIT);

  await shot(page, 'visual-17-latest-badge-row');

  // Also try to clip the badge row if it rendered
  const badgeRow = page.locator('.latest-badge-row');
  const isVisible = await badgeRow.isVisible().catch(() => false);
  if (isVisible) {
    const box = await badgeRow.boundingBox();
    if (box) {
      await shot(page, 'visual-17-badge-row-zoom', {
        x: Math.max(0, box.x - 8),
        y: Math.max(0, box.y - 8),
        width: box.width + 16,
        height: box.height + 16,
      });
    }
  }
});

// ---------------------------------------------------------------------------
// V-18: Rerun button with failed run (mocked)
// ---------------------------------------------------------------------------
test('V-18 rerun button visible for failed run via mock', async ({ page }) => {
  // Mock CI to return a failed run
  await page.route('/api/github/ci', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          id: 9001,
          name: 'Test Suite',
          head_branch: 'feature/dashboard',
          status: 'completed',
          conclusion: 'failure',
          created_at: new Date().toISOString(),
          html_url: 'https://github.com/example/repo/actions/runs/9001',
        },
      ]),
    });
  });

  await openGithubPanel(page);
  await page.waitForTimeout(TAB_WAIT);

  await shot(page, 'visual-18-rerun-button-failed');

  const rerunBtn = page.locator('.btn-rerun').first();
  const btnVisible = await rerunBtn.isVisible().catch(() => false);
  if (btnVisible) {
    const box = await rerunBtn.boundingBox();
    if (box) {
      await shot(page, 'visual-18-rerun-button-zoom', {
        x: Math.max(0, box.x - 20),
        y: Math.max(0, box.y - 8),
        width: box.width + 40,
        height: box.height + 16,
      });
    }
  }
});
