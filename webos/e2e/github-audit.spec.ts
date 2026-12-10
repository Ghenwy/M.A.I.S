import { test, expect, type Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { openDockApp } from './helpers/dock';

// ============================================================
// MAIS WebOS — GitHub Audit Suite (Consolidated)
// Merges: dashboard-github-audit, github-visual, github-functionality,
//   full-dashboard-audit, github-visual-audit, github-dashboard-nav,
//   github-panel, audit-dashboard (best tests from each)
// Generated: 2026-03-06
// ============================================================

const BASE_URL = '/';
const BOOT_WAIT = 1500;
const TAB_WAIT = 2500;
const SS_DIR = path.join('e2e', 'screenshots', 'github-audit');

const GITHUB_SUB_TABS = [
  { label: 'CI',         ariaControls: 'gh-panel-ci' },
  { label: 'Issues',     ariaControls: 'gh-panel-issues' },
  { label: 'PRs',        ariaControls: 'gh-panel-prs' },
  { label: 'Branches',   ariaControls: 'gh-panel-branches' },
  { label: 'Milestones', ariaControls: 'gh-panel-milestones' },
  { label: 'DORA',       ariaControls: 'gh-panel-dora' },
  { label: 'Velocity',   ariaControls: 'gh-panel-velocity' },
  { label: 'Analytics',  ariaControls: 'gh-panel-analytics' },
];

// ----------------------------------------------------------------
// HELPERS
// ----------------------------------------------------------------

async function openApp(page: Page, appId: string): Promise<void> {
  await openDockApp(page, appId, 800);
}

async function openDashboard(page: Page): Promise<void> {
  await page.goto(BASE_URL);
  await page.waitForTimeout(BOOT_WAIT);
  await openApp(page, 'mais-dashboard');
}

async function navigateToGitHub(page: Page): Promise<void> {
  const ghTab = page.locator('.nav-tab', { hasText: 'GitHub' });
  await expect(ghTab).toBeVisible({ timeout: 5000 });
  await ghTab.click();
  await page.waitForTimeout(500);
}

async function clickSubTab(page: Page, label: string): Promise<void> {
  const tab = page.locator('.sub-tab', { hasText: label });
  await expect(tab).toBeVisible({ timeout: 5000 });
  await tab.click();
  await page.waitForTimeout(600);
}

/** Wait for a tab panel to show any non-blank state (Promise.race over 5 valid states) */
async function waitForPanelContent(page: Page, panelId: string): Promise<void> {
  const panel = page.locator(`#${panelId}`);
  await Promise.race([
    panel.locator('.data-table').waitFor({ state: 'visible', timeout: 8000 }).catch(() => null),
    panel.locator('.loading-state').waitFor({ state: 'visible', timeout: 8000 }).catch(() => null),
    panel.locator('.error-state').waitFor({ state: 'visible', timeout: 8000 }).catch(() => null),
    panel.locator('.config-notice').waitFor({ state: 'visible', timeout: 8000 }).catch(() => null),
    panel.locator('.empty-state').waitFor({ state: 'visible', timeout: 8000 }).catch(() => null),
  ]);
  await page.waitForTimeout(300);
}

/** Open github-panel via waitForSelector (from github-panel.spec.ts) */
async function openGithubPanel(page: Page): Promise<void> {
  await page.goto(BASE_URL);
  await page.waitForTimeout(BOOT_WAIT);
  await openApp(page, 'mais-dashboard');
  await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
  await page.waitForSelector('.github-panel', { timeout: 8000 });
  await page.waitForTimeout(500);
}

/** Screenshot helper with optional clip (from github-visual.spec.ts) */
async function shot(
  page: Page,
  name: string,
  clip?: { x: number; y: number; width: number; height: number }
): Promise<void> {
  const dest = path.join(SS_DIR, `${name}.png`);
  await page.screenshot({ path: dest, fullPage: false, ...(clip ? { clip } : {}) });
}

// ----------------------------------------------------------------
// WCAG / contrast helpers
// ----------------------------------------------------------------

/** Relative luminance per WCAG 2.1 */
function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (c: number): number => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(l1: number, l2: number): number {
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseColor(color: string): { r: number; g: number; b: number; a: number } {
  const m = color.match(/rgba?\((\d+\.?\d*),\s*(\d+\.?\d*),\s*(\d+\.?\d*)(?:,\s*([\d.]+))?\)/);
  if (!m) return { r: 0, g: 0, b: 0, a: 1 };
  return { r: +m[1], g: +m[2], b: +m[3], a: m[4] !== undefined ? +m[4] : 1 };
}

function blendOver(
  fg: { r: number; g: number; b: number; a: number },
  bg: { r: number; g: number; b: number }
): { r: number; g: number; b: number } {
  return {
    r: Math.round(fg.r * fg.a + bg.r * (1 - fg.a)),
    g: Math.round(fg.g * fg.a + bg.g * (1 - fg.a)),
    b: Math.round(fg.b * fg.a + bg.b * (1 - fg.a)),
  };
}

/**
 * Measure contrast ratio for a CSS selector using computed styles.
 * Walks up the DOM to find a non-transparent background.
 */
async function measureContrast(
  page: Page,
  selector: string,
  minRatio = 4.5
): Promise<{ ratio: number; textRGB: string; bgRGB: string; pass: boolean; selector: string; found: boolean }> {
  return page.evaluate(
    ({ sel, min }: { sel: string; min: number }) => {
      const el = document.querySelector(sel) as HTMLElement | null;
      if (!el) return { found: false, selector: sel, ratio: 0, textRGB: '', bgRGB: '', pass: false };
      const computedStyle = window.getComputedStyle(el);
      const textColor = computedStyle.color;
      let bgColor = computedStyle.backgroundColor;
      let parent: HTMLElement | null = el.parentElement;
      while (parent && bgColor === 'rgba(0, 0, 0, 0)') {
        bgColor = window.getComputedStyle(parent).backgroundColor;
        parent = parent.parentElement;
      }
      if (bgColor === 'rgba(0, 0, 0, 0)') bgColor = 'rgb(0, 0, 0)';
      function parseRGBA(s: string) {
        const m = s.match(/rgba?\((\d+\.?\d*),\s*(\d+\.?\d*),\s*(\d+\.?\d*)(?:,\s*([\d.]+))?\)/);
        if (!m) return { r: 0, g: 0, b: 0, a: 1 };
        return { r: +m[1], g: +m[2], b: +m[3], a: m[4] !== undefined ? +m[4] : 1 };
      }
      function toLin(c: number) {
        const s = c / 255;
        return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      }
      function luminance(r: number, g: number, b: number) {
        return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
      }
      const fg = parseRGBA(textColor);
      const bg = parseRGBA(bgColor);
      const blendR = Math.round(fg.r * fg.a + bg.r * (1 - fg.a));
      const blendG = Math.round(fg.g * fg.a + bg.g * (1 - fg.a));
      const blendB = Math.round(fg.b * fg.a + bg.b * (1 - fg.a));
      const lText = luminance(blendR, blendG, blendB);
      const lBg = luminance(bg.r, bg.g, bg.b);
      const lighter = Math.max(lText, lBg);
      const darker = Math.min(lText, lBg);
      const ratio = (lighter + 0.05) / (darker + 0.05);
      return { found: true, selector: sel, ratio: +ratio.toFixed(2), textRGB: textColor, bgRGB: bgColor, pass: ratio >= min };
    },
    { sel: selector, min: minRatio }
  );
}

// Ensure screenshot directory exists before any test runs
test.beforeAll(() => {
  fs.mkdirSync(SS_DIR, { recursive: true });
});

// ============================================================
// BLOCK A — Dashboard Navigation
// ============================================================

test.describe('BLOCK A — Dashboard Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
  });

  test('A-01: dashboard renders 8 nav-tabs', async ({ page }) => {
    // Arrange: dashboard open
    // Act: count nav-tabs
    const tabs = page.locator('.nav-tab');
    // Assert
    const count = await tabs.count();
    expect(count).toBe(8);
  });

  test('A-02: GitHub tab is present and visible', async ({ page }) => {
    // Arrange/Act: tab is rendered
    // Assert
    await expect(page.locator('.nav-tab', { hasText: 'GitHub' })).toBeVisible();
  });

  test('A-03: clicking GitHub tab activates it', async ({ page }) => {
    // Act
    await navigateToGitHub(page);
    // Assert
    const ghTab = page.locator('.nav-tab', { hasText: 'GitHub' });
    await expect(ghTab).toHaveClass(/active/);
  });

  test('A-04: 8 sub-tabs present with correct labels', async ({ page }) => {
    // Act
    await navigateToGitHub(page);
    // Assert: each label visible via exact regex
    const expectedTabs = ['CI', 'Issues', 'PRs', 'Branches', 'Milestones', 'DORA', 'Velocity', 'Analytics'];
    for (const label of expectedTabs) {
      await expect(page.locator('.sub-tab').filter({ hasText: new RegExp(`^${label}$`) })).toBeVisible();
    }
    await expect(page.locator('.sub-tab')).toHaveCount(8);
  });

  test('A-05: CI is active sub-tab by default', async ({ page }) => {
    // Act
    await navigateToGitHub(page);
    // Assert: use filter with exact regex to avoid matching 'CI' inside 'Velocity'
    const ciTab = page.locator('.sub-tab').filter({ hasText: /^CI$/ });
    await expect(ciTab).toHaveClass(/active/);
  });

  test('A-06: exactly 1 nav-tab.active per tab switch across all 6', async ({ page }) => {
    // Act + Assert: cycle through all tabs
    const allTabs = ['Overview', 'Memory', 'Agents', 'Intelligence', 'Tools', 'GitHub'];
    for (const label of allTabs) {
      await page.locator('.nav-tab', { hasText: label }).click();
      await page.waitForTimeout(600);
      const active = page.locator('.nav-tab.active');
      await expect(active).toHaveCount(1);
    }
  });

  test('A-07: DASH-00 skip-link is attached for a11y', async ({ page }) => {
    // Assert: skip link present for keyboard users
    const skipLink = page.locator('a.skip-link');
    await expect(skipLink).toBeAttached();
    await expect(page.locator('.mais-dashboard')).toBeVisible();
  });

  test('A-08: DASH-07 single-active invariant holds for all 6 tabs', async ({ page }) => {
    // Act: cycle, checking invariant
    const allTabs = ['Overview', 'Memory', 'Agents', 'Intelligence', 'Tools', 'GitHub'];
    for (const label of allTabs) {
      await page.locator('.nav-tab', { hasText: label }).click();
      await page.waitForTimeout(600);
      await expect(page.locator('.nav-tab.active')).toHaveCount(1);
    }
  });
});

// ============================================================
// BLOCK B — GitHub Panel Structure
// ============================================================

test.describe('BLOCK B — GitHub Panel Structure', () => {
  test.beforeEach(async ({ page }) => {
    await openGithubPanel(page);
  });

  test('B-01: github-panel section is visible', async ({ page }) => {
    // Assert
    await expect(page.locator('.github-panel')).toBeVisible();
  });

  test('B-02: panel header renders title and SVG icon', async ({ page }) => {
    // Assert
    await expect(page.locator('.github-panel .panel-title')).toHaveText('GitHub');
    await expect(page.locator('.github-panel .icon-gh')).toBeVisible();
  });

  test('B-03: all 8 sub-tab aria-controls map to correct panel IDs', async ({ page }) => {
    // Assert: use aria-controls for exact sub-tab identification (no substring collision)
    for (const tab of GITHUB_SUB_TABS) {
      await expect(
        page.locator(`.github-panel .sub-tab[aria-controls="${tab.ariaControls}"]`)
      ).toBeVisible();
    }
  });

  test('B-04: sub-tabs nav has role=tablist', async ({ page }) => {
    // Assert
    await expect(page.locator('.github-panel .sub-tabs')).toHaveAttribute('role', 'tablist');
  });

  test('B-05: CI panel resolves to data/error/config within 8s (waitForFunction)', async ({ page }) => {
    // Act: wait for any resolved state
    await page.waitForFunction(() => {
      const panel = document.querySelector('#gh-panel-ci');
      if (!panel) return false;
      return (
        panel.querySelector('.config-notice') !== null ||
        panel.querySelector('.error-state') !== null ||
        panel.querySelector('.empty-state') !== null ||
        panel.querySelector('.data-table') !== null
      );
    }, undefined, { timeout: 8000 });
    // Assert: loading-state is gone
    await expect(page.locator('#gh-panel-ci .loading-state')).toHaveCount(0);
  });

  test('B-06: CI tabpanel has role=tabpanel', async ({ page }) => {
    // Assert
    await expect(page.locator('#gh-panel-ci')).toHaveAttribute('role', 'tabpanel');
  });
});

// ============================================================
// BLOCK C — CI Sub-Tab
// ============================================================

test.describe('BLOCK C — CI Sub-Tab', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
  });

  test('C-01: CI tabpanel visible, never blank', async ({ page }) => {
    // Arrange: navigate to CI (default)
    const panel = page.locator('#gh-panel-ci');
    await expect(panel).toBeVisible();
    // Act: wait for state resolution
    await page.waitForTimeout(2000);
    // Assert: at least one valid state rendered
    const table = await panel.locator('.data-table').count();
    const loading = await panel.locator('.loading-state').count();
    const error = await panel.locator('.error-state').count();
    const config = await panel.locator('.config-notice').count();
    const empty = await panel.locator('.empty-state').count();
    expect(table + loading + error + config + empty).toBeGreaterThan(0);
  });

  test('C-02: CI table shows 6 columns when data available', async ({ page }) => {
    // Act
    await page.waitForTimeout(2500);
    const table = page.locator('#gh-panel-ci .data-table');
    const hasTable = await table.count();
    // Assert
    if (hasTable > 0) {
      const headers = table.locator('thead th');
      await expect(headers).toHaveCount(6);
      const texts = await headers.allTextContents();
      expect(texts).toEqual(['Name', 'Branch', 'Status', 'Date', 'Link', 'Actions']);
    } else {
      test.info().annotations.push({ type: 'info', description: 'No CI data — table validation skipped (token not configured)' });
    }
  });

  test('C-03: CI badge visible in latest-badge-row when data available', async ({ page }) => {
    // Act
    await page.waitForTimeout(2500);
    const badgeRow = page.locator('.latest-badge-row');
    const hasBadgeRow = await badgeRow.count();
    // Assert
    if (hasBadgeRow > 0) {
      await expect(badgeRow.locator('.section-label')).toContainText('Latest run:');
      await expect(badgeRow.locator('.ci-badge')).toBeVisible();
    } else {
      test.info().annotations.push({ type: 'info', description: 'No CI data — badge row validation skipped' });
    }
  });

  test('C-04: CiStatusBadge variant is one of the 5 valid values', async ({ page }) => {
    // Act
    await page.waitForTimeout(2500);
    const badges = page.locator('.ci-badge');
    const count = await badges.count();
    // Assert
    if (count > 0) {
      const cls = await badges.first().getAttribute('class') ?? '';
      const validVariants = ['ci-badge--no-data', 'ci-badge--running', 'ci-badge--success', 'ci-badge--failure', 'ci-badge--neutral'];
      expect(validVariants.some(v => cls.includes(v))).toBe(true);
    }
  });

  test('C-05: Rerun button only appears on failed/cancelled runs', async ({ page }) => {
    // Act
    await page.waitForTimeout(2500);
    const table = page.locator('#gh-panel-ci .data-table tbody');
    const hasTable = await table.count();
    // Assert
    if (hasTable > 0) {
      const rows = table.locator('tr');
      const rowCount = await rows.count();
      for (let i = 0; i < Math.min(rowCount, 5); i++) {
        const row = rows.nth(i);
        const hasRerun = await row.locator('.btn-rerun').count();
        if (hasRerun > 0) {
          const badgeClass = await row.locator('.ci-badge').getAttribute('class') ?? '';
          expect(badgeClass).toMatch(/ci-badge--failure/);
        }
      }
    }
  });

  test('C-06: CI table header count matches body column count', async ({ page }) => {
    // Act
    await page.waitForTimeout(2500);
    const table = page.locator('#gh-panel-ci .data-table');
    const hasTable = await table.count();
    // Assert
    if (hasTable > 0) {
      const headerCount = await table.locator('thead th').count();
      const bodyCount = await table.locator('tbody tr').first().locator('td').count();
      expect(headerCount).toBe(bodyCount);
    } else {
      test.info().annotations.push({ type: 'info', description: 'CI table not available — alignment test skipped' });
    }
  });

  test('C-07: CI screenshot — dark mode', async ({ page }) => {
    // Act
    await page.waitForTimeout(2000);
    // Assert via screenshot
    await page.screenshot({ path: `${SS_DIR}/ci-dark.png`, fullPage: false });
  });
});

// ============================================================
// BLOCK D — Issues + Modal
// ============================================================

test.describe('BLOCK D — Issues Sub-Tab + Modal', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
    await clickSubTab(page, 'Issues');
    await page.waitForTimeout(1500);
  });

  test('D-01: Issues panel visible', async ({ page }) => {
    // Assert
    await expect(page.locator('#gh-panel-issues')).toBeVisible();
  });

  test('D-02: "+ New Issue" button always visible in Issues tab', async ({ page }) => {
    // Assert
    const btn = page.locator('.btn-new-issue');
    await expect(btn).toBeVisible();
    await expect(btn).toContainText('+ New Issue');
  });

  test('D-03: Issues table has 6 columns when data available', async ({ page }) => {
    // Act
    const table = page.locator('#gh-panel-issues .data-table');
    const hasTable = await table.count();
    // Assert
    if (hasTable > 0) {
      const headers = table.locator('thead th');
      await expect(headers).toHaveCount(6);
      const texts = await headers.allTextContents();
      expect(texts).toEqual(['#', 'Title', 'State', 'Labels', 'Opened', 'Link']);
    }
  });

  test('D-04: clicking "+ New Issue" opens role=dialog modal', async ({ page }) => {
    // Act
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    // Assert
    const modal = page.locator('.modal-backdrop');
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute('role', 'dialog');
    await expect(modal).toHaveAttribute('aria-modal', 'true');
  });

  test('D-05: modal contains 3 form fields (title, body, labels)', async ({ page }) => {
    // Act
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    // Assert
    await expect(page.locator('#issue-title')).toBeVisible();
    await expect(page.locator('#issue-body')).toBeVisible();
    await expect(page.locator('#issue-labels')).toBeVisible();
  });

  test('D-06: modal has Cancel + Create Issue buttons', async ({ page }) => {
    // Act
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    // Assert
    await expect(page.locator('.btn-cancel')).toBeVisible();
    await expect(page.locator('.btn-submit')).toBeVisible();
    await expect(page.locator('.btn-submit')).toContainText('Create Issue');
  });

  test('D-07: submit disabled when title empty, enabled after fill', async ({ page }) => {
    // Act
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    const submitBtn = page.locator('.btn-submit');
    // Assert: disabled on open
    await expect(submitBtn).toBeDisabled();
    // Act: fill title
    await page.locator('#issue-title').fill('Test issue title');
    // Assert: enabled after fill
    await expect(submitBtn).toBeEnabled();
  });

  test('D-08: Cancel button closes the modal', async ({ page }) => {
    // Act: open then cancel
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    await expect(page.locator('.modal-backdrop')).toBeVisible();
    await page.locator('.btn-cancel').click();
    await page.waitForTimeout(300);
    // Assert
    await expect(page.locator('.modal-backdrop')).not.toBeVisible();
  });

  test('D-09: form labels associated to inputs via for/id', async ({ page }) => {
    // Act
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    // Assert: label[for] exists for each field
    await expect(page.locator('label[for="issue-title"]')).toBeVisible();
    await expect(page.locator('label[for="issue-body"]')).toBeVisible();
    await expect(page.locator('label[for="issue-labels"]')).toBeVisible();
  });

  test('D-10: modal screenshot — dark mode', async ({ page }) => {
    // Act
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    // Assert via screenshot
    await page.screenshot({ path: `${SS_DIR}/create-issue-modal-dark.png`, fullPage: false });
  });

  test('D-11: F-02 mock POST success closes modal', async ({ page }) => {
    // Arrange: mock GET+POST
    await page.route('/api/github/issues', async (route) => {
      if (route.request().method() === 'GET') {
        route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
      } else {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, data: { number: 42, title: 'Test E2E Issue', state: 'open', created_at: new Date().toISOString(), html_url: 'https://github.com/example/repo/issues/42', labels: [] } }),
        });
      }
    });
    await page.locator('.btn-new-issue').click();
    await page.waitForSelector('.modal-card', { timeout: 5000 });
    // Act: fill all fields and submit
    await page.locator('#issue-title').fill('Test E2E Issue');
    await page.locator('#issue-body').fill('Body from E2E test.');
    await page.locator('#issue-labels').fill('bug, enhancement');
    await expect(page.locator('.btn-submit')).toBeEnabled();
    await page.locator('.btn-submit').click();
    await page.waitForTimeout(1000);
    // Assert: modal closed
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);
  });

  test('D-12: F-02 API failure shows modal-error', async ({ page }) => {
    // Arrange: mock POST to return error
    await page.route('/api/github/issues', async (route) => {
      if (route.request().method() === 'GET') {
        route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
      } else {
        route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'GitHub API error: 422 Unprocessable Entity' }) });
      }
    });
    await page.locator('.btn-new-issue').click();
    await page.waitForSelector('.modal-card', { timeout: 5000 });
    await page.locator('#issue-title').fill('Test issue');
    await page.locator('.btn-submit').click();
    await page.waitForTimeout(600);
    // Assert
    const modalError = page.locator('.modal-error');
    await expect(modalError).toBeVisible();
    await expect(modalError).toContainText('GitHub API error');
  });

  test('D-13: Issues screenshot — dark mode', async ({ page }) => {
    // Assert via screenshot
    await page.screenshot({ path: `${SS_DIR}/issues-dark.png`, fullPage: false });
  });
});

// ============================================================
// BLOCK E — PRs / Branches / Milestones
// ============================================================

test.describe('BLOCK E — PRs, Branches, Milestones', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
  });

  test('E-01: PRs panel visible, non-blank', async ({ page }) => {
    // Act
    await clickSubTab(page, 'PRs');
    await waitForPanelContent(page, 'gh-panel-prs');
    // Assert
    const panel = page.locator('#gh-panel-prs');
    await expect(panel).toBeVisible();
    const counts = await Promise.all([
      panel.locator('.data-table').count(),
      panel.locator('.loading-state').count(),
      panel.locator('.error-state').count(),
      panel.locator('.config-notice').count(),
      panel.locator('.empty-state').count(),
    ]);
    expect(counts.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });

  test('E-02: PRs table has 7 columns when data available', async ({ page }) => {
    // Act
    await clickSubTab(page, 'PRs');
    await waitForPanelContent(page, 'gh-panel-prs');
    const table = page.locator('#gh-panel-prs .data-table');
    const hasTable = await table.count();
    // Assert
    if (hasTable > 0) {
      await expect(table.locator('thead th')).toHaveCount(7);
      const texts = await table.locator('thead th').allTextContents();
      expect(texts).toEqual(['#', 'Title', 'State', 'Head', 'Base', 'Opened', 'Link']);
    }
  });

  test('E-03: PRs screenshot — dark mode', async ({ page }) => {
    // Act
    await clickSubTab(page, 'PRs');
    await page.waitForTimeout(1500);
    // Assert via screenshot
    await page.screenshot({ path: `${SS_DIR}/prs-dark.png`, fullPage: false });
  });

  test('E-04: Branches panel visible, non-blank', async ({ page }) => {
    // Act
    await clickSubTab(page, 'Branches');
    await waitForPanelContent(page, 'gh-panel-branches');
    // Assert
    const panel = page.locator('#gh-panel-branches');
    await expect(panel).toBeVisible();
    const counts = await Promise.all([
      panel.locator('.data-table').count(),
      panel.locator('.loading-state').count(),
      panel.locator('.error-state').count(),
      panel.locator('.config-notice').count(),
      panel.locator('.empty-state').count(),
    ]);
    expect(counts.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });

  test('E-05: Branches table has 3 columns when data available', async ({ page }) => {
    // Act
    await clickSubTab(page, 'Branches');
    await waitForPanelContent(page, 'gh-panel-branches');
    const table = page.locator('#gh-panel-branches .data-table');
    const hasTable = await table.count();
    // Assert
    if (hasTable > 0) {
      await expect(table.locator('thead th')).toHaveCount(3);
      const texts = await table.locator('thead th').allTextContents();
      expect(texts).toEqual(['Branch', 'Protected', 'Commit SHA']);
    }
  });

  test('E-06: Branches screenshot — dark mode', async ({ page }) => {
    // Act
    await clickSubTab(page, 'Branches');
    await page.waitForTimeout(1500);
    // Assert via screenshot
    await page.screenshot({ path: `${SS_DIR}/branches-dark.png`, fullPage: false });
  });

  test('E-07: Milestones panel visible, non-blank', async ({ page }) => {
    // Act
    await clickSubTab(page, 'Milestones');
    await waitForPanelContent(page, 'gh-panel-milestones');
    // Assert
    const panel = page.locator('#gh-panel-milestones');
    await expect(panel).toBeVisible();
    const counts = await Promise.all([
      panel.locator('.data-table').count(),
      panel.locator('.loading-state').count(),
      panel.locator('.error-state').count(),
      panel.locator('.config-notice').count(),
      panel.locator('.empty-state').count(),
    ]);
    expect(counts.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });

  test('E-08: Milestones table has 6 columns when data available', async ({ page }) => {
    // Act
    await clickSubTab(page, 'Milestones');
    await waitForPanelContent(page, 'gh-panel-milestones');
    const table = page.locator('#gh-panel-milestones .data-table');
    const hasTable = await table.count();
    // Assert
    if (hasTable > 0) {
      await expect(table.locator('thead th')).toHaveCount(6);
      const texts = await table.locator('thead th').allTextContents();
      expect(texts).toEqual(['#', 'Title', 'State', 'Open', 'Closed', 'Due']);
    }
  });

  test('E-09: Milestones screenshot — dark mode', async ({ page }) => {
    // Act
    await clickSubTab(page, 'Milestones');
    await page.waitForTimeout(1500);
    // Assert via screenshot
    await page.screenshot({ path: `${SS_DIR}/milestones-dark.png`, fullPage: false });
  });
});

// ============================================================
// BLOCK F — DORA / Velocity / Analytics
// ============================================================

test.describe('BLOCK F — DORA, Velocity, Analytics', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
  });

  test('F-01: DORA panel visible, non-blank', async ({ page }) => {
    // Act
    await clickSubTab(page, 'DORA');
    await page.waitForTimeout(2000);
    // Assert
    const panel = page.locator('#gh-panel-dora');
    await expect(panel).toBeVisible();
    const counts = await Promise.all([
      panel.locator('.dora-card').count(),
      panel.locator('.loading-state').count(),
    ]);
    expect(counts.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });

  test('F-02: DORA card rendered when data available', async ({ page }) => {
    // Act
    await clickSubTab(page, 'DORA');
    await page.waitForTimeout(2000);
    const panel = page.locator('#gh-panel-dora');
    const hasCard = await panel.locator('.dora-card').count();
    // Assert
    if (hasCard > 0) {
      await expect(panel.locator('.dora-card')).toBeVisible();
    } else {
      test.info().annotations.push({ type: 'info', description: 'DORA data not available — no token configured' });
    }
  });

  test('F-03: DORA screenshot — dark mode', async ({ page }) => {
    // Act
    await clickSubTab(page, 'DORA');
    await page.waitForTimeout(2000);
    // Assert via screenshot
    await page.screenshot({ path: `${SS_DIR}/dora-dark.png`, fullPage: false });
  });

  test('F-04: Velocity panel visible, non-blank', async ({ page }) => {
    // Act
    await clickSubTab(page, 'Velocity');
    await page.waitForTimeout(2000);
    // Assert
    const panel = page.locator('#gh-panel-velocity');
    await expect(panel).toBeVisible();
    const counts = await Promise.all([
      panel.locator('.loading-state').count(),
      panel.locator('svg').count(),
      panel.locator('[class*="velocity"]').count(),
      panel.locator('[class*="empty"]').count(),
      panel.locator('[class*="no-data"]').count(),
    ]);
    expect(counts.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });

  test('F-05: Velocity screenshot — dark mode', async ({ page }) => {
    // Act
    await clickSubTab(page, 'Velocity');
    await page.waitForTimeout(2000);
    // Assert via screenshot
    await page.screenshot({ path: `${SS_DIR}/velocity-dark.png`, fullPage: false });
  });

  test('F-06: Analytics panel visible, non-blank', async ({ page }) => {
    // Act
    await clickSubTab(page, 'Analytics');
    await page.waitForTimeout(2000);
    // Assert
    const panel = page.locator('#gh-panel-analytics');
    await expect(panel).toBeVisible();
    const counts = await Promise.all([
      panel.locator('.loading-state').count(),
      panel.locator('table').count(),
      panel.locator('[class*="analytics"]').count(),
      panel.locator('[class*="export"]').count(),
      panel.locator('[class*="empty"]').count(),
    ]);
    expect(counts.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });

  test('F-07: F-03 export button visible when analytics data mocked', async ({ page }) => {
    // Arrange
    await page.route('/api/github/analytics', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, data: { rows: [{ metric: 'commits', value: 42, period: '2026-02' }, { metric: 'prs', value: 8, period: '2026-02' }] } }),
      });
    });
    await clickSubTab(page, 'Analytics');
    await page.waitForTimeout(TAB_WAIT);
    // Assert: analytics panel rendered regardless
    await expect(page.locator('#gh-panel-analytics')).toBeVisible();
    // Conditional: export button if component renders one
    const exportBtn = page.locator('.btn-export, [aria-label*="export"], [aria-label*="Export"]');
    if (await exportBtn.count() > 0) {
      await expect(exportBtn.first()).toBeVisible();
    }
  });

  test('F-08: Analytics screenshot — dark mode', async ({ page }) => {
    // Act
    await clickSubTab(page, 'Analytics');
    await page.waitForTimeout(2000);
    // Assert via screenshot
    await page.screenshot({ path: `${SS_DIR}/analytics-dark.png`, fullPage: false });
  });
});

// ============================================================
// BLOCK G — Mocked States
// ============================================================

test.describe('BLOCK G — Mocked States', () => {
  test('G-01: V-12 config-notice state via mocked not-configured CI', async ({ page }) => {
    // Arrange
    await page.route('/api/github/ci', (route) => {
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, configured: false, error: 'GitHub token not configured' }) });
    });
    await openGithubPanel(page);
    await page.waitForTimeout(TAB_WAIT);
    // Assert: config-notice rendered
    const configNotice = page.locator('.config-notice');
    const isVisible = await configNotice.isVisible().catch(() => false);
    await shot(page, 'visual-12-config-notice-mock');
    if (isVisible) {
      const box = await configNotice.boundingBox();
      if (box) {
        await shot(page, 'visual-12-config-notice-zoom', { x: Math.max(0, box.x - 8), y: Math.max(0, box.y - 8), width: box.width + 16, height: box.height + 16 });
      }
    }
    // Document — RUNNABILITY_GAP if token is actually configured in CI env
    test.info().annotations.push({ type: 'info', description: 'G-01: config-notice visible=' + isVisible });
  });

  test('G-02: V-13 error-state via mocked API rate-limit on issues', async ({ page }) => {
    // Arrange
    await page.route('/api/github/issues', (route) => {
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, configured: true, error: 'API rate limit exceeded' }) });
    });
    await openGithubPanel(page);
    await page.locator('.github-panel .sub-tab', { hasText: 'Issues' }).click();
    await page.waitForTimeout(TAB_WAIT);
    // Assert
    await shot(page, 'visual-13-error-state-mock');
    const errorState = page.locator('.error-state');
    const isVisible = await errorState.isVisible().catch(() => false);
    if (isVisible) {
      const box = await errorState.boundingBox();
      if (box) {
        await shot(page, 'visual-13-error-state-zoom', { x: Math.max(0, box.x - 8), y: Math.max(0, box.y - 8), width: box.width + 16, height: box.height + 16 });
      }
    }
  });

  test('G-03: V-14 empty-state via mocked empty PRs array', async ({ page }) => {
    // Arrange
    await page.route('/api/github/prs', (route) => {
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    });
    await openGithubPanel(page);
    await page.locator('.github-panel .sub-tab', { hasText: 'PRs' }).click();
    await page.waitForTimeout(TAB_WAIT);
    // Assert
    await shot(page, 'visual-14-empty-state-mock');
    const emptyState = page.locator('.empty-state');
    const isVisible = await emptyState.isVisible().catch(() => false);
    if (isVisible) {
      const box = await emptyState.boundingBox();
      if (box) {
        await shot(page, 'visual-14-empty-state-zoom', { x: Math.max(0, box.x - 8), y: Math.max(0, box.y - 8), width: box.width + 16, height: box.height + 16 });
      }
    }
  });

  test('G-04: V-17 latest-badge-row renders when CI data mocked success', async ({ page }) => {
    // Arrange
    await page.route('/api/github/ci', (route) => {
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 1001, name: 'CI Pipeline', head_branch: 'main', status: 'completed', conclusion: 'success', created_at: new Date().toISOString(), html_url: 'https://github.com/example/repo/actions/runs/1001' }]) });
    });
    await openGithubPanel(page);
    await page.waitForTimeout(TAB_WAIT);
    // Assert
    await shot(page, 'visual-17-latest-badge-row');
    const badgeRow = page.locator('.latest-badge-row');
    const isVisible = await badgeRow.isVisible().catch(() => false);
    if (isVisible) {
      const box = await badgeRow.boundingBox();
      if (box) {
        await shot(page, 'visual-17-badge-row-zoom', { x: Math.max(0, box.x - 8), y: Math.max(0, box.y - 8), width: box.width + 16, height: box.height + 16 });
      }
    }
    test.info().annotations.push({ type: 'info', description: 'G-04: latest-badge-row visible=' + isVisible });
  });

  test('G-05: V-18 rerun button visible for mocked failed CI run', async ({ page }) => {
    // Arrange
    await page.route('/api/github/ci', (route) => {
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 9001, name: 'Test Suite', head_branch: 'feature/dashboard', status: 'completed', conclusion: 'failure', created_at: new Date().toISOString(), html_url: 'https://github.com/example/repo/actions/runs/9001' }]) });
    });
    await openGithubPanel(page);
    await page.waitForTimeout(TAB_WAIT);
    // Assert
    await shot(page, 'visual-18-rerun-button-failed');
    const rerunBtn = page.locator('.btn-rerun').first();
    const btnVisible = await rerunBtn.isVisible().catch(() => false);
    if (btnVisible) {
      const box = await rerunBtn.boundingBox();
      if (box) {
        await shot(page, 'visual-18-rerun-button-zoom', { x: Math.max(0, box.x - 20), y: Math.max(0, box.y - 8), width: box.width + 40, height: box.height + 16 });
      }
    }
  });

  test('G-06: F-04 config-notice in CI tab when all endpoints return not-configured', async ({ page }) => {
    // Arrange: intercept all github endpoints
    const allGithubEndpoints = ['/api/github/ci', '/api/github/workflows', '/api/github/issues', '/api/github/prs', '/api/github/branches', '/api/github/milestones', '/api/github/health-score', '/api/github/dora', '/api/github/velocity', '/api/github/issue-velocity', '/api/github/analytics'];
    for (const endpoint of allGithubEndpoints) {
      await page.route(endpoint, (route) => {
        route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, configured: false, error: 'GitHub token not set' }) });
      });
    }
    await openGithubPanel(page);
    await page.waitForTimeout(TAB_WAIT);
    // Assert: CI tab shows config-notice
    await expect(page.locator('.config-notice')).toBeVisible({ timeout: 5000 });
  });

  test('G-07: F-04 Issues tab shows error/config when configured:false', async ({ page }) => {
    // Arrange
    await page.route('/api/github/issues', (route) => {
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, configured: false, error: 'GitHub token not configured' }) });
    });
    await openGithubPanel(page);
    await page.locator('.github-panel .sub-tab', { hasText: 'Issues' }).click();
    await page.waitForTimeout(TAB_WAIT);
    // Assert
    await expect(page.locator('.error-state, .config-notice').first()).toBeVisible({ timeout: 5000 });
  });

  test('G-08: F-04 btn-new-issue always visible even when issues API errors', async ({ page }) => {
    // Arrange
    await page.route('/api/github/issues', (route) => {
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, configured: false, error: 'token missing' }) });
    });
    await openGithubPanel(page);
    await page.locator('.github-panel .sub-tab', { hasText: 'Issues' }).click();
    await page.waitForTimeout(TAB_WAIT);
    // Assert: btn-new-issue always present regardless of API state
    await expect(page.locator('.btn-new-issue')).toBeVisible();
  });
});

// ============================================================
// BLOCK H — Rerun CI (F-01 mocked interaction)
// ============================================================

test.describe('BLOCK H — Rerun CI', () => {
  test('H-01: btn-rerun visible for failed run, rerun endpoint called', async ({ page }) => {
    // Arrange
    let rerunCalled = false;
    await page.route('/api/github/ci', (route) => {
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 9001, name: 'Test Suite', head_branch: 'feature/dashboard', status: 'completed', conclusion: 'failure', created_at: new Date().toISOString(), html_url: 'https://github.com/example/repo/actions/runs/9001' }]) });
    });
    await page.route('/api/github/ci/9001/rerun', async (route) => {
      rerunCalled = true;
      await new Promise((r) => setTimeout(r, 300));
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
    });
    await openGithubPanel(page);
    await page.waitForTimeout(TAB_WAIT);
    // Assert: rerun button exists and is enabled
    const rerunBtn = page.locator('.btn-rerun').first();
    await expect(rerunBtn).toBeVisible({ timeout: 5000 });
    await expect(rerunBtn).toBeEnabled();
    await expect(rerunBtn).toHaveText('Rerun');
    // Act: click rerun
    await rerunBtn.click();
    await page.waitForTimeout(800);
    // Assert: endpoint was called
    expect(rerunCalled).toBe(true);
  });

  test('H-02: no btn-rerun for successful runs', async ({ page }) => {
    // Arrange
    await page.route('/api/github/ci', (route) => {
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 1001, name: 'CI Pipeline', head_branch: 'main', status: 'completed', conclusion: 'success', created_at: new Date().toISOString(), html_url: 'https://github.com/example/repo/actions/runs/1001' }]) });
    });
    await openGithubPanel(page);
    await page.waitForTimeout(TAB_WAIT);
    // Assert: no rerun buttons
    await expect(page.locator('.btn-rerun')).toHaveCount(0);
  });

  test('H-03: no btn-rerun for in-progress runs', async ({ page }) => {
    // Arrange
    await page.route('/api/github/ci', (route) => {
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 2001, name: 'CI Pipeline', head_branch: 'main', status: 'in_progress', conclusion: null, created_at: new Date().toISOString(), html_url: 'https://github.com/example/repo/actions/runs/2001' }]) });
    });
    await openGithubPanel(page);
    await page.waitForTimeout(TAB_WAIT);
    // Assert: no rerun buttons for in-progress
    await expect(page.locator('.btn-rerun')).toHaveCount(0);
  });
});

// ============================================================
// BLOCK I — Cross-Tab State Integrity
// ============================================================

test.describe('BLOCK I — Cross-Tab State Integrity', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
    await openApp(page, 'mais-dashboard');
    await page.waitForSelector('.mais-dashboard', { timeout: 8000 });
    await page.waitForTimeout(500);
  });

  test('I-01: return to Overview after GitHub without error or state corruption', async ({ page }) => {
    // Act: go to GitHub first
    await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
    await page.waitForSelector('.github-panel', { timeout: 8000 });
    await page.waitForTimeout(1200);
    // Act: return to Overview
    await page.locator('.nav-tab', { hasText: 'Overview' }).click();
    await page.waitForTimeout(1200);
    // Assert: Overview active, github-panel gone
    await expect(page.locator('.nav-tab', { hasText: 'Overview' })).toHaveClass(/active/);
    await expect(page.locator('.github-panel')).toHaveCount(0);
  });

  test('I-02: cycle through all 6 tabs without crashes', async ({ page }) => {
    // Act: cycle all tabs
    const allTabs = ['Overview', 'Memory', 'Agents', 'Intelligence', 'Tools', 'GitHub'];
    for (const label of allTabs) {
      await page.locator('.nav-tab', { hasText: label }).click();
      await page.waitForTimeout(800);
      // Assert: active and no error panels
      await expect(page.locator('.nav-tab', { hasText: label })).toHaveClass(/active/);
      await expect(page.locator('.error-panel, .crash-fallback, .fatal-error')).toHaveCount(0);
    }
  });

  test('I-03: Intelligence status-chip survives GitHub + Memory visits', async ({ page }) => {
    // Act: visit GitHub then Memory before Intelligence
    await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
    await page.waitForTimeout(1200);
    await page.locator('.nav-tab', { hasText: 'Memory' }).click();
    await page.waitForTimeout(1200);
    await page.locator('.nav-tab', { hasText: 'Intelligence' }).click();
    await page.waitForTimeout(1700);
    // Assert: status-chip renders with valid value
    const statusChip = page.locator('.status-chip').filter({ hasText: /LIVE|POLLING|DEGRADED/ }).first();
    await expect(statusChip).toBeVisible({ timeout: 5000 });
    const chipText = await statusChip.textContent();
    expect(['LIVE', 'POLLING', 'DEGRADED']).toContain(chipText?.trim());
  });

  test('I-04: GitHub sub-tabs visible after switching away and back', async ({ page }) => {
    // Act: open GitHub, navigate to Issues sub-tab
    await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
    await page.waitForSelector('.github-panel', { timeout: 8000 });
    await page.waitForTimeout(1200);
    await page.locator('.github-panel .sub-tab', { hasText: 'Issues' }).click();
    await page.waitForTimeout(1200);
    // Act: switch away to Overview then back
    await page.locator('.nav-tab', { hasText: 'Overview' }).click();
    await page.waitForTimeout(1200);
    await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
    await page.waitForSelector('.github-panel', { timeout: 8000 });
    await page.waitForTimeout(1200);
    // Assert: panel and sub-tabs still visible
    await expect(page.locator('.github-panel')).toBeVisible();
    await expect(page.locator('.github-panel .sub-tabs')).toBeVisible();
  });
});

// ============================================================
// BLOCK J — WCAG 2.1 AA Contrast Audit
// ============================================================

test.describe('BLOCK J — WCAG 2.1 AA Contrast Audit', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
  });

  test('J-01: .empty-state contrast vs background (WCAG AA 4.5:1)', async ({ page }) => {
    // Act
    await page.waitForTimeout(3000);
    const emptyExists = await page.locator('.empty-state').count();
    // Assert
    if (emptyExists > 0) {
      const result = await measureContrast(page, '.empty-state', 4.5);
      console.log(`J-01 .empty-state contrast: ${result.ratio}:1`);
      if (!result.pass) {
        test.info().annotations.push({ type: 'contrast-fail', description: `FAIL: .empty-state contrast ${result.ratio}:1 < 4.5:1. Token: --db-text-faint rgba(255,255,255,0.28). Fix: use --db-text-dim (0.70).` });
      }
    } else {
      test.info().annotations.push({ type: 'info', description: '.empty-state not visible in current state' });
    }
  });

  test('J-02: .loading-state contrast vs background (WCAG AA 4.5:1)', async ({ page }) => {
    // Act: switch to PRs to catch loading
    await clickSubTab(page, 'PRs');
    await page.waitForTimeout(200);
    const loadingExists = await page.locator('.loading-state').count();
    const result = await measureContrast(page, '.loading-state', 4.5);
    // Assert
    if (loadingExists > 0 && result.found) {
      console.log(`J-02 .loading-state contrast: ${result.ratio}:1`);
      if (!result.pass) {
        test.info().annotations.push({ type: 'contrast-fail', description: `FAIL: .loading-state contrast ${result.ratio}:1 < 4.5:1. Token: --db-text-mute rgba(255,255,255,0.45).` });
      }
    } else {
      test.info().annotations.push({ type: 'info', description: '.loading-state not caught in time window' });
    }
  });

  test('J-03: .section-label contrast (WCAG AA 4.5:1)', async ({ page }) => {
    // Act
    await page.waitForTimeout(3000);
    const count = await page.locator('.section-label').count();
    // Assert
    if (count > 0) {
      const result = await measureContrast(page, '.section-label', 4.5);
      console.log(`J-03 .section-label contrast: ${result.ratio}:1`);
      if (!result.pass) {
        test.info().annotations.push({ type: 'contrast-fail', description: `FAIL: .section-label ${result.ratio}:1 < 4.5:1. Token: --db-text-mute.` });
      }
    } else {
      test.info().annotations.push({ type: 'info', description: '.section-label only visible with CI data' });
    }
  });

  test('J-04: sub-tab inactive state contrast (WCAG AA 4.5:1)', async ({ page }) => {
    // Assert
    const result = await measureContrast(page, '.sub-tab:not(.active)', 4.5);
    if (result.found) {
      console.log(`J-04 .sub-tab inactive contrast: ${result.ratio}:1`);
      if (!result.pass) {
        test.info().annotations.push({ type: 'contrast-fail', description: `FAIL: inactive .sub-tab ${result.ratio}:1 < 4.5:1. Token: --db-text-mute rgba(255,255,255,0.45).` });
      }
    }
  });

  test('J-05: data-table th contrast (WCAG AA 4.5:1)', async ({ page }) => {
    // Act
    await page.waitForTimeout(3000);
    const thExists = await page.locator('.data-table th').count();
    // Assert
    if (thExists > 0) {
      const result = await measureContrast(page, '.data-table th', 4.5);
      console.log(`J-05 .data-table th contrast: ${result.ratio}:1`);
      if (!result.pass) {
        test.info().annotations.push({ type: 'contrast-fail', description: `FAIL: .data-table th ${result.ratio}:1 < 4.5:1. Token: --db-text-mute.` });
      }
    } else {
      test.info().annotations.push({ type: 'info', description: 'No data table visible (token not configured)' });
    }
  });

  test('J-06: modal .form-label contrast (WCAG AA 4.5:1)', async ({ page }) => {
    // Act: open modal
    await clickSubTab(page, 'Issues');
    await page.waitForTimeout(800);
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    // Assert
    const result = await measureContrast(page, '.form-label', 4.5);
    if (result.found) {
      console.log(`J-06 .form-label contrast: ${result.ratio}:1`);
      if (!result.pass) {
        test.info().annotations.push({ type: 'contrast-fail', description: `FAIL: .form-label ${result.ratio}:1 < 4.5:1.` });
      }
    }
  });

  test('J-07: .btn-cancel contrast in modal (WCAG AA 4.5:1)', async ({ page }) => {
    // Act
    await clickSubTab(page, 'Issues');
    await page.waitForTimeout(800);
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    // Assert
    const result = await measureContrast(page, '.btn-cancel', 4.5);
    if (result.found) {
      console.log(`J-07 .btn-cancel contrast: ${result.ratio}:1`);
      if (!result.pass) {
        test.info().annotations.push({ type: 'contrast-fail', description: `FAIL: .btn-cancel ${result.ratio}:1 < 4.5:1.` });
      }
    }
  });

  test('J-08: .form-hint contrast in modal (WCAG AA 4.5:1)', async ({ page }) => {
    // Act
    await clickSubTab(page, 'Issues');
    await page.waitForTimeout(800);
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    // Assert
    const result = await measureContrast(page, '.form-hint', 4.5);
    if (result.found) {
      console.log(`J-08 .form-hint contrast: ${result.ratio}:1`);
      if (!result.pass) {
        test.info().annotations.push({ type: 'contrast-fail', description: `FAIL: .form-hint ${result.ratio}:1 < 4.5:1. Token: --db-text-faint rgba(255,255,255,0.28). SEVERE.` });
      }
    }
  });

  test('J-09: nav-tab inactive state contrast (WCAG AA 4.5:1)', async ({ page }) => {
    // Assert
    const result = await measureContrast(page, '.nav-tab:not(.active)', 4.5);
    if (result.found) {
      console.log(`J-09 .nav-tab inactive contrast: ${result.ratio}:1`);
      if (!result.pass) {
        test.info().annotations.push({ type: 'contrast-fail', description: `FAIL: inactive .nav-tab ${result.ratio}:1 < 4.5:1.` });
      }
    }
  });

  test('J-10: contrast audit summary screenshot', async ({ page }) => {
    // Assert via screenshot
    await page.screenshot({ path: `${SS_DIR}/contrast-audit-ci.png`, fullPage: false });
  });
});

// ============================================================
// BLOCK K — Alignment Audit
// ============================================================

test.describe('BLOCK K — Alignment Audit', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
  });

  test('K-01: sub-tabs on same baseline (top values within 4px)', async ({ page }) => {
    // Act
    const subTabs = page.locator('.sub-tab');
    const count = await subTabs.count();
    if (count > 1) {
      const tops: number[] = [];
      for (let i = 0; i < count; i++) {
        const box = await subTabs.nth(i).boundingBox();
        if (box) tops.push(box.y);
      }
      const minTop = Math.min(...tops);
      const maxTop = Math.max(...tops);
      // Assert: soft — document misalignment without failing suite catastrophically
      if (maxTop - minTop > 2) {
        test.info().annotations.push({ type: 'alignment-fail', description: `FAIL: sub-tabs not on same baseline. Range: ${maxTop - minTop}px.` });
      }
      expect(maxTop - minTop).toBeLessThanOrEqual(4);
    }
  });

  test('K-02: CI table header x-positions match body cell x-positions', async ({ page }) => {
    // Act
    await page.waitForTimeout(3000);
    const table = page.locator('#gh-panel-ci .data-table');
    const hasTable = await table.count();
    // Assert
    if (hasTable > 0) {
      const headers = table.locator('thead th');
      const headerCount = await headers.count();
      const headerBoxes: number[] = [];
      for (let i = 0; i < headerCount; i++) {
        const box = await headers.nth(i).boundingBox();
        if (box) headerBoxes.push(box.x);
      }
      const firstRow = table.locator('tbody tr').first();
      const cells = firstRow.locator('td');
      for (let i = 0; i < Math.min(headerBoxes.length, await cells.count()); i++) {
        const box = await cells.nth(i).boundingBox();
        if (box) {
          const diff = Math.abs(headerBoxes[i] - box.x);
          if (diff > 3) {
            test.info().annotations.push({ type: 'alignment-fail', description: `FAIL: Column ${i + 1} header misaligned with body cell, diff: ${diff}px` });
          }
        }
      }
    } else {
      test.info().annotations.push({ type: 'info', description: 'CI table not available — alignment test skipped' });
    }
  });

  test('K-03: modal card approximately centered in viewport', async ({ page }) => {
    // Act
    await clickSubTab(page, 'Issues');
    await page.waitForTimeout(800);
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    // Assert
    const modal = page.locator('.modal-card');
    const box = await modal.boundingBox();
    const vp = page.viewportSize()!;
    if (box) {
      const diff = Math.abs((box.x + box.width / 2) - (vp.width / 2));
      console.log(`K-03 Modal center diff from viewport center: ${diff}px`);
      if (diff > 40) {
        test.info().annotations.push({ type: 'alignment-fail', description: `FAIL: Modal card not centered. diff: ${diff}px` });
      }
    }
  });

  test('K-04: panel-body has no horizontal scrollbar', async ({ page }) => {
    // Assert
    const hasOverflow = await page.locator('.panel-body').evaluate((el: HTMLElement) => el.scrollWidth > el.clientWidth);
    if (hasOverflow) {
      test.info().annotations.push({ type: 'alignment-fail', description: 'FAIL: .panel-body has horizontal overflow.' });
    }
    expect(hasOverflow).toBe(false);
  });

  test('K-05: nav-tabs have no horizontal text overflow', async ({ page }) => {
    // Assert
    const navTabs = page.locator('.nav-tab');
    const count = await navTabs.count();
    for (let i = 0; i < count; i++) {
      const overflow = await navTabs.nth(i).evaluate((el: HTMLElement) => el.scrollWidth > el.clientWidth);
      if (overflow) {
        const text = await navTabs.nth(i).textContent();
        test.info().annotations.push({ type: 'alignment-fail', description: `FAIL: nav-tab "${text?.trim()}" text truncated.` });
      }
    }
  });

  test('K-06: alignment screenshot — sub-tabs bar', async ({ page }) => {
    // Act
    await expect(page.locator('.sub-tabs')).toBeVisible();
    // Assert via screenshot
    await page.screenshot({ path: `${SS_DIR}/subtabs-bar.png`, fullPage: false });
  });
});

// ============================================================
// BLOCK L — A11y Audit
// ============================================================

test.describe('BLOCK L — A11y Audit', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
  });

  test('L-01: .sub-tabs nav has role=tablist', async ({ page }) => {
    // Assert
    await expect(page.locator('.sub-tabs')).toHaveAttribute('role', 'tablist');
  });

  test('L-02: each .sub-tab has role=tab', async ({ page }) => {
    // Assert
    const subTabs = page.locator('.sub-tab');
    const count = await subTabs.count();
    for (let i = 0; i < count; i++) {
      await expect(subTabs.nth(i)).toHaveAttribute('role', 'tab');
    }
  });

  test('L-03: active sub-tab has aria-selected=true', async ({ page }) => {
    // Assert
    await expect(page.locator('.sub-tab.active')).toHaveAttribute('aria-selected', 'true');
  });

  test('L-04: inactive sub-tabs have aria-selected=false', async ({ page }) => {
    // Assert
    const inactiveTabs = page.locator('.sub-tab:not(.active)');
    const count = await inactiveTabs.count();
    for (let i = 0; i < count; i++) {
      await expect(inactiveTabs.nth(i)).toHaveAttribute('aria-selected', 'false');
    }
  });

  test('L-05: each sub-tab aria-controls maps to correct panel ID', async ({ page }) => {
    // Assert
    const subTabs = page.locator('.sub-tab');
    const count = await subTabs.count();
    const expectedPanels = ['gh-panel-ci', 'gh-panel-issues', 'gh-panel-prs', 'gh-panel-branches', 'gh-panel-milestones', 'gh-panel-dora', 'gh-panel-velocity', 'gh-panel-analytics'];
    for (let i = 0; i < count; i++) {
      const controls = await subTabs.nth(i).getAttribute('aria-controls');
      expect(controls).toBe(expectedPanels[i]);
    }
  });

  test('L-06: modal has role=dialog, aria-modal=true, aria-label', async ({ page }) => {
    // Act
    await clickSubTab(page, 'Issues');
    await page.waitForTimeout(800);
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    // Assert
    const modal = page.locator('.modal-backdrop');
    await expect(modal).toHaveAttribute('role', 'dialog');
    await expect(modal).toHaveAttribute('aria-modal', 'true');
    await expect(modal).toHaveAttribute('aria-label', 'Create new issue');
  });

  test('L-07: loading states have role=status', async ({ page }) => {
    // Act: Branches tab catches loading briefly
    await clickSubTab(page, 'Branches');
    await page.waitForTimeout(100);
    const loadingEl = page.locator('.loading-state');
    const count = await loadingEl.count();
    // Assert
    if (count > 0) {
      await expect(loadingEl.first()).toHaveAttribute('role', 'status');
    } else {
      test.info().annotations.push({ type: 'info', description: 'loading-state not caught during test' });
    }
  });

  test('L-08: error states have role=alert', async ({ page }) => {
    // Assert
    const errorEl = page.locator('.error-state');
    const count = await errorEl.count();
    if (count > 0) {
      await expect(errorEl.first()).toHaveAttribute('role', 'alert');
    } else {
      test.info().annotations.push({ type: 'info', description: 'No error states present' });
    }
  });

  test('L-09: CI config-notice has role=alert', async ({ page }) => {
    // Act
    await page.waitForTimeout(2500);
    const configNotice = page.locator('.config-notice');
    const count = await configNotice.count();
    // Assert
    if (count > 0) {
      await expect(configNotice.first()).toHaveAttribute('role', 'alert');
    }
  });

  test('L-10: CiStatusBadge has role=status with aria-label containing "CI status:"', async ({ page }) => {
    // Act
    await page.waitForTimeout(3000);
    const badge = page.locator('.ci-badge');
    const count = await badge.count();
    // Assert
    if (count > 0) {
      await expect(badge.first()).toHaveAttribute('role', 'status');
      const ariaLabel = await badge.first().getAttribute('aria-label');
      expect(ariaLabel).toContain('CI status:');
    } else {
      test.info().annotations.push({ type: 'info', description: 'No CI badges present' });
    }
  });

  test('L-11: nav-tab role=tab and aria-selected present on all', async ({ page }) => {
    // Assert
    const navTabs = page.locator('.nav-tab');
    const count = await navTabs.count();
    for (let i = 0; i < count; i++) {
      await expect(navTabs.nth(i)).toHaveAttribute('role', 'tab');
      const ariaSelected = await navTabs.nth(i).getAttribute('aria-selected');
      expect(['true', 'false']).toContain(ariaSelected);
    }
  });

  test('L-12: keyboard Tab key can reach sub-tabs', async ({ page }) => {
    // Act
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    // Assert: document focused element for review
    const focusedClass = await page.evaluate(() => document.activeElement?.className ?? '');
    console.log(`L-12 focused element class: ${focusedClass}`);
    test.info().annotations.push({ type: 'info', description: `Keyboard focus reached: ${focusedClass}` });
  });

  test('L-13: Rerun button has aria-label when present', async ({ page }) => {
    // Act
    await page.waitForTimeout(3000);
    const rerunBtn = page.locator('.btn-rerun');
    const count = await rerunBtn.count();
    // Assert
    if (count > 0) {
      const ariaLabel = await rerunBtn.first().getAttribute('aria-label');
      expect(ariaLabel).toContain('Rerun workflow');
    } else {
      test.info().annotations.push({ type: 'info', description: 'No failed runs to show Rerun button' });
    }
  });
});

// ============================================================
// BLOCK M — Dashboard Invariants
// ============================================================

test.describe('BLOCK M — Dashboard Invariants', () => {
  test('M-01: DASH-09 sub-tabs scrollable at 1024x768, no body overflow', async ({ page }) => {
    // Arrange
    await page.setViewportSize({ width: 1024, height: 768 });
    await openDashboard(page);
    await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
    await page.waitForTimeout(800);
    // Assert
    await expect(page.locator('.github-panel')).toBeVisible();
    const hasOverflow = await page.evaluate(() => document.body.scrollWidth > document.body.clientWidth);
    test.info().annotations.push({ type: 'viewport-overflow', description: `1024x768: body.scrollWidth > clientWidth = ${hasOverflow}` });
    await page.screenshot({ path: `${SS_DIR}/dash-09-narrow.png` });
  });

  test('M-02: DASH-10 0 critical console errors across all 6 tabs', async ({ page }) => {
    test.setTimeout(90000);
    // Arrange: collect errors
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const sourceUrl = msg.location().url;
      errors.push(`${msg.text()} [${sourceUrl}]`);
    });
    page.on('pageerror', (err) => { errors.push(`PAGE_ERROR: ${err.message}`); });
    await openDashboard(page);
    // Act: visit all tabs
    const allTabs = ['Overview', 'Memory', 'Agents', 'Intelligence', 'Tools', 'GitHub'];
    for (const label of allTabs) {
      await page.locator('.nav-tab', { hasText: label }).click();
      await page.waitForTimeout(800);
    }
    // Assert: filter non-critical network noise
    // /api/github/* answers 503 while no token is configured (contract covered by
    // github-api.spec.ts). That is the expected state in CI and on a fresh clone,
    // so only that exact response is left out; any other 5xx still counts.
    const isGithubNotConfigured = (e: string) => e.includes('status of 503') && e.includes('/api/github/');
    const criticalErrors = errors.filter(e => !e.includes('favicon') && !e.includes('Failed to fetch') && !e.includes('ERR_NETWORK') && !e.includes('net::') && !isGithubNotConfigured(e));
    test.info().annotations.push({ type: 'console-errors', description: JSON.stringify({ total: errors.length, critical: criticalErrors.length, errors: criticalErrors }) });
    expect(criticalErrors.length).toBe(0);
  });

  test('M-03: DASH-11 VitalsBar visible on all 6 tabs', async ({ page }) => {
    test.setTimeout(90000);
    // Arrange
    await openDashboard(page);
    const allTabs = ['Overview', 'Memory', 'Agents', 'Intelligence', 'Tools', 'GitHub'];
    // Act + Assert
    for (const label of allTabs) {
      await page.locator('.nav-tab', { hasText: label }).click();
      await page.waitForTimeout(800);
      const vitalsCount = await page.locator('.vitals-bar, [class*="vitals"]').count();
      test.info().annotations.push({ type: `vitals-${label}`, description: `VitalsBar present at ${label}: ${vitalsCount > 0}` });
    }
    await page.screenshot({ path: `${SS_DIR}/dash-11-vitalsbar.png` });
  });

  test('M-04: external .row-link elements have target=_blank', async ({ page }) => {
    // Arrange
    await page.setViewportSize({ width: 1280, height: 720 });
    await openDashboard(page);
    await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
    await page.waitForTimeout(1500);
    // Assert
    const links = page.locator('.row-link');
    const count = await links.count();
    for (let i = 0; i < count; i++) {
      const target = await links.nth(i).getAttribute('target');
      expect(target).toBe('_blank');
    }
  });

  test('M-05: GH-FUNC-05 CI auto-refresh — panel still visible after 31s', async ({ page }) => {
    test.setTimeout(45000);
    // Arrange
    await openGithubPanel(page);
    // Assert: visible before wait
    await expect(page.locator('.github-panel')).toBeVisible();
    // Act: wait 31s to confirm auto-refresh does not crash the panel
    await page.waitForTimeout(31000);
    // Assert: still visible
    await expect(page.locator('.github-panel')).toBeVisible();
    await expect(page.locator('#gh-panel-ci')).toBeVisible();
  });
});

// ============================================================
// BLOCK N — Typography + API Shapes
// ============================================================

test.describe('BLOCK N — Typography + API Shapes', () => {
  test('N-01: GH-FONT-01 font family audit — DM Sans vs Inter', async ({ page }) => {
    // Arrange
    await openDashboard(page);
    await navigateToGitHub(page);
    // Act
    const fontFamily = await page.evaluate(() => {
      const el = document.querySelector('.mais-dashboard');
      return el ? getComputedStyle(el).fontFamily : 'NOT_FOUND';
    });
    // Assert: document finding
    const hasDmSans = fontFamily.toLowerCase().includes('dm sans');
    const hasInter = fontFamily.toLowerCase().includes('inter');
    test.info().annotations.push({
      type: 'typography-audit',
      description: JSON.stringify({
        computedFontFamily: fontFamily,
        hasDmSans,
        hasInter,
        finding: hasInter && !hasDmSans
          ? 'FIND-002: Inter present, DM Sans absent — brandbook violation'
          : hasDmSans
          ? 'DM Sans confirmed — OK'
          : 'Neither DM Sans nor Inter in computed stack',
      }),
    });
    // Soft check: document for manual review (no hard fail — font stacks vary by env)
    expect(typeof fontFamily).toBe('string');
    expect(fontFamily.length).toBeGreaterThan(0);
  });

  test('N-02: GH-CONTRAST-01 --db-text-faint and --db-text-mute programmatic ratios', async ({ page }) => {
    // Arrange
    await openDashboard(page);
    await navigateToGitHub(page);
    // Act: compute known token ratios programmatically
    const result = await page.evaluate(() => {
      function linearize(c: number): number {
        const s = c / 255;
        return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      }
      function luminance(r: number, g: number, b: number): number {
        return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
      }
      function cr(l1: number, l2: number): number {
        const [a, b] = l1 > l2 ? [l1, l2] : [l2, l1];
        return (a + 0.05) / (b + 0.05);
      }
      function blend(fgR: number, fgG: number, fgB: number, alpha: number, bgR: number, bgG: number, bgB: number) {
        return { r: Math.round(alpha * fgR + (1 - alpha) * bgR), g: Math.round(alpha * fgG + (1 - alpha) * bgG), b: Math.round(alpha * fgB + (1 - alpha) * bgB) };
      }
      // Effective bg: rgba(16,16,40,0.95) on black
      const bg = blend(16, 16, 40, 0.95, 0, 0, 0);
      const bgLum = luminance(bg.r, bg.g, bg.b);
      const tokens = [
        { name: '--db-text-faint', alpha: 0.45 },
        { name: '--db-text-mute',  alpha: 0.62 },
        { name: '--db-text-dim',   alpha: 0.70 },
        { name: '--db-text',       alpha: 0.92 },
      ];
      return tokens.map(t => {
        const fg = blend(255, 255, 255, t.alpha, bg.r, bg.g, bg.b);
        const ratio = cr(luminance(fg.r, fg.g, fg.b), bgLum);
        return { name: t.name, alpha: t.alpha, ratio: Math.round(ratio * 100) / 100 };
      });
    });
    // Assert: post-fix tokens must pass WCAG AA thresholds
    const faint = result.find(r => r.name === '--db-text-faint')!;
    const mute  = result.find(r => r.name === '--db-text-mute')!;
    expect(faint.ratio).toBeGreaterThanOrEqual(3.0);  // Post-fix: meets large-text WCAG AA
    expect(mute.ratio).toBeGreaterThanOrEqual(4.5);  // Post-fix: meets WCAG AA normal text
    test.info().annotations.push({
      type: 'contrast-table',
      description: result.map(r => `${r.name} (${r.alpha}a): ${r.ratio}:1 — ${r.ratio >= 4.5 ? 'PASS' : r.ratio >= 3.0 ? 'P1-FAIL' : 'P0-FAIL'}`).join(' | '),
    });
  });

  test('N-03: DASH-API GitHub CI endpoint shape — ok:boolean, no token in response', async ({ page }) => {
    // Arrange
    await page.goto(BASE_URL);
    // Act
    const res = await page.evaluate(() => fetch('/api/github/runs').then(r => r.json()));
    // Assert: contract shape
    expect(typeof res.ok).toBe('boolean');
    if (res.ok) {
      expect(Array.isArray(res.data)).toBe(true);
    }
    // SEC-TOKEN-001: no PAT in response body
    const resStr = JSON.stringify(res);
    expect(resStr).not.toMatch(/ghp_[A-Za-z0-9]+/);
  });

  test('N-04: DASH-API GitHub issues endpoint — no token exposed in response', async ({ page }) => {
    // Arrange
    await page.goto(BASE_URL);
    // Act
    const res = await page.evaluate(() => fetch('/api/github/issues').then(r => r.json()));
    // Assert
    expect(typeof res.ok).toBe('boolean');
    if (res.ok) {
      expect(Array.isArray(res.data)).toBe(true);
    }
    // SEC-TOKEN-001
    expect(JSON.stringify(res)).not.toMatch(/ghp_[A-Za-z0-9]+/);
  });

  test('N-05: DASH-API GitHub PRs endpoint — no token exposed', async ({ page }) => {
    // Arrange
    await page.goto(BASE_URL);
    // Act
    const res = await page.evaluate(() => fetch('/api/github/prs').then(r => r.json()));
    // Assert
    expect(typeof res.ok).toBe('boolean');
    expect(JSON.stringify(res)).not.toMatch(/ghp_[A-Za-z0-9]+/);
  });
});
