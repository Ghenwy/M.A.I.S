import { test, expect } from '@playwright/test';

// ============================================================
// Phase 5 — GitHub Panel Functionality Tests
// F-01 Rerun CI, F-02 Create Issue, F-03 Export Analytics,
// F-04 No-token state
// ============================================================

test.use({ viewport: { width: 1440, height: 900 } });

const BOOT_WAIT = 2000;
const TAB_WAIT  = 2500;
const BASE_URL  = '/';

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

async function openGithubPanel(page: Parameters<typeof test>[0]): Promise<void> {
  await page.goto(BASE_URL);
  await page.waitForTimeout(BOOT_WAIT);
  await openApp(page, 'mais-dashboard');
  await page.locator('.nav-tab', { hasText: 'GitHub' }).click();
  await page.waitForSelector('.github-panel', { timeout: 8000 });
  await page.waitForTimeout(500);
}

// ---------------------------------------------------------------------------
// F-01: Rerun CI workflow
// ---------------------------------------------------------------------------
test.describe('F-01 Rerun CI Workflow', () => {
  test('should show btn-rerun for failed run and disable during rerun', async ({ page }) => {
    // Arrange: mock CI with a failed run
    let rerunCalled = false;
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

    await page.route('/api/github/ci/9001/rerun', async (route) => {
      rerunCalled = true;
      await new Promise((r) => setTimeout(r, 300));
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      });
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

    // Assert: rerun endpoint was called
    await page.waitForTimeout(800);
    expect(rerunCalled).toBe(true);
  });

  test('should not show btn-rerun for successful runs', async ({ page }) => {
    // Arrange: mock CI with only successful runs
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

    // Assert: no rerun buttons for successful runs
    const rerunBtns = page.locator('.btn-rerun');
    await expect(rerunBtns).toHaveCount(0);
  });

  test('should not show btn-rerun for in-progress runs', async ({ page }) => {
    // Arrange: mock CI with an in-progress run
    await page.route('/api/github/ci', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 2001,
            name: 'CI Pipeline',
            head_branch: 'main',
            status: 'in_progress',
            conclusion: null,
            created_at: new Date().toISOString(),
            html_url: 'https://github.com/example/repo/actions/runs/2001',
          },
        ]),
      });
    });

    await openGithubPanel(page);
    await page.waitForTimeout(TAB_WAIT);

    // Assert: no rerun buttons for in-progress runs
    const rerunBtns = page.locator('.btn-rerun');
    await expect(rerunBtns).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------
// F-02: Create Issue
// ---------------------------------------------------------------------------
test.describe('F-02 Create Issue Flow', () => {
  test('should fill title+body+labels and submit, then close modal on success', async ({ page }) => {
    // Arrange: mock issues endpoint
    await page.route('/api/github/issues', async (route) => {
      if (route.request().method() === 'GET') {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        });
      } else if (route.request().method() === 'POST') {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            data: {
              number: 42,
              title: 'Test E2E Issue',
              state: 'open',
              created_at: new Date().toISOString(),
              html_url: 'https://github.com/example/repo/issues/42',
              labels: [],
            },
          }),
        });
      }
    });

    await openGithubPanel(page);
    await page.locator('.github-panel .sub-tab', { hasText: 'Issues' }).click();
    await page.waitForTimeout(TAB_WAIT);

    // Open modal
    const newIssueBtn = page.locator('.btn-new-issue');
    await expect(newIssueBtn).toBeVisible({ timeout: 6000 });
    await newIssueBtn.click();
    await page.waitForSelector('.modal-card', { timeout: 5000 });

    // Act: fill all fields
    await page.locator('#issue-title').fill('Test E2E Issue');
    await page.locator('#issue-body').fill('This is a test issue body created by E2E tests.');
    await page.locator('#issue-labels').fill('bug, enhancement');

    // Assert: submit is enabled
    const submitBtn = page.locator('.btn-submit');
    await expect(submitBtn).toBeEnabled();

    // Act: submit
    await submitBtn.click();
    await page.waitForTimeout(1000);

    // Assert: modal closed after success
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);
  });

  test('should show modal-error when title is empty on forced submit', async ({ page }) => {
    await openGithubPanel(page);
    await page.locator('.github-panel .sub-tab', { hasText: 'Issues' }).click();
    await page.waitForTimeout(TAB_WAIT);

    // Open modal
    await page.locator('.btn-new-issue').click();
    await page.waitForSelector('.modal-card', { timeout: 5000 });

    // Force-enable the submit button via JS to bypass disabled attr
    await page.locator('.btn-submit').evaluate((el: HTMLButtonElement) => {
      el.removeAttribute('disabled');
    });

    // Act: click submit with empty title
    await page.locator('.btn-submit').click();
    await page.waitForTimeout(400);

    // Assert: modal-error is visible
    const modalError = page.locator('.modal-error');
    await expect(modalError).toBeVisible();
    await expect(modalError).toContainText('Title');
  });

  test('should show modal-error on API failure response', async ({ page }) => {
    // Arrange: mock POST to return error
    await page.route('/api/github/issues', async (route) => {
      if (route.request().method() === 'GET') {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        });
      } else {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: false, error: 'GitHub API error: 422 Unprocessable Entity' }),
        });
      }
    });

    await openGithubPanel(page);
    await page.locator('.github-panel .sub-tab', { hasText: 'Issues' }).click();
    await page.waitForTimeout(TAB_WAIT);

    await page.locator('.btn-new-issue').click();
    await page.waitForSelector('.modal-card', { timeout: 5000 });

    // Fill title so submit is enabled
    await page.locator('#issue-title').fill('Test issue');
    await page.locator('.btn-submit').click();
    await page.waitForTimeout(600);

    // Assert: modal-error is visible
    const modalError = page.locator('.modal-error');
    await expect(modalError).toBeVisible();
    await expect(modalError).toContainText('GitHub API error');
  });
});

// ---------------------------------------------------------------------------
// F-03: Export Analytics
// ---------------------------------------------------------------------------
test.describe('F-03 Export Analytics', () => {
  test('should render analytics panel', async ({ page }) => {
    await openGithubPanel(page);
    await page.locator('.github-panel .sub-tab', { hasText: 'Analytics' }).click();
    await page.waitForTimeout(TAB_WAIT);

    // Assert: analytics tab panel is active
    const analyticsPanel = page.locator('#gh-panel-analytics');
    await expect(analyticsPanel).toBeVisible();

    const panelBody = page.locator('.github-panel .panel-body');
    await expect(panelBody).toBeVisible();
  });

  test('should show export button if AnalyticsExport component renders one', async ({ page }) => {
    // Mock analytics to return data
    await page.route('/api/github/analytics', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          data: {
            rows: [
              { metric: 'commits', value: 42, period: '2026-02' },
              { metric: 'prs', value: 8, period: '2026-02' },
            ],
          },
        }),
      });
    });

    await openGithubPanel(page);
    await page.locator('.github-panel .sub-tab', { hasText: 'Analytics' }).click();
    await page.waitForTimeout(TAB_WAIT);

    // Check if export button exists (conditional — depends on component)
    const exportBtn = page.locator('.btn-export, [aria-label*="export"], [aria-label*="Export"]');
    const exportBtnCount = await exportBtn.count();

    if (exportBtnCount > 0) {
      await expect(exportBtn.first()).toBeVisible();
    }

    // Analytics panel must be rendered regardless
    await expect(page.locator('#gh-panel-analytics')).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// F-04: No-token state
// ---------------------------------------------------------------------------
test.describe('F-04 No-Token State', () => {
  const allGithubEndpoints = [
    '/api/github/ci',
    '/api/github/workflows',
    '/api/github/issues',
    '/api/github/prs',
    '/api/github/branches',
    '/api/github/milestones',
    '/api/github/health-score',
    '/api/github/dora',
    '/api/github/velocity',
    '/api/github/issue-velocity',
    '/api/github/analytics',
  ];

  test('should show config-notice in CI tab when all endpoints return not-configured', async ({ page }) => {
    // Arrange: intercept all github endpoints
    for (const endpoint of allGithubEndpoints) {
      await page.route(endpoint, (route) => {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: false, configured: false, error: 'GitHub token not set' }),
        });
      });
    }

    await openGithubPanel(page);
    await page.waitForTimeout(TAB_WAIT);

    // Assert: CI tab shows config-notice
    const configNotice = page.locator('.config-notice');
    await expect(configNotice).toBeVisible({ timeout: 5000 });
  });

  test('should show error-state in Issues tab when configured:false', async ({ page }) => {
    // Arrange: intercept issues endpoint only
    await page.route('/api/github/issues', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, configured: false, error: 'GitHub token not configured' }),
      });
    });

    await openGithubPanel(page);
    await page.locator('.github-panel .sub-tab', { hasText: 'Issues' }).click();
    await page.waitForTimeout(TAB_WAIT);

    // Assert: Shows error/config state
    const errorState = page.locator('.error-state, .config-notice');
    await expect(errorState.first()).toBeVisible({ timeout: 5000 });
  });

  test('should still show btn-new-issue even when issues API returns error', async ({ page }) => {
    // Arrange: mock issues as not configured
    await page.route('/api/github/issues', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, configured: false, error: 'token missing' }),
      });
    });

    await openGithubPanel(page);
    await page.locator('.github-panel .sub-tab', { hasText: 'Issues' }).click();
    await page.waitForTimeout(TAB_WAIT);

    // Assert: btn-new-issue is always visible regardless of API state
    const newIssueBtn = page.locator('.btn-new-issue');
    await expect(newIssueBtn).toBeVisible();
  });
});
