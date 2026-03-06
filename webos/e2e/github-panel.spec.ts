import { test, expect } from '@playwright/test';

// ============================================================
// Phase 3 — GitHub Panel Structure + Navigation
// Viewport: 1440x900. Tests panel visibility, 8 sub-tabs,
// CI default state, and Create Issue modal flow.
// ============================================================

test.use({ viewport: { width: 1440, height: 900 } });

const BOOT_WAIT = 2000;
const TAB_WAIT  = 2500;
const BASE_URL  = '/';

const GITHUB_SUB_TABS = ['CI', 'Issues', 'PRs', 'Branches', 'Milestones', 'DORA', 'Velocity', 'Analytics'];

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
  await page.waitForTimeout(500);
}

// ---------------------------------------------------------------------------
// Panel structural tests
// ---------------------------------------------------------------------------
test.describe('GitHub Panel — Structure', () => {
  test.beforeEach(async ({ page }) => {
    await openGithubPanel(page);
  });

  test('should render github-panel section when GitHub tab is active', async ({ page }) => {
    // Assert
    const panel = page.locator('.github-panel');
    await expect(panel).toBeVisible();
  });

  test('should render panel header with GitHub icon and title', async ({ page }) => {
    // Assert: icon svg present
    const icon = page.locator('.github-panel .icon-gh');
    await expect(icon).toBeVisible();

    // Assert: title text is "GitHub"
    const title = page.locator('.github-panel .panel-title');
    await expect(title).toBeVisible();
    await expect(title).toHaveText('GitHub');
  });

  test('should render exactly 8 sub-tabs', async ({ page }) => {
    // Assert
    const subTabs = page.locator('.github-panel .sub-tab');
    await expect(subTabs).toHaveCount(8);
  });

  test('should render all 8 sub-tab labels', async ({ page }) => {
    // Assert: each label is visible
    for (const label of GITHUB_SUB_TABS) {
      await expect(page.locator('.github-panel .sub-tab', { hasText: label })).toBeVisible();
    }
  });

  test('should have CI sub-tab active by default', async ({ page }) => {
    // Assert
    const ciTab = page.locator('.github-panel .sub-tab', { hasText: 'CI' });
    await expect(ciTab).toHaveClass(/active/);
  });

  test('should have sub-tabs nav with role=tablist', async ({ page }) => {
    // Assert: accessibility attribute
    const nav = page.locator('.github-panel .sub-tabs');
    await expect(nav).toHaveAttribute('role', 'tablist');
  });
});

// ---------------------------------------------------------------------------
// CI tab state tests
// ---------------------------------------------------------------------------
test.describe('GitHub Panel — CI Tab Default State', () => {
  test.beforeEach(async ({ page }) => {
    await openGithubPanel(page);
  });

  test('should resolve CI tab to data, error, or config-notice within 8s', async ({ page }) => {
    // Act: wait for any of the possible resolved states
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
    const loadingState = page.locator('#gh-panel-ci .loading-state');
    await expect(loadingState).toHaveCount(0);
  });

  test('should show tabpanel with correct aria-label for CI', async ({ page }) => {
    // Assert
    const tabPanel = page.locator('#gh-panel-ci');
    await expect(tabPanel).toBeVisible();
    await expect(tabPanel).toHaveAttribute('role', 'tabpanel');
  });
});

// ---------------------------------------------------------------------------
// Sub-tab navigation tests
// ---------------------------------------------------------------------------
test.describe('GitHub Panel — Sub-Tab Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await openGithubPanel(page);
  });

  for (const label of GITHUB_SUB_TABS) {
    const tabId = label.toLowerCase().replace(' ', '-');
    test(`should activate ${label} sub-tab and resolve content`, async ({ page }) => {
      // Act: click the sub-tab
      const btn = page.locator('.github-panel .sub-tab', { hasText: label });
      await btn.click();
      await page.waitForTimeout(TAB_WAIT);

      // Assert: tab has active class
      await expect(btn).toHaveClass(/active/);

      // Assert: loading-state is gone (fetch resolved or was not needed)
      const loadingState = page.locator('.github-panel .loading-state');
      const loadingCount = await loadingState.count();
      if (loadingCount > 0) {
        await expect(loadingState.first()).toHaveCount(0);
      }

      // Assert: some content is visible (data, error, empty, config, or sub-component)
      const panelBody = page.locator('.github-panel .panel-body');
      await expect(panelBody).toBeVisible();

      // Screenshot for each sub-tab
      await page.screenshot({
        path: `e2e/screenshots/p3-${String(GITHUB_SUB_TABS.indexOf(label) + 1).padStart(2, '0')}-subtab-${tabId}.png`,
        fullPage: false,
      });
    });
  }
});

// ---------------------------------------------------------------------------
// Issues tab — New Issue button + modal
// ---------------------------------------------------------------------------
test.describe('GitHub Panel — Issues Tab and Create Issue Modal', () => {
  test.beforeEach(async ({ page }) => {
    await openGithubPanel(page);
    // Navigate to Issues sub-tab
    await page.locator('.github-panel .sub-tab', { hasText: 'Issues' }).click();
    await page.waitForTimeout(TAB_WAIT);
  });

  test('should show btn-new-issue button in Issues tab', async ({ page }) => {
    // Assert
    const btn = page.locator('.btn-new-issue');
    await expect(btn).toBeVisible();
    await expect(btn).toHaveText(/New Issue/);
  });

  test('should open Create Issue modal when btn-new-issue is clicked', async ({ page }) => {
    // Act
    await page.locator('.btn-new-issue').click();
    await page.waitForSelector('.modal-backdrop', { timeout: 5000 });

    // Assert: modal is visible
    const modal = page.locator('.modal-backdrop');
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute('role', 'dialog');
  });

  test('should render issue-title field in modal', async ({ page }) => {
    // Act
    await page.locator('.btn-new-issue').click();
    await page.waitForSelector('.modal-card', { timeout: 5000 });

    // Assert
    const titleInput = page.locator('#issue-title');
    await expect(titleInput).toBeVisible();
  });

  test('should render issue-body field in modal', async ({ page }) => {
    // Act
    await page.locator('.btn-new-issue').click();
    await page.waitForSelector('.modal-card', { timeout: 5000 });

    // Assert
    const bodyTextarea = page.locator('#issue-body');
    await expect(bodyTextarea).toBeVisible();
  });

  test('should render issue-labels field in modal', async ({ page }) => {
    // Act
    await page.locator('.btn-new-issue').click();
    await page.waitForSelector('.modal-card', { timeout: 5000 });

    // Assert
    const labelsInput = page.locator('#issue-labels');
    await expect(labelsInput).toBeVisible();
  });

  test('should disable submit button when title is empty', async ({ page }) => {
    // Act
    await page.locator('.btn-new-issue').click();
    await page.waitForSelector('.modal-card', { timeout: 5000 });

    // Assert: submit disabled when title is empty
    const submitBtn = page.locator('.btn-submit');
    await expect(submitBtn).toBeDisabled();
  });

  test('should enable submit button when title has value', async ({ page }) => {
    // Act
    await page.locator('.btn-new-issue').click();
    await page.waitForSelector('.modal-card', { timeout: 5000 });
    await page.locator('#issue-title').fill('Test issue title');

    // Assert: submit is now enabled
    const submitBtn = page.locator('.btn-submit');
    await expect(submitBtn).toBeEnabled();
  });

  test('should close modal when Cancel is clicked', async ({ page }) => {
    // Act
    await page.locator('.btn-new-issue').click();
    await page.waitForSelector('.modal-backdrop', { timeout: 5000 });
    await page.locator('.btn-cancel').click();
    await page.waitForTimeout(300);

    // Assert: modal is gone
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);
  });
});
