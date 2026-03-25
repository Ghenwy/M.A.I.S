/**
 * E2E: MaiStack permission mode cycling button (G-6)
 *
 * Verifies the 4-mode cycle (bypass -> acceptEdits -> plan -> default -> bypass)
 * using the button.perm-toggle design introduced in the no-fork architecture.
 *
 * NOTE: permissionMode persists via SettingsService across runs.
 * All tests that require a known starting state call resetToBypass() first.
 *
 * Requirements:
 * - Dev server at http://localhost:5173
 * - Screenshots saved to e2e/screenshots/
 */
import { test, expect } from '@playwright/test';
import type { Page, Locator } from '@playwright/test';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const BOOT_WAIT = 2000;
const SCREENSHOTS_DIR = 'e2e/screenshots';

/**
 * Open MaiStack using JS evaluate to bypass viewport restriction.
 * The dock auto-hides via CSS transform; the item exists in the DOM
 * but may be off-screen. Dispatching a synthetic click works reliably.
 */
async function openMaiStack(page: Page): Promise<void> {
  const launched = await page.evaluate(() => {
    const dockBtn = document.querySelector(
      '#os-dock-container [data-app-id="maistack"]'
    ) as HTMLElement | null;
    if (dockBtn) {
      dockBtn.click();
      return true;
    }
    const icon = document.querySelector('[data-app-id="maistack"]') as HTMLElement | null;
    if (icon) {
      icon.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
      return true;
    }
    return false;
  });
  if (!launched) {
    throw new Error('MaiStack launcher not found in DOM');
  }
  await page.waitForTimeout(1500);
}

async function getPermButton(page: Page): Promise<Locator> {
  return page.locator('button.perm-toggle');
}

/** Click and wait for Svelte 5 reactive flush (100ms is enough for $state propagation). */
async function clickAndFlush(btn: Locator, page: Page): Promise<void> {
  await btn.click();
  await page.waitForTimeout(100);
}

/**
 * Cycles the button until bypass mode is reached.
 * Needed because permissionMode persists across test runs via SettingsService.
 * Max 4 clicks (cycle length) — always terminates.
 */
async function resetToBypass(btn: Locator, page: Page): Promise<void> {
  for (let i = 0; i < 4; i++) {
    const labelText = await btn.locator('.perm-label').textContent();
    if (labelText?.trim() === 'bypass permissions on') return;
    await clickAndFlush(btn, page);
  }
}

// ─── Test Suite ───────────────────────────────────────────────────────────────

test.describe('MaiStack — G-6 Permission Mode Cycling Button', () => {

  // ── Presence ──────────────────────────────────────────────────────────────

  test('should render button.perm-toggle visible in the MaiStack toolbar', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const btn = await getPermButton(page);
    await expect(btn).toBeVisible({ timeout: 5000 });
    await page.screenshot({ path: `${SCREENSHOTS_DIR}/maistack-permissions-button.png` });
  });

  // ── Bypass mode state ─────────────────────────────────────────────────────

  test('bypass mode shows "bypass permissions on" indicator text', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const btn = await getPermButton(page);
    await expect(btn).toBeVisible({ timeout: 5000 });
    await resetToBypass(btn, page);

    const label = btn.locator('.perm-label');
    await expect(label).toHaveText('bypass permissions on');
  });

  test('bypass mode has aria-label containing "Bypass"', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const btn = await getPermButton(page);
    await expect(btn).toBeVisible({ timeout: 5000 });
    await resetToBypass(btn, page);

    await expect(btn).toHaveAttribute('aria-label', /Bypass/);
  });

  test('bypass mode has no .plan or .ask class', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const btn = await getPermButton(page);
    await expect(btn).toBeVisible({ timeout: 5000 });
    await resetToBypass(btn, page);

    await expect(btn).not.toHaveClass(/\bplan\b/);
    await expect(btn).not.toHaveClass(/\bask\b/);
  });

  // ── Cycle: click 1 — bypass -> acceptEdits ─────────────────────────────────

  test('1st click: cycles from bypass to acceptEdits mode', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const btn = await getPermButton(page);
    await expect(btn).toBeVisible({ timeout: 5000 });
    await resetToBypass(btn, page);

    await clickAndFlush(btn, page); // bypass -> acceptEdits

    await expect(btn.locator('.perm-label')).toHaveText('accept edits on');
    await expect(btn).not.toHaveClass(/\bplan\b/);
    await expect(btn).not.toHaveClass(/\bask\b/);
  });

  // ── Cycle: click 2 — acceptEdits -> plan ──────────────────────────────────

  test('2nd click: cycles from acceptEdits to plan mode', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const btn = await getPermButton(page);
    await expect(btn).toBeVisible({ timeout: 5000 });
    await resetToBypass(btn, page);

    await clickAndFlush(btn, page); // bypass -> acceptEdits
    await clickAndFlush(btn, page); // acceptEdits -> plan

    await expect(btn.locator('.perm-label')).toHaveText('plan mode on');
    await expect(btn).toHaveClass(/\bplan\b/);
    await expect(btn).not.toHaveClass(/\bask\b/);
    await page.screenshot({ path: `${SCREENSHOTS_DIR}/maistack-permissions-plan.png` });
  });

  // ── Cycle: click 3 — plan -> default (ask) ────────────────────────────────

  test('3rd click: cycles from plan to default (ask) mode', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const btn = await getPermButton(page);
    await expect(btn).toBeVisible({ timeout: 5000 });
    await resetToBypass(btn, page);

    await clickAndFlush(btn, page); // bypass -> acceptEdits
    await clickAndFlush(btn, page); // acceptEdits -> plan
    await clickAndFlush(btn, page); // plan -> default

    await expect(btn.locator('.perm-label')).toHaveText('ask before execute');
    await expect(btn).toHaveClass(/\bask\b/);
    await expect(btn).not.toHaveClass(/\bplan\b/);
    await page.screenshot({ path: `${SCREENSHOTS_DIR}/maistack-permissions-ask.png` });
  });

  // ── Cycle: click 4 — default -> bypass (wrap) ─────────────────────────────

  test('4th click: wraps from default back to bypass', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const btn = await getPermButton(page);
    await expect(btn).toBeVisible({ timeout: 5000 });
    await resetToBypass(btn, page);

    await clickAndFlush(btn, page); // bypass -> acceptEdits
    await clickAndFlush(btn, page); // acceptEdits -> plan
    await clickAndFlush(btn, page); // plan -> default
    await clickAndFlush(btn, page); // default -> bypass

    await expect(btn.locator('.perm-label')).toHaveText('bypass permissions on');
    await expect(btn).not.toHaveClass(/\bplan\b/);
    await expect(btn).not.toHaveClass(/\bask\b/);
  });

  // ── Full 4-step cycle ends at start (mode-agnostic) ───────────────────────

  test('full 4-step cycle returns to identical initial state', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const btn = await getPermButton(page);
    await expect(btn).toBeVisible({ timeout: 5000 });

    // Capture current state (whatever it is — we test cycle invariant)
    const initialLabel = (await btn.locator('.perm-label').textContent())!.trim();
    const initialAriaLabel = (await btn.getAttribute('aria-label'))!;

    // Full cycle
    await clickAndFlush(btn, page);
    await clickAndFlush(btn, page);
    await clickAndFlush(btn, page);
    await clickAndFlush(btn, page);

    await expect(btn.locator('.perm-label')).toHaveText(initialLabel);
    await expect(btn).toHaveAttribute('aria-label', initialAriaLabel);
  });

  // ── aria-label updates with mode ──────────────────────────────────────────

  test('aria-label contains "Accept Edits" after bypass -> acceptEdits click', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const btn = await getPermButton(page);
    await expect(btn).toBeVisible({ timeout: 5000 });
    await resetToBypass(btn, page);

    await clickAndFlush(btn, page);
    await expect(btn).toHaveAttribute('aria-label', /Accept Edits/);
  });

  test('aria-label contains "Plan" after acceptEdits -> plan click', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const btn = await getPermButton(page);
    await expect(btn).toBeVisible({ timeout: 5000 });
    await resetToBypass(btn, page);

    await clickAndFlush(btn, page); // bypass -> acceptEdits
    await clickAndFlush(btn, page); // acceptEdits -> plan
    await expect(btn).toHaveAttribute('aria-label', /Plan/);
  });

  test('aria-label contains "Ask" after plan -> default click', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const btn = await getPermButton(page);
    await expect(btn).toBeVisible({ timeout: 5000 });
    await resetToBypass(btn, page);

    await clickAndFlush(btn, page); // bypass -> acceptEdits
    await clickAndFlush(btn, page); // acceptEdits -> plan
    await clickAndFlush(btn, page); // plan -> default
    await expect(btn).toHaveAttribute('aria-label', /Ask/);
  });

});
