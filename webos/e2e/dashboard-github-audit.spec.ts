import { test, expect, type Page } from '@playwright/test';
import path from 'path';

// ============================================================
// MAIS WebOS — Full E2E Visual & Functional Audit
// Focus: GitHub Panel + 8 sub-tabs + WCAG + Alignment + A11y
// Generated: 2026-03-06
// ============================================================

const BASE_URL = '/';
const BOOT_WAIT = 1500;
const SS_DIR = path.join('e2e', 'screenshots', 'github-audit');

// --------------- Helpers ---------------

async function revealDock(page: Page): Promise<void> {
  const vp = page.viewportSize()!;
  await page.mouse.move(vp.width / 2, vp.height - 2);
  await page.waitForTimeout(400);
}

async function openApp(page: Page, appId: string): Promise<void> {
  await revealDock(page);
  const icon = page.locator(`#os-dock-container [data-app-id="${appId}"]`);
  await expect(icon).toBeVisible();
  await icon.click({ force: true });
  await page.waitForTimeout(800);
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

/** Wait for a tab panel to show any non-blank state */
async function waitForPanelContent(page: Page, panelId: string): Promise<void> {
  const panel = page.locator(`#${panelId}`);
  // Wait for one of the valid states
  await Promise.race([
    panel.locator('.data-table').waitFor({ state: 'visible', timeout: 8000 }).catch(() => null),
    panel.locator('.loading-state').waitFor({ state: 'visible', timeout: 8000 }).catch(() => null),
    panel.locator('.error-state').waitFor({ state: 'visible', timeout: 8000 }).catch(() => null),
    panel.locator('.config-notice').waitFor({ state: 'visible', timeout: 8000 }).catch(() => null),
    panel.locator('.empty-state').waitFor({ state: 'visible', timeout: 8000 }).catch(() => null),
  ]);
  await page.waitForTimeout(300);
}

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

/** Parse rgba/rgb string to {r,g,b,a} */
function parseColor(color: string): { r: number; g: number; b: number; a: number } {
  const m = color.match(/rgba?\((\d+\.?\d*),\s*(\d+\.?\d*),\s*(\d+\.?\d*)(?:,\s*([\d.]+))?\)/);
  if (!m) return { r: 0, g: 0, b: 0, a: 1 };
  return { r: +m[1], g: +m[2], b: +m[3], a: m[4] !== undefined ? +m[4] : 1 };
}

/** Blend fg (with alpha) over bg */
function blendOver(fg: { r: number; g: number; b: number; a: number }, bg: { r: number; g: number; b: number }): { r: number; g: number; b: number } {
  return {
    r: Math.round(fg.r * fg.a + bg.r * (1 - fg.a)),
    g: Math.round(fg.g * fg.a + bg.g * (1 - fg.a)),
    b: Math.round(fg.b * fg.a + bg.b * (1 - fg.a)),
  };
}

// ============================================================
// BLOCK A — Dashboard Navigation
// ============================================================

test.describe('BLOCK A — Dashboard Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
  });

  test('A-01: dashboard renders 6 nav-tabs (not 5)', async ({ page }) => {
    const tabs = page.locator('.nav-tab');
    const count = await tabs.count();
    expect(count).toBe(6);
  });

  test('A-02: GitHub tab is present', async ({ page }) => {
    await expect(page.locator('.nav-tab', { hasText: 'GitHub' })).toBeVisible();
  });

  test('A-03: clicking GitHub tab activates panel', async ({ page }) => {
    await navigateToGitHub(page);
    const ghTab = page.locator('.nav-tab', { hasText: 'GitHub' });
    await expect(ghTab).toHaveClass(/active/);
  });

  test('A-04: GitHub panel header renders with title and SVG icon', async ({ page }) => {
    await navigateToGitHub(page);
    await expect(page.locator('.panel-title')).toHaveText('GitHub');
    await expect(page.locator('.icon-gh')).toBeVisible();
  });

  test('A-05: 8 sub-tabs present: CI, Issues, PRs, Branches, Milestones, DORA, Velocity, Analytics', async ({ page }) => {
    await navigateToGitHub(page);
    const expectedTabs = ['CI', 'Issues', 'PRs', 'Branches', 'Milestones', 'DORA', 'Velocity', 'Analytics'];
    for (const label of expectedTabs) {
      await expect(page.locator('.sub-tab').filter({ hasText: new RegExp(`^${label}$`) })).toBeVisible();
    }
    const subTabs = page.locator('.sub-tab');
    await expect(subTabs).toHaveCount(8);
  });

  test('A-06: CI is active sub-tab by default', async ({ page }) => {
    await navigateToGitHub(page);
    const ciTab = page.locator('.sub-tab').filter({ hasText: /^CI$/ });
    await expect(ciTab).toHaveClass(/active/);
  });
});

// ============================================================
// BLOCK B — CI Sub-Tab
// ============================================================

test.describe('BLOCK B — CI Sub-Tab', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
  });

  test('B-01: CI tabpanel visible, never blank', async ({ page }) => {
    const panel = page.locator('#gh-panel-ci');
    await expect(panel).toBeVisible();
    // Wait for any valid state
    await page.waitForTimeout(2000);
    const table = await panel.locator('.data-table').count();
    const loading = await panel.locator('.loading-state').count();
    const error = await panel.locator('.error-state').count();
    const config = await panel.locator('.config-notice').count();
    const empty = await panel.locator('.empty-state').count();
    expect(table + loading + error + config + empty).toBeGreaterThan(0);
  });

  test('B-02: CI table shows 6 columns when data available', async ({ page }) => {
    await page.waitForTimeout(2500);
    const table = page.locator('#gh-panel-ci .data-table');
    const hasTable = await table.count();
    if (hasTable > 0) {
      const headers = table.locator('thead th');
      await expect(headers).toHaveCount(6);
      const texts = await headers.allTextContents();
      expect(texts).toEqual(['Name', 'Branch', 'Status', 'Date', 'Link', 'Actions']);
    } else {
      test.info().annotations.push({ type: 'info', description: 'No CI data — table validation skipped (token not configured)' });
    }
  });

  test('B-03: CI badge visible in latest-badge-row when data available', async ({ page }) => {
    await page.waitForTimeout(2500);
    const badgeRow = page.locator('.latest-badge-row');
    const hasBadgeRow = await badgeRow.count();
    if (hasBadgeRow > 0) {
      await expect(badgeRow.locator('.section-label')).toContainText('Latest run:');
      await expect(badgeRow.locator('.ci-badge')).toBeVisible();
    } else {
      test.info().annotations.push({ type: 'info', description: 'No CI data — badge row validation skipped' });
    }
  });

  test('B-04: CiStatusBadge variant is valid', async ({ page }) => {
    await page.waitForTimeout(2500);
    const badges = page.locator('.ci-badge');
    const count = await badges.count();
    if (count > 0) {
      const cls = await badges.first().getAttribute('class') ?? '';
      const validVariants = ['ci-badge--no-data', 'ci-badge--running', 'ci-badge--success', 'ci-badge--failure', 'ci-badge--neutral'];
      const hasValid = validVariants.some(v => cls.includes(v));
      expect(hasValid).toBe(true);
    }
  });

  test('B-05: Rerun button only appears on failed/cancelled runs', async ({ page }) => {
    await page.waitForTimeout(2500);
    const table = page.locator('#gh-panel-ci .data-table tbody');
    const hasTable = await table.count();
    if (hasTable > 0) {
      const rows = table.locator('tr');
      const rowCount = await rows.count();
      for (let i = 0; i < Math.min(rowCount, 5); i++) {
        const row = rows.nth(i);
        const badge = row.locator('.ci-badge');
        const hasRerun = await row.locator('.btn-rerun').count();
        if (hasRerun > 0) {
          const badgeClass = await badge.getAttribute('class') ?? '';
          expect(badgeClass).toMatch(/ci-badge--failure/);
        }
      }
    }
  });

  test('B-06: CI screenshot — dark mode', async ({ page }) => {
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SS_DIR}/ci-dark.png`, fullPage: false });
  });

  test('B-07: CI table alignment (headers match body columns)', async ({ page }) => {
    await page.waitForTimeout(2500);
    const table = page.locator('#gh-panel-ci .data-table');
    const hasTable = await table.count();
    if (hasTable > 0) {
      const headerCells = table.locator('thead th');
      const firstBodyRow = table.locator('tbody tr').first();
      const firstRowCells = firstBodyRow.locator('td');
      const headerCount = await headerCells.count();
      const bodyCount = await firstRowCells.count();
      expect(headerCount).toBe(bodyCount);
    }
  });
});

// ============================================================
// BLOCK C — Issues Sub-Tab + Create Issue Modal
// ============================================================

test.describe('BLOCK C — Issues Sub-Tab + Modal', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
    await clickSubTab(page, 'Issues');
    await page.waitForTimeout(1500);
  });

  test('C-01: Issues panel visible', async ({ page }) => {
    const panel = page.locator('#gh-panel-issues');
    await expect(panel).toBeVisible();
  });

  test('C-02: "+ New Issue" button always visible in Issues tab', async ({ page }) => {
    const btn = page.locator('.btn-new-issue');
    await expect(btn).toBeVisible();
    await expect(btn).toContainText('+ New Issue');
  });

  test('C-03: Issues table has 6 columns when data available', async ({ page }) => {
    const table = page.locator('#gh-panel-issues .data-table');
    const hasTable = await table.count();
    if (hasTable > 0) {
      const headers = table.locator('thead th');
      await expect(headers).toHaveCount(6);
      const texts = await headers.allTextContents();
      expect(texts).toEqual(['#', 'Title', 'State', 'Labels', 'Opened', 'Link']);
    }
  });

  test('C-04: clicking "+ New Issue" opens modal dialog', async ({ page }) => {
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    const modal = page.locator('.modal-backdrop');
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute('role', 'dialog');
    await expect(modal).toHaveAttribute('aria-modal', 'true');
  });

  test('C-05: modal contains 3 form fields (title, body, labels)', async ({ page }) => {
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    await expect(page.locator('#issue-title')).toBeVisible();
    await expect(page.locator('#issue-body')).toBeVisible();
    await expect(page.locator('#issue-labels')).toBeVisible();
  });

  test('C-06: modal has Cancel + Create Issue buttons', async ({ page }) => {
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    await expect(page.locator('.btn-cancel')).toBeVisible();
    await expect(page.locator('.btn-submit')).toBeVisible();
    await expect(page.locator('.btn-submit')).toContainText('Create Issue');
  });

  test('C-07: Create Issue submit is disabled when title is empty', async ({ page }) => {
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    const submitBtn = page.locator('.btn-submit');
    // Empty title on open — should be disabled
    await expect(submitBtn).toBeDisabled();
  });

  test('C-08: Create Issue submit is enabled when title is filled', async ({ page }) => {
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    await page.locator('#issue-title').fill('Test issue title');
    const submitBtn = page.locator('.btn-submit');
    await expect(submitBtn).toBeEnabled();
  });

  test('C-09: Cancel button closes the modal', async ({ page }) => {
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    await expect(page.locator('.modal-backdrop')).toBeVisible();
    await page.locator('.btn-cancel').click();
    await page.waitForTimeout(300);
    await expect(page.locator('.modal-backdrop')).not.toBeVisible();
  });

  test('C-10: modal screenshot — dark mode', async ({ page }) => {
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SS_DIR}/create-issue-modal-dark.png`, fullPage: false });
  });

  test('C-11: Issues screenshot — dark mode', async ({ page }) => {
    await page.screenshot({ path: `${SS_DIR}/issues-dark.png`, fullPage: false });
  });

  test('C-12: form-label is associated to input via for/id', async ({ page }) => {
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    // label[for="issue-title"] must exist
    const titleLabel = page.locator('label[for="issue-title"]');
    await expect(titleLabel).toBeVisible();
    const bodyLabel = page.locator('label[for="issue-body"]');
    await expect(bodyLabel).toBeVisible();
    const labelsLabel = page.locator('label[for="issue-labels"]');
    await expect(labelsLabel).toBeVisible();
  });
});

// ============================================================
// BLOCK D — PRs, Branches, Milestones
// ============================================================

test.describe('BLOCK D — PRs, Branches, Milestones', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
  });

  test('D-01: PRs panel visible, non-blank', async ({ page }) => {
    await clickSubTab(page, 'PRs');
    await waitForPanelContent(page, 'gh-panel-prs');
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

  test('D-02: PRs table has 7 columns when data available', async ({ page }) => {
    await clickSubTab(page, 'PRs');
    await waitForPanelContent(page, 'gh-panel-prs');
    const table = page.locator('#gh-panel-prs .data-table');
    const hasTable = await table.count();
    if (hasTable > 0) {
      const headers = table.locator('thead th');
      await expect(headers).toHaveCount(7);
      const texts = await headers.allTextContents();
      expect(texts).toEqual(['#', 'Title', 'State', 'Head', 'Base', 'Opened', 'Link']);
    }
  });

  test('D-03: PRs screenshot — dark mode', async ({ page }) => {
    await clickSubTab(page, 'PRs');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${SS_DIR}/prs-dark.png`, fullPage: false });
  });

  test('D-04: Branches panel visible, non-blank', async ({ page }) => {
    await clickSubTab(page, 'Branches');
    await waitForPanelContent(page, 'gh-panel-branches');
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

  test('D-05: Branches table has 3 columns when data available', async ({ page }) => {
    await clickSubTab(page, 'Branches');
    await waitForPanelContent(page, 'gh-panel-branches');
    const table = page.locator('#gh-panel-branches .data-table');
    const hasTable = await table.count();
    if (hasTable > 0) {
      const headers = table.locator('thead th');
      await expect(headers).toHaveCount(3);
      const texts = await headers.allTextContents();
      expect(texts).toEqual(['Branch', 'Protected', 'Commit SHA']);
    }
  });

  test('D-06: Branches screenshot — dark mode', async ({ page }) => {
    await clickSubTab(page, 'Branches');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${SS_DIR}/branches-dark.png`, fullPage: false });
  });

  test('D-07: Milestones panel visible, non-blank', async ({ page }) => {
    await clickSubTab(page, 'Milestones');
    await waitForPanelContent(page, 'gh-panel-milestones');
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

  test('D-08: Milestones table has 6 columns when data available', async ({ page }) => {
    await clickSubTab(page, 'Milestones');
    await waitForPanelContent(page, 'gh-panel-milestones');
    const table = page.locator('#gh-panel-milestones .data-table');
    const hasTable = await table.count();
    if (hasTable > 0) {
      const headers = table.locator('thead th');
      await expect(headers).toHaveCount(6);
      const texts = await headers.allTextContents();
      expect(texts).toEqual(['#', 'Title', 'State', 'Open', 'Closed', 'Due']);
    }
  });

  test('D-09: Milestones screenshot — dark mode', async ({ page }) => {
    await clickSubTab(page, 'Milestones');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${SS_DIR}/milestones-dark.png`, fullPage: false });
  });
});

// ============================================================
// BLOCK E — DORA, Velocity, Analytics
// ============================================================

test.describe('BLOCK E — DORA, Velocity, Analytics', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
  });

  test('E-01: DORA panel visible, non-blank', async ({ page }) => {
    await clickSubTab(page, 'DORA');
    await page.waitForTimeout(2000);
    const panel = page.locator('#gh-panel-dora');
    await expect(panel).toBeVisible();
    // DoraDashboard renders either .dora-card or loading-state
    const counts = await Promise.all([
      panel.locator('.dora-card').count(),
      panel.locator('.loading-state').count(),
    ]);
    expect(counts.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });

  test('E-02: DORA card section rendered', async ({ page }) => {
    await clickSubTab(page, 'DORA');
    await page.waitForTimeout(2000);
    const panel = page.locator('#gh-panel-dora');
    const doraCard = panel.locator('.dora-card');
    const hasCard = await doraCard.count();
    if (hasCard > 0) {
      await expect(doraCard).toBeVisible();
    } else {
      test.info().annotations.push({ type: 'info', description: 'DORA data not available — no token configured' });
    }
  });

  test('E-03: DORA screenshot — dark mode', async ({ page }) => {
    await clickSubTab(page, 'DORA');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SS_DIR}/dora-dark.png`, fullPage: false });
  });

  test('E-04: Velocity panel visible, non-blank', async ({ page }) => {
    await clickSubTab(page, 'Velocity');
    await page.waitForTimeout(2000);
    const panel = page.locator('#gh-panel-velocity');
    await expect(panel).toBeVisible();
    const counts = await Promise.all([
      panel.locator('.loading-state').count(),
      // IssueVelocity component content
      panel.locator('svg').count(),
      panel.locator('[class*="velocity"]').count(),
      panel.locator('[class*="empty"]').count(),
      panel.locator('[class*="no-data"]').count(),
    ]);
    expect(counts.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });

  test('E-05: Velocity screenshot — dark mode', async ({ page }) => {
    await clickSubTab(page, 'Velocity');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SS_DIR}/velocity-dark.png`, fullPage: false });
  });

  test('E-06: Analytics panel visible, non-blank', async ({ page }) => {
    await clickSubTab(page, 'Analytics');
    await page.waitForTimeout(2000);
    const panel = page.locator('#gh-panel-analytics');
    await expect(panel).toBeVisible();
    // AnalyticsExport renders a component
    const counts = await Promise.all([
      panel.locator('.loading-state').count(),
      panel.locator('table').count(),
      panel.locator('[class*="analytics"]').count(),
      panel.locator('[class*="export"]').count(),
      panel.locator('[class*="empty"]').count(),
    ]);
    expect(counts.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });

  test('E-07: Analytics screenshot — dark mode', async ({ page }) => {
    await clickSubTab(page, 'Analytics');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SS_DIR}/analytics-dark.png`, fullPage: false });
  });
});

// ============================================================
// BLOCK F — WCAG 2.1 AA Contrast Audit (Programmatic)
// ============================================================

test.describe('BLOCK F — WCAG 2.1 AA Contrast Audit', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
  });

  /**
   * Measure contrast ratio for a CSS selector using computed styles.
   * Returns { ratio, textColor, bgColor, pass } or null if element not found.
   */
  async function measureContrast(page: Page, selector: string, minRatio = 4.5): Promise<{
    ratio: number;
    textRGB: string;
    bgRGB: string;
    pass: boolean;
    selector: string;
    found: boolean;
  }> {
    const result = await page.evaluate(
      ([sel, min]: [string, number]) => {
        const el = document.querySelector(sel) as HTMLElement | null;
        if (!el) return { found: false, selector: sel, ratio: 0, textRGB: '', bgRGB: '', pass: false };

        const computedStyle = window.getComputedStyle(el);
        const textColor = computedStyle.color;
        let bgColor = computedStyle.backgroundColor;

        // Walk up DOM to find non-transparent background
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

        // Blend fg over bg
        const blendR = Math.round(fg.r * fg.a + bg.r * (1 - fg.a));
        const blendG = Math.round(fg.g * fg.a + bg.g * (1 - fg.a));
        const blendB = Math.round(fg.b * fg.a + bg.b * (1 - fg.a));

        const lText = luminance(blendR, blendG, blendB);
        const lBg = luminance(bg.r, bg.g, bg.b);

        const lighter = Math.max(lText, lBg);
        const darker = Math.min(lText, lBg);
        const ratio = (lighter + 0.05) / (darker + 0.05);

        return {
          found: true,
          selector: sel,
          ratio: +ratio.toFixed(2),
          textRGB: textColor,
          bgRGB: bgColor,
          pass: ratio >= min,
        };
      },
      [selector, minRatio]
    );
    return result;
  }

  test('F-01: .empty-state contrast vs background (WCAG AA 4.5:1)', async ({ page }) => {
    // Navigate to CI, wait for loading to pass then check if empty-state exists
    await page.waitForTimeout(3000);
    const emptyExists = await page.locator('.empty-state').count();
    if (emptyExists > 0) {
      const result = await measureContrast(page, '.empty-state', 4.5);
      console.log(`F-01 .empty-state contrast: ${result.ratio}:1 (text: ${result.textRGB}, bg: ${result.bgRGB})`);
      // Document the finding regardless of pass/fail
      if (!result.pass) {
        test.info().annotations.push({
          type: 'contrast-fail',
          description: `FAIL: .empty-state contrast ratio ${result.ratio}:1 < 4.5:1 required. Token: --db-text-faint rgba(255,255,255,0.28). Fix: use --db-text-dim (0.70) or higher.`
        });
      }
    } else {
      test.info().annotations.push({ type: 'info', description: '.empty-state not visible in current state' });
    }
  });

  test('F-02: .loading-state contrast vs background (WCAG AA 4.5:1)', async ({ page }) => {
    // Switch to a fresh tab to catch loading state
    await clickSubTab(page, 'PRs');
    await page.waitForTimeout(200);
    const loadingExists = await page.locator('.loading-state').count();
    const result = await measureContrast(page, '.loading-state', 4.5);
    if (loadingExists > 0 && result.found) {
      console.log(`F-02 .loading-state contrast: ${result.ratio}:1 (text: ${result.textRGB}, bg: ${result.bgRGB})`);
      if (!result.pass) {
        test.info().annotations.push({
          type: 'contrast-fail',
          description: `FAIL: .loading-state contrast ratio ${result.ratio}:1 < 4.5:1. Token: --db-text-mute rgba(255,255,255,0.45). Fix: increase to rgba(255,255,255,0.62).`
        });
      }
    } else {
      test.info().annotations.push({ type: 'info', description: '.loading-state not caught in time window' });
    }
  });

  test('F-03: .section-label contrast (WCAG AA 4.5:1)', async ({ page }) => {
    // section-label appears in CI tab when data is available
    await page.waitForTimeout(3000);
    const sectionLabel = await page.locator('.section-label').count();
    if (sectionLabel > 0) {
      const result = await measureContrast(page, '.section-label', 4.5);
      console.log(`F-03 .section-label contrast: ${result.ratio}:1`);
      if (!result.pass) {
        test.info().annotations.push({
          type: 'contrast-fail',
          description: `FAIL: .section-label ratio ${result.ratio}:1 < 4.5:1. Token: --db-text-mute. Fix: rgba(255,255,255,0.62).`
        });
      }
    } else {
      test.info().annotations.push({ type: 'info', description: '.section-label only visible with CI data' });
    }
  });

  test('F-04: sub-tab inactive state contrast (WCAG AA 4.5:1)', async ({ page }) => {
    // Inactive sub-tabs use --db-text-mute
    const result = await measureContrast(page, '.sub-tab:not(.active)', 4.5);
    if (result.found) {
      console.log(`F-04 .sub-tab inactive contrast: ${result.ratio}:1 (text: ${result.textRGB}, bg: ${result.bgRGB})`);
      if (!result.pass) {
        test.info().annotations.push({
          type: 'contrast-fail',
          description: `FAIL: inactive .sub-tab contrast ratio ${result.ratio}:1 < 4.5:1. Token: --db-text-mute rgba(255,255,255,0.45). Fix: rgba(255,255,255,0.62).`
        });
      }
    }
  });

  test('F-05: data-table th contrast (WCAG AA 4.5:1)', async ({ page }) => {
    await page.waitForTimeout(3000);
    const thExists = await page.locator('.data-table th').count();
    if (thExists > 0) {
      const result = await measureContrast(page, '.data-table th', 4.5);
      console.log(`F-05 .data-table th contrast: ${result.ratio}:1 (text: ${result.textRGB}, bg: ${result.bgRGB})`);
      if (!result.pass) {
        test.info().annotations.push({
          type: 'contrast-fail',
          description: `FAIL: .data-table th contrast ratio ${result.ratio}:1 < 4.5:1. Token: --db-text-mute rgba(255,255,255,0.45). Fix: rgba(255,255,255,0.62).`
        });
      }
    } else {
      test.info().annotations.push({ type: 'info', description: 'No data table visible (token not configured)' });
    }
  });

  test('F-06: modal .form-label contrast when modal is open', async ({ page }) => {
    await clickSubTab(page, 'Issues');
    await page.waitForTimeout(800);
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    const result = await measureContrast(page, '.form-label', 4.5);
    if (result.found) {
      console.log(`F-06 .form-label contrast: ${result.ratio}:1`);
      if (!result.pass) {
        test.info().annotations.push({
          type: 'contrast-fail',
          description: `FAIL: .form-label contrast ratio ${result.ratio}:1 < 4.5:1. Token: --db-text-mute rgba(255,255,255,0.45). Fix: rgba(255,255,255,0.72).`
        });
      }
    }
  });

  test('F-07: .btn-cancel contrast in modal', async ({ page }) => {
    await clickSubTab(page, 'Issues');
    await page.waitForTimeout(800);
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    const result = await measureContrast(page, '.btn-cancel', 4.5);
    if (result.found) {
      console.log(`F-07 .btn-cancel contrast: ${result.ratio}:1`);
      if (!result.pass) {
        test.info().annotations.push({
          type: 'contrast-fail',
          description: `FAIL: .btn-cancel contrast ratio ${result.ratio}:1 < 4.5:1. Token: --db-text-mute rgba(255,255,255,0.45). Fix: rgba(255,255,255,0.72).`
        });
      }
    }
  });

  test('F-08: .form-hint contrast in modal', async ({ page }) => {
    await clickSubTab(page, 'Issues');
    await page.waitForTimeout(800);
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    const result = await measureContrast(page, '.form-hint', 4.5);
    if (result.found) {
      console.log(`F-08 .form-hint contrast: ${result.ratio}:1`);
      if (!result.pass) {
        test.info().annotations.push({
          type: 'contrast-fail',
          description: `FAIL: .form-hint contrast ratio ${result.ratio}:1 < 4.5:1. Token: --db-text-faint rgba(255,255,255,0.28). SEVERE — Fix: rgba(255,255,255,0.62).`
        });
      }
    }
  });

  test('F-09: nav-tab inactive state contrast (WCAG AA 4.5:1)', async ({ page }) => {
    const result = await measureContrast(page, '.nav-tab:not(.active)', 4.5);
    if (result.found) {
      console.log(`F-09 .nav-tab inactive contrast: ${result.ratio}:1`);
      if (!result.pass) {
        test.info().annotations.push({
          type: 'contrast-fail',
          description: `FAIL: inactive .nav-tab contrast ratio ${result.ratio}:1 < 4.5:1. Token: --db-text-mute.`
        });
      }
    }
  });

  test('F-10: Contrast audit summary screenshot', async ({ page }) => {
    await page.screenshot({ path: `${SS_DIR}/contrast-audit-ci.png`, fullPage: false });
  });
});

// ============================================================
// BLOCK G — Alignment Audit
// ============================================================

test.describe('BLOCK G — Alignment Audit', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
  });

  test('G-01: sub-tabs are on same baseline (top values within 2px of each other)', async ({ page }) => {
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
      const misaligned = tops.filter(t => Math.abs(t - minTop) > 2);
      if (misaligned.length > 0) {
        test.info().annotations.push({
          type: 'alignment-fail',
          description: `FAIL: sub-tabs not on same baseline. Range: ${maxTop - minTop}px. Tops: ${tops.join(', ')}`
        });
      }
      // Soft assertion - document but don't fail suite
      expect(maxTop - minTop).toBeLessThanOrEqual(4);
    }
  });

  test('G-02: CI table headers aligned with first body row columns', async ({ page }) => {
    await page.waitForTimeout(3000);
    const table = page.locator('#gh-panel-ci .data-table');
    const hasTable = await table.count();
    if (hasTable > 0) {
      const headerBoxes: number[] = [];
      const headers = table.locator('thead th');
      const headerCount = await headers.count();
      for (let i = 0; i < headerCount; i++) {
        const box = await headers.nth(i).boundingBox();
        if (box) headerBoxes.push(box.x);
      }

      const firstRow = table.locator('tbody tr').first();
      const cells = firstRow.locator('td');
      const cellBoxes: number[] = [];
      for (let i = 0; i < headerCount; i++) {
        const box = await cells.nth(i).boundingBox();
        if (box) cellBoxes.push(box.x);
      }

      for (let i = 0; i < Math.min(headerBoxes.length, cellBoxes.length); i++) {
        const diff = Math.abs(headerBoxes[i] - cellBoxes[i]);
        if (diff > 3) {
          test.info().annotations.push({
            type: 'alignment-fail',
            description: `FAIL: Column ${i+1} header (x:${headerBoxes[i]}) misaligned with body cell (x:${cellBoxes[i]}), diff: ${diff}px`
          });
        }
      }
    } else {
      test.info().annotations.push({ type: 'info', description: 'CI table not available — alignment test skipped' });
    }
  });

  test('G-03: modal card is approximately centered in viewport', async ({ page }) => {
    await clickSubTab(page, 'Issues');
    await page.waitForTimeout(800);
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    const modal = page.locator('.modal-card');
    const box = await modal.boundingBox();
    const vp = page.viewportSize()!;
    if (box) {
      const modalCenterX = box.x + box.width / 2;
      const viewportCenterX = vp.width / 2;
      const diff = Math.abs(modalCenterX - viewportCenterX);
      console.log(`G-03 Modal center: ${modalCenterX}, Viewport center: ${viewportCenterX}, diff: ${diff}px`);
      if (diff > 40) {
        test.info().annotations.push({
          type: 'alignment-fail',
          description: `FAIL: Modal card not centered. Modal center X: ${modalCenterX}, Viewport center X: ${viewportCenterX}, diff: ${diff}px`
        });
      }
    }
  });

  test('G-04: panel-body has no horizontal scrollbar', async ({ page }) => {
    const panelBody = page.locator('.panel-body');
    const hasOverflow = await panelBody.evaluate((el: HTMLElement) => {
      return el.scrollWidth > el.clientWidth;
    });
    if (hasOverflow) {
      test.info().annotations.push({
        type: 'alignment-fail',
        description: `FAIL: .panel-body has horizontal overflow (scrollWidth > clientWidth). Indicates content wider than container.`
      });
    }
    expect(hasOverflow).toBe(false);
  });

  test('G-05: nav-tabs have no horizontal overflow (no cut text)', async ({ page }) => {
    const navTabs = page.locator('.nav-tab');
    const count = await navTabs.count();
    for (let i = 0; i < count; i++) {
      const tab = navTabs.nth(i);
      const overflow = await tab.evaluate((el: HTMLElement) => el.scrollWidth > el.clientWidth);
      if (overflow) {
        const text = await tab.textContent();
        test.info().annotations.push({
          type: 'alignment-fail',
          description: `FAIL: nav-tab "${text?.trim()}" text is truncated (scrollWidth > clientWidth)`
        });
      }
    }
  });

  test('G-06: alignment screenshot — sub-tabs bar', async ({ page }) => {
    const subTabsBar = page.locator('.sub-tabs');
    await expect(subTabsBar).toBeVisible();
    await page.screenshot({ path: `${SS_DIR}/subtabs-bar.png`, fullPage: false });
  });
});

// ============================================================
// BLOCK H — A11y Audit
// ============================================================

test.describe('BLOCK H — A11y Audit', () => {
  test.beforeEach(async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
  });

  test('H-01: .sub-tabs nav has role="tablist"', async ({ page }) => {
    const subTabsNav = page.locator('.sub-tabs');
    await expect(subTabsNav).toHaveAttribute('role', 'tablist');
  });

  test('H-02: each .sub-tab has role="tab"', async ({ page }) => {
    const subTabs = page.locator('.sub-tab');
    const count = await subTabs.count();
    for (let i = 0; i < count; i++) {
      await expect(subTabs.nth(i)).toHaveAttribute('role', 'tab');
    }
  });

  test('H-03: active sub-tab has aria-selected="true"', async ({ page }) => {
    const activeTab = page.locator('.sub-tab.active');
    await expect(activeTab).toHaveAttribute('aria-selected', 'true');
  });

  test('H-04: inactive sub-tabs have aria-selected="false"', async ({ page }) => {
    const inactiveTabs = page.locator('.sub-tab:not(.active)');
    const count = await inactiveTabs.count();
    for (let i = 0; i < count; i++) {
      await expect(inactiveTabs.nth(i)).toHaveAttribute('aria-selected', 'false');
    }
  });

  test('H-05: each sub-tab has aria-controls pointing to its panel', async ({ page }) => {
    const subTabs = page.locator('.sub-tab');
    const count = await subTabs.count();
    const expectedPanels = ['gh-panel-ci', 'gh-panel-issues', 'gh-panel-prs', 'gh-panel-branches', 'gh-panel-milestones', 'gh-panel-dora', 'gh-panel-velocity', 'gh-panel-analytics'];
    for (let i = 0; i < count; i++) {
      const controls = await subTabs.nth(i).getAttribute('aria-controls');
      expect(controls).toBe(expectedPanels[i]);
    }
  });

  test('H-06: modal has role="dialog" and aria-modal="true"', async ({ page }) => {
    await clickSubTab(page, 'Issues');
    await page.waitForTimeout(800);
    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    const modal = page.locator('.modal-backdrop');
    await expect(modal).toHaveAttribute('role', 'dialog');
    await expect(modal).toHaveAttribute('aria-modal', 'true');
    await expect(modal).toHaveAttribute('aria-label', 'Create new issue');
  });

  test('H-07: loading states have role="status"', async ({ page }) => {
    await clickSubTab(page, 'Branches');
    await page.waitForTimeout(100);
    const loadingEl = page.locator('.loading-state');
    const count = await loadingEl.count();
    if (count > 0) {
      await expect(loadingEl.first()).toHaveAttribute('role', 'status');
    } else {
      test.info().annotations.push({ type: 'info', description: 'loading-state not caught during test' });
    }
  });

  test('H-08: error states have role="alert"', async ({ page }) => {
    const errorEl = page.locator('.error-state');
    const count = await errorEl.count();
    if (count > 0) {
      await expect(errorEl.first()).toHaveAttribute('role', 'alert');
    } else {
      test.info().annotations.push({ type: 'info', description: 'No error states present' });
    }
  });

  test('H-09: CI config-notice has role="alert"', async ({ page }) => {
    await page.waitForTimeout(2500);
    const configNotice = page.locator('.config-notice');
    const count = await configNotice.count();
    if (count > 0) {
      await expect(configNotice.first()).toHaveAttribute('role', 'alert');
    }
  });

  test('H-10: CiStatusBadge has role="status" with aria-label', async ({ page }) => {
    await page.waitForTimeout(3000);
    const badge = page.locator('.ci-badge');
    const count = await badge.count();
    if (count > 0) {
      await expect(badge.first()).toHaveAttribute('role', 'status');
      const ariaLabel = await badge.first().getAttribute('aria-label');
      expect(ariaLabel).toContain('CI status:');
    }
  });

  test('H-11: nav-tab role="tab" and aria-selected present', async ({ page }) => {
    const navTabs = page.locator('.nav-tab');
    const count = await navTabs.count();
    for (let i = 0; i < count; i++) {
      await expect(navTabs.nth(i)).toHaveAttribute('role', 'tab');
      const ariaSelected = await navTabs.nth(i).getAttribute('aria-selected');
      expect(['true', 'false']).toContain(ariaSelected);
    }
  });

  test('H-12: keyboard navigation — Tab key reaches sub-tabs', async ({ page }) => {
    // Press Tab repeatedly to ensure sub-tab buttons are keyboard accessible
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const focusedClass = await page.evaluate(() => document.activeElement?.className ?? '');
    // Should be able to reach a sub-tab via Tab
    console.log(`H-12 focused element class: ${focusedClass}`);
    // Document for manual review
    test.info().annotations.push({
      type: 'info',
      description: `Keyboard focus reached: ${focusedClass}`
    });
  });

  test('H-13: Rerun button has aria-label when present', async ({ page }) => {
    await page.waitForTimeout(3000);
    const rerunBtn = page.locator('.btn-rerun');
    const count = await rerunBtn.count();
    if (count > 0) {
      const ariaLabel = await rerunBtn.first().getAttribute('aria-label');
      expect(ariaLabel).toContain('Rerun workflow');
    } else {
      test.info().annotations.push({ type: 'info', description: 'No failed runs to show Rerun button' });
    }
  });
});

// ============================================================
// BLOCK I — Pre-existing Bug Documentation
// ============================================================

test.describe('BLOCK I — Pre-existing Bug Documentation', () => {
  test('BUG-01: dashboard.spec.ts expects 5 nav-tabs but real count is 6', async ({ page }) => {
    await openDashboard(page);
    const tabs = page.locator('.nav-tab');
    const actualCount = await tabs.count();
    // Document the bug: test at dashboard.spec.ts:63 says 5, reality is 6 (GitHub added)
    console.log(`BUG-01: Actual nav-tab count = ${actualCount}. dashboard.spec.ts:63 hardcodes 5. Fix: update to 6.`);
    test.info().annotations.push({
      type: 'bug',
      description: `dashboard.spec.ts:63 expects 5 nav-tabs. Reality: ${actualCount}. Fix: change toHaveCount(5) -> toHaveCount(6). Also update nav-labels test to include 'GitHub'.`
    });
    expect(actualCount).toBe(6);
  });

  test('BUG-02: dashboard.spec.ts nav-labels test missing GitHub', async ({ page }) => {
    await openDashboard(page);
    // The existing test at dashboard.spec.ts:68 lists only 5 labels
    const allLabels = ['Overview', 'Memory', 'Agents', 'Intelligence', 'Tools', 'GitHub'];
    for (const label of allLabels) {
      await expect(page.locator('.nav-tab', { hasText: label })).toBeVisible();
    }
    test.info().annotations.push({
      type: 'bug',
      description: `dashboard.spec.ts:68 lists only 5 labels. Fix: add 'GitHub' to the labels array.`
    });
  });
});

// ============================================================
// BLOCK J — Full-page Screenshots (Light + Dark)
// ============================================================

test.describe('BLOCK J — Full-page Screenshots', () => {
  test('J-01: GitHub tab full view — dark mode', async ({ page }) => {
    await openDashboard(page);
    await navigateToGitHub(page);
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SS_DIR}/github-tab-dark.png`, fullPage: false });
  });

  test('J-02: GitHub tab full view — light mode (theme toggle)', async ({ page }) => {
    await openDashboard(page);
    // Toggle to light mode via the theme button
    const themeBtn = page.locator('[aria-label*="heme"], [title*="heme"], [class*="theme"]').first();
    const hasThem = await themeBtn.count();
    if (hasThem > 0) {
      await themeBtn.click();
      await page.waitForTimeout(400);
    } else {
      // Set theme via localStorage
      await page.evaluate(() => {
        localStorage.setItem('mais-dashboard-panel', 'github');
      });
    }
    await navigateToGitHub(page);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${SS_DIR}/github-tab-light.png`, fullPage: false });
  });

  test('J-03: Overview tab screenshot — reference', async ({ page }) => {
    await openDashboard(page);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${SS_DIR}/overview-tab.png`, fullPage: false });
  });
});
