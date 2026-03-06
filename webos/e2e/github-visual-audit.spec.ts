import { test, expect } from '@playwright/test';
import path from 'path';

// ============================================================
// MAIS WebOS E2E — GitHub Panel Full Visual Audit
// Covers: GH-CAP / GH-NAV / GH-TOKEN / GH-FUNC / GH-A11Y / GH-CONTRAST / GH-VISUAL / GH-FONT
// ============================================================

const SHOTS = path.resolve('./e2e/screenshots');
const BOOT_WAIT = 1500;

// ---- Helpers ----

async function revealDock(page: import('@playwright/test').Page): Promise<void> {
  const viewport = page.viewportSize()!;
  await page.mouse.move(viewport.width / 2, viewport.height - 2);
  await page.waitForTimeout(400);
}

async function openApp(page: import('@playwright/test').Page, appId: string): Promise<void> {
  await revealDock(page);
  const icon = page.locator(`#os-dock-container [data-app-id="${appId}"]`);
  await expect(icon).toBeVisible();
  await icon.click({ force: true });
  await page.waitForTimeout(800);
}

async function openGithubTab(page: import('@playwright/test').Page): Promise<void> {
  await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
  await page.waitForTimeout(800);
}

async function openSubTab(page: import('@playwright/test').Page, label: string): Promise<void> {
  await page.locator('.sub-tab', { hasText: label }).click();
  await page.waitForTimeout(600);
}

// ============================================================
// GH-CAP: Screenshot capture — all 8 sub-tabs
// ============================================================

test.describe('GH-CAP: Screenshot capture — all 8 sub-tabs', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openApp(page, 'mais-dashboard');
    await openGithubTab(page);
  });

  test('GH-CAP-01: CI tab screenshot', async ({ page }) => {
    // CI is default active sub-tab
    const panel = page.locator('#gh-panel-ci');
    await expect(panel).toBeVisible();
    await expect(page.locator('.github-panel')).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/gh-01-ci.png` });
  });

  test('GH-CAP-02: Issues tab screenshot', async ({ page }) => {
    await openSubTab(page, 'Issues');
    const panel = page.locator('#gh-panel-issues');
    await expect(panel).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/gh-02-issues.png` });
  });

  test('GH-CAP-03: PRs tab screenshot', async ({ page }) => {
    await openSubTab(page, 'PRs');
    const panel = page.locator('#gh-panel-prs');
    await expect(panel).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/gh-03-prs.png` });
  });

  test('GH-CAP-04: Branches tab screenshot', async ({ page }) => {
    await openSubTab(page, 'Branches');
    const panel = page.locator('#gh-panel-branches');
    await expect(panel).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/gh-04-branches.png` });
  });

  test('GH-CAP-05: Milestones tab screenshot', async ({ page }) => {
    await openSubTab(page, 'Milestones');
    const panel = page.locator('#gh-panel-milestones');
    await expect(panel).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/gh-05-milestones.png` });
  });

  test('GH-CAP-06: DORA tab screenshot', async ({ page }) => {
    await openSubTab(page, 'DORA');
    const panel = page.locator('#gh-panel-dora');
    await expect(panel).toBeVisible();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SHOTS}/gh-06-dora.png` });
  });

  test('GH-CAP-07: Velocity tab screenshot', async ({ page }) => {
    await openSubTab(page, 'Velocity');
    const panel = page.locator('#gh-panel-velocity');
    await expect(panel).toBeVisible();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SHOTS}/gh-07-velocity.png` });
  });

  test('GH-CAP-08: Analytics tab screenshot', async ({ page }) => {
    await openSubTab(page, 'Analytics');
    const panel = page.locator('#gh-panel-analytics');
    await expect(panel).toBeVisible();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SHOTS}/gh-08-analytics.png` });
  });
});

// ============================================================
// GH-NAV: Navigation structure
// ============================================================

test.describe('GH-NAV: Navigation structure', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openApp(page, 'mais-dashboard');
    await openGithubTab(page);
  });

  test('GH-NAV-01: CI is default active, 8 sub-tabs present', async ({ page }) => {
    const subTabs = page.locator('.sub-tab');
    await expect(subTabs).toHaveCount(8);

    const activeTab = page.locator('.sub-tab.active');
    await expect(activeTab).toHaveCount(1);
    const activeText = await activeTab.textContent();
    expect(activeText?.trim()).toBe('CI');

    await page.screenshot({ path: `${SHOTS}/gh-nav-01-state.png` });
  });

  test('GH-NAV-02: Tab switch updates active, only 1 active at a time', async ({ page }) => {
    const tabs = ['Issues', 'PRs', 'Branches', 'Milestones', 'DORA', 'Velocity', 'Analytics'];
    for (const label of tabs) {
      await openSubTab(page, label);
      const active = page.locator('.sub-tab.active');
      await expect(active).toHaveCount(1);
      const activeText = await active.textContent();
      expect(activeText?.trim()).toBe(label);
    }
  });

  test('GH-NAV-03: Keyboard focus visible on sub-tab', async ({ page }) => {
    const firstSubTab = page.locator('.sub-tab').first();
    await firstSubTab.focus();
    await page.screenshot({ path: `${SHOTS}/gh-nav-03-focus.png` });

    const focused = await page.evaluate(() => document.activeElement?.className);
    expect(focused).toContain('sub-tab');
  });
});

// ============================================================
// GH-TOKEN: Error/config states
// ============================================================

test.describe('GH-TOKEN: Config and error states', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openApp(page, 'mais-dashboard');
    await openGithubTab(page);
  });

  test('GH-TOKEN-01: CI tab shows configured state or config-notice', async ({ page }) => {
    await page.waitForTimeout(2000);
    const configNotice = page.locator('#gh-panel-ci .config-notice');
    const dataTable = page.locator('#gh-panel-ci .data-table');
    const emptyState = page.locator('#gh-panel-ci .empty-state');
    const errorState = page.locator('#gh-panel-ci .error-state');

    const total = (await configNotice.count()) + (await dataTable.count()) + (await emptyState.count()) + (await errorState.count());
    expect(total).toBeGreaterThan(0);
    await page.screenshot({ path: `${SHOTS}/gh-token-01-ci.png` });
  });

  test('GH-TOKEN-02: Each sub-tab shows at least one valid state (no blank)', async ({ page }) => {
    const panels: Array<{ label: string; panelId: string }> = [
      { label: 'CI', panelId: 'gh-panel-ci' },
      { label: 'Issues', panelId: 'gh-panel-issues' },
      { label: 'PRs', panelId: 'gh-panel-prs' },
      { label: 'Branches', panelId: 'gh-panel-branches' },
      { label: 'Milestones', panelId: 'gh-panel-milestones' },
      { label: 'DORA', panelId: 'gh-panel-dora' },
      { label: 'Velocity', panelId: 'gh-panel-velocity' },
      { label: 'Analytics', panelId: 'gh-panel-analytics' },
    ];

    for (const { label, panelId } of panels) {
      if (label !== 'CI') await openSubTab(page, label);
      await page.waitForTimeout(800);

      const panel = page.locator(`#${panelId}`);
      await expect(panel).toBeVisible();
      const text = await panel.textContent();
      expect(text?.trim().length).toBeGreaterThan(0);
    }
  });

  test('GH-TOKEN-03: Issues tab shows data, error, or loading state', async ({ page }) => {
    await openSubTab(page, 'Issues');
    await page.waitForTimeout(2000);

    const issuesPanel = page.locator('#gh-panel-issues');
    await expect(issuesPanel).toBeVisible();

    // toolbar always present
    await expect(issuesPanel.locator('.tab-toolbar')).toBeVisible();

    const states = ['.loading-state', '.error-state', '.data-table', '.empty-state'];
    let found = 0;
    for (const sel of states) {
      found += await issuesPanel.locator(sel).count();
    }
    expect(found).toBeGreaterThan(0);

    await page.screenshot({ path: `${SHOTS}/gh-token-03-issues.png` });
  });
});

// ============================================================
// GH-FUNC: Functional tests
// ============================================================

test.describe('GH-FUNC: Functional tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openApp(page, 'mais-dashboard');
    await openGithubTab(page);
  });

  test('GH-FUNC-01: New Issue button opens modal', async ({ page }) => {
    await openSubTab(page, 'Issues');
    await page.waitForTimeout(600);

    const newIssueBtn = page.locator('.btn-new-issue');
    await expect(newIssueBtn).toBeVisible();
    await newIssueBtn.click();
    await page.waitForTimeout(400);

    await expect(page.locator('.modal-backdrop')).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/gh-func-01-modal.png` });
  });

  test('GH-FUNC-02: Modal cancel closes it', async ({ page }) => {
    await openSubTab(page, 'Issues');
    await page.waitForTimeout(600);

    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);
    await expect(page.locator('.modal-backdrop')).toHaveCount(1);

    await page.locator('.btn-cancel').click();
    await page.waitForTimeout(400);
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);

    await page.screenshot({ path: `${SHOTS}/gh-func-02-closed.png` });
  });

  test('GH-FUNC-03: Submit disabled when title empty, enabled after fill', async ({ page }) => {
    await openSubTab(page, 'Issues');
    await page.waitForTimeout(600);

    await page.locator('.btn-new-issue').click();
    await page.waitForTimeout(300);

    const submitBtn = page.locator('.btn-submit');
    await expect(submitBtn).toBeDisabled();

    await page.locator('#issue-title').fill('Test Issue Title');
    await page.waitForTimeout(200);
    await expect(submitBtn).toBeEnabled();

    await page.locator('.btn-cancel').click();
  });

  test('GH-FUNC-04: Rerun button visible on failed/cancelled runs', async ({ page }) => {
    await page.waitForTimeout(3000);

    const rerunBtns = page.locator('.btn-rerun');
    const count = await rerunBtns.count();

    if (count > 0) {
      await expect(rerunBtns.first()).toBeVisible();
      await page.screenshot({ path: `${SHOTS}/gh-func-04-rerun.png` });
    } else {
      test.info().annotations.push({
        type: 'RUNNABILITY_GAP',
        description: 'GH-FUNC-04: No failed/cancelled CI runs. Rerun button not testable.',
      });
    }
  });

  test('GH-FUNC-05: CI auto-refresh — panel still visible after 31s', async ({ page }) => {
    test.setTimeout(45000);
    await expect(page.locator('.github-panel')).toBeVisible();
    await page.waitForTimeout(31000);
    await expect(page.locator('.github-panel')).toBeVisible();
    await expect(page.locator('#gh-panel-ci')).toBeVisible();
  });
});

// ============================================================
// GH-A11Y: Accessibility
// ============================================================

test.describe('GH-A11Y: Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openApp(page, 'mais-dashboard');
    await openGithubTab(page);
  });

  test('GH-A11Y-01: All sub-tabs have role=tab and aria-selected', async ({ page }) => {
    const subTabs = page.locator('.sub-tab');
    const count = await subTabs.count();
    expect(count).toBe(8);

    for (let i = 0; i < count; i++) {
      const tab = subTabs.nth(i);
      await expect(tab).toHaveAttribute('role', 'tab');
      const ariaSelected = await tab.getAttribute('aria-selected');
      expect(['true', 'false']).toContain(ariaSelected);
    }
  });

  test('GH-A11Y-02: Only 1 sub-tab aria-selected=true at a time', async ({ page }) => {
    const selected = page.locator('.sub-tab[aria-selected="true"]');
    await expect(selected).toHaveCount(1);

    await openSubTab(page, 'PRs');
    await expect(selected).toHaveCount(1);
    const text = await selected.textContent();
    expect(text?.trim()).toBe('PRs');
  });

  test('GH-A11Y-03: Active tabpanel has role=tabpanel', async ({ page }) => {
    const panel = page.locator('#gh-panel-ci');
    await expect(panel).toHaveAttribute('role', 'tabpanel');

    await openSubTab(page, 'Issues');
    const issuesPanel = page.locator('#gh-panel-issues');
    await expect(issuesPanel).toHaveAttribute('role', 'tabpanel');
  });

  test('GH-A11Y-04: data-table has aria-label when rendered', async ({ page }) => {
    await page.waitForTimeout(2500);

    const tables = page.locator('.github-panel .data-table');
    const tableCount = await tables.count();

    if (tableCount > 0) {
      const ariaLabel = await tables.first().getAttribute('aria-label');
      expect(ariaLabel).not.toBeNull();
      expect(ariaLabel!.length).toBeGreaterThan(0);
    } else {
      test.info().annotations.push({
        type: 'RUNNABILITY_GAP',
        description: 'GH-A11Y-04: No data tables rendered. Aria-label untestable.',
      });
    }
  });
});

// ============================================================
// GH-CONTRAST: Computed contrast ratios (alpha-blended)
// ============================================================

test.describe('GH-CONTRAST: Computed contrast ratios', () => {
  test('GH-CONTRAST-01: --db-text-faint and --db-text-mute ratios document known P0/P1', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openApp(page, 'mais-dashboard');
    await openGithubTab(page);

    const result = await page.evaluate(() => {
      function linearize(c: number): number {
        const s = c / 255;
        return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      }
      function luminance(r: number, g: number, b: number): number {
        return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
      }
      function contrastRatio(l1: number, l2: number): number {
        const [a, b] = l1 > l2 ? [l1, l2] : [l2, l1];
        return (a + 0.05) / (b + 0.05);
      }
      function blend(fgR: number, fgG: number, fgB: number, alpha: number, bgR: number, bgG: number, bgB: number) {
        return {
          r: Math.round(alpha * fgR + (1 - alpha) * bgR),
          g: Math.round(alpha * fgG + (1 - alpha) * bgG),
          b: Math.round(alpha * fgB + (1 - alpha) * bgB),
        };
      }

      // Effective background: rgba(16,16,40,0.95) on black
      const bg = blend(16, 16, 40, 0.95, 0, 0, 0);
      const bgLum = luminance(bg.r, bg.g, bg.b);

      const tokens = [
        { name: '--db-text-faint', alpha: 0.28 },
        { name: '--db-text-mute',  alpha: 0.45 },
        { name: '--db-text-dim',   alpha: 0.70 },
        { name: '--db-text',       alpha: 0.92 },
      ];

      return tokens.map(t => {
        const fg = blend(255, 255, 255, t.alpha, bg.r, bg.g, bg.b);
        const ratio = contrastRatio(luminance(fg.r, fg.g, fg.b), bgLum);
        return { name: t.name, alpha: t.alpha, ratio: Math.round(ratio * 100) / 100 };
      });
    });

    const faint = result.find(r => r.name === '--db-text-faint')!;
    const mute = result.find(r => r.name === '--db-text-mute')!;

    // Known P0 — faint < 3.5:1 (documents the failure)
    expect(faint.ratio).toBeLessThan(3.5);
    // Known P1 — mute < 4.5:1 (WCAG AA)
    expect(mute.ratio).toBeLessThan(4.5);

    test.info().annotations.push({
      type: 'contrast-table',
      description: result.map(r =>
        `${r.name} (${r.alpha}α): ${r.ratio}:1 — ${r.ratio >= 4.5 ? 'PASS' : r.ratio >= 3.0 ? 'P1-FAIL' : 'P0-FAIL'}`
      ).join(' | '),
    });
  });
});

// ============================================================
// GH-VISUAL: Visual consistency
// ============================================================

test.describe('GH-VISUAL: Visual consistency', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openApp(page, 'mais-dashboard');
    await openGithubTab(page);
  });

  test('GH-VISUAL-01: Full page screenshot — GitHub panel', async ({ page }) => {
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SHOTS}/gh-visual-01-full.png`, fullPage: false });
  });

  test('GH-VISUAL-02: Dark mode confirmed (data-theme attribute)', async ({ page }) => {
    const dashboard = page.locator('.mais-dashboard');
    const theme = await dashboard.getAttribute('data-theme');
    test.info().annotations.push({ type: 'theme-state', description: `data-theme="${theme}"` });
    await page.screenshot({ path: `${SHOTS}/gh-visual-02-dark.png` });
  });

  test('GH-VISUAL-03: Light mode via TopPanel toggle', async ({ page }) => {
    const themeBtn = page.locator('#os-top-panel button[aria-label*="heme"]');
    const btnCount = await themeBtn.count();

    if (btnCount > 0) {
      await themeBtn.first().click();
      await page.waitForTimeout(600);
      const theme = await page.locator('.mais-dashboard').getAttribute('data-theme');
      test.info().annotations.push({ type: 'theme-after-toggle', description: `data-theme="${theme}"` });
    } else {
      test.info().annotations.push({
        type: 'RUNNABILITY_GAP',
        description: 'GH-VISUAL-03: Theme toggle button not found. Skipped.',
      });
    }
    await page.screenshot({ path: `${SHOTS}/gh-visual-03-light.png` });
  });
});

// ============================================================
// GH-FONT: Typography
// ============================================================

test.describe('GH-FONT: Typography', () => {
  test('GH-FONT-01: Font family — DM Sans vs Inter audit', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openApp(page, 'mais-dashboard');
    await openGithubTab(page);

    const fontFamily = await page.evaluate(() => {
      const el = document.querySelector('.mais-dashboard');
      return el ? getComputedStyle(el).fontFamily : 'NOT_FOUND';
    });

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
  });
});
