import { test, expect } from '@playwright/test';

// ============================================================
// MAIS WebOS E2E Test Suite — G-8 Plan Analytics Dashboard
// ============================================================

const BASE_URL = '/';
const BOOT_WAIT = 1500; // Time for OS to boot

/**
 * Helper: Reveal dock by moving mouse to bottom edge
 */
async function revealDock(page: Parameters<typeof test>[0]) {
  const viewport = page.viewportSize()!;
  await page.mouse.move(viewport.width / 2, viewport.height - 2);
  await page.waitForTimeout(400);
}

/**
 * Helper: Click dock app icon by app-id
 */
async function openApp(page: Parameters<typeof test>[0], appId: string) {
  await revealDock(page);
  const icon = page.locator(`#os-dock-container [data-app-id="${appId}"]`);
  await expect(icon).toBeVisible();
  await icon.click({ force: true });
  await page.waitForTimeout(800);
}

/**
 * Helper: Get active window locator
 */
function getActiveWindow(page: Parameters<typeof test>[0]) {
  return page.locator('.os-window').first();
}

// ============================================================
// MAIS Dashboard Tests
// ============================================================

test.describe('MAIS Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
  });

  test('opens MAIS Dashboard from dock', async ({ page }) => {
    await openApp(page, 'mais-dashboard');

    const window = getActiveWindow(page);
    await expect(window).toBeVisible();

    const title = window.locator('.os-window-title');
    await expect(title).toHaveText('MAIS+ Dashboard');
  });

  test('dashboard displays navigation tabs', async ({ page }) => {
    await openApp(page, 'mais-dashboard');

    const window = getActiveWindow(page);

    // Check nav tabs exist
    const navTabs = window.locator('.dashboard-nav .nav-tab');
    const count = await navTabs.count();
    expect(count).toBeGreaterThanOrEqual(7); // At least: Overview, Memory, Agents, Plans, Intelligence, Quality, Tools, GitHub
  });

  test('Plans tab is visible in navigation', async ({ page }) => {
    await openApp(page, 'mais-dashboard');

    const window = getActiveWindow(page);

    // Find Plans tab
    const plansTab = window.locator('.dashboard-nav .nav-tab', { hasText: 'Plans' });
    await expect(plansTab).toBeVisible();
  });
});

// ============================================================
// G-8 Plan Analytics Dashboard Tests
// ============================================================

test.describe('G-8 Plan Analytics', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
  });

  test('clicking Plans tab shows Plan Analytics component', async ({ page }) => {
    await openApp(page, 'mais-dashboard');

    const window = getActiveWindow(page);

    // Click Plans tab
    const plansTab = window.locator('.dashboard-nav .nav-tab', { hasText: 'Plans' });
    await plansTab.click();
    await page.waitForTimeout(300);

    // Check Plan Analytics component is rendered
    const planAnalytics = window.locator('.plan-analytics');
    await expect(planAnalytics).toBeVisible();
  });

  test('Plan Analytics shows title with G-8 badge', async ({ page }) => {
    await openApp(page, 'mais-dashboard');

    const window = getActiveWindow(page);

    const plansTab = window.locator('.dashboard-nav .nav-tab', { hasText: 'Plans' });
    await plansTab.click();
    await page.waitForTimeout(300);

    // Check title
    const title = window.locator('.plan-analytics .card-title');
    await expect(title).toContainText('Plan Analytics');

    // Check G-8 badge
    const badge = window.locator('.plan-analytics .badge-purple');
    await expect(badge).toContainText('G-8');
  });

  test('Plan Analytics has sub-tabs: Overview, List, Workload', async ({ page }) => {
    await openApp(page, 'mais-dashboard');

    const window = getActiveWindow(page);

    const plansTab = window.locator('.dashboard-nav .nav-tab', { hasText: 'Plans' });
    await plansTab.click();
    await page.waitForTimeout(300);

    // Check sub-tabs exist
    const subTabs = window.locator('.plan-analytics .sub-tabs .sub-tab');
    const count = await subTabs.count();
    expect(count).toBe(3);

    // Verify labels
    await expect(subTabs.nth(0)).toContainText('Overview');
    await expect(subTabs.nth(1)).toContainText('Plan List');
    await expect(subTabs.nth(2)).toContainText('Agent Workload');
  });

  test('Overview tab shows PlanMetrics component', async ({ page }) => {
    await openApp(page, 'mais-dashboard');

    const window = getActiveWindow(page);

    const plansTab = window.locator('.dashboard-nav .nav-tab', { hasText: 'Plans' });
    await plansTab.click();
    await page.waitForTimeout(300);

    // Default is Overview - check metrics grid
    const metricsGrid = window.locator('.plan-analytics .metrics-grid');
    await expect(metricsGrid).toBeVisible();

    // Check metric cards exist (Total Plans, Approval Rate, etc.)
    const metricCards = window.locator('.plan-analytics .metric-card');
    const count = await metricCards.count();
    expect(count).toBeGreaterThanOrEqual(4);
  });

  test('Plan List tab shows filterable table', async ({ page }) => {
    await openApp(page, 'mais-dashboard');

    const window = getActiveWindow(page);

    const plansTab = window.locator('.dashboard-nav .nav-tab', { hasText: 'Plans' });
    await plansTab.click();
    await page.waitForTimeout(300);

    // Click Plan List sub-tab
    const listTab = window.locator('.plan-analytics .sub-tab', { hasText: 'Plan List' });
    await listTab.click();
    await page.waitForTimeout(300);

    // Check list container exists
    const listContainer = window.locator('.plan-list-container');
    await expect(listContainer).toBeVisible();

    // Check search input exists
    const searchInput = window.locator('.plan-list-container .search-input');
    await expect(searchInput).toBeVisible();

    // Check filter buttons exist
    const filterBtns = window.locator('.plan-list-container .filter-btn');
    const count = await filterBtns.count();
    expect(count).toBeGreaterThanOrEqual(4); // All, In Progress, Awaiting, Completed, Cancelled
  });

  test('Agent Workload tab shows workload chart', async ({ page }) => {
    await openApp(page, 'mais-dashboard');

    const window = getActiveWindow(page);

    const plansTab = window.locator('.dashboard-nav .nav-tab', { hasText: 'Plans' });
    await plansTab.click();
    await page.waitForTimeout(300);

    // Click Agent Workload sub-tab
    const workloadTab = window.locator('.plan-analytics .sub-tab', { hasText: 'Agent Workload' });
    await workloadTab.click();
    await page.waitForTimeout(300);

    // Check workload container exists
    const workloadContainer = window.locator('.workload-container');
    await expect(workloadContainer).toBeVisible();

    // Check legend exists
    const legend = window.locator('.chart-legend');
    await expect(legend).toBeVisible();
  });

  test('refresh button exists and is clickable', async ({ page }) => {
    await openApp(page, 'mais-dashboard');

    const window = getActiveWindow(page);

    const plansTab = window.locator('.dashboard-nav .nav-tab', { hasText: 'Plans' });
    await plansTab.click();
    await page.waitForTimeout(300);

    // Find refresh button
    const refreshBtn = window.locator('.plan-analytics .refresh-btn');
    await expect(refreshBtn).toBeVisible();
    await expect(refreshBtn).toBeEnabled();
  });
});

// ============================================================
// API Endpoint Tests
// ============================================================

test.describe('Plan Analytics API', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(BOOT_WAIT);
  });

  test('GET /api/plan/list returns valid response', async ({ page }) => {
    const response = await page.evaluate(async () => {
      const res = await fetch('/api/plan/list');
      return { status: res.status, ok: res.ok };
    });

    expect(response.status).toBe(200);
    expect(response.ok).toBe(true);
  });

  test('GET /api/plan/analytics returns valid response', async ({ page }) => {
    const response = await page.evaluate(async () => {
      const res = await fetch('/api/plan/analytics');
      return { status: res.status, ok: res.ok };
    });

    expect(response.status).toBe(200);
    expect(response.ok).toBe(true);
  });

  test('GET /api/plan/workload returns valid response', async ({ page }) => {
    const response = await page.evaluate(async () => {
      const res = await fetch('/api/plan/workload');
      return { status: res.status, ok: res.ok };
    });

    expect(response.status).toBe(200);
    expect(response.ok).toBe(true);
  });

  test('plan list response has expected structure', async ({ page }) => {
    const data = await page.evaluate(async () => {
      const res = await fetch('/api/plan/list');
      return res.json();
    });

    expect(data).toHaveProperty('ok');
    if (data.ok && data.data && data.data.length > 0) {
      const plan = data.data[0];
      expect(plan).toHaveProperty('plan_id');
      expect(plan).toHaveProperty('status');
      expect(plan).toHaveProperty('phase');
    }
  });

  test('plan analytics response has expected structure', async ({ page }) => {
    const data = await page.evaluate(async () => {
      const res = await fetch('/api/plan/analytics');
      return res.json();
    });

    expect(data).toHaveProperty('ok');
    if (data.ok && data.data) {
      expect(data.data).toHaveProperty('total_plans');
      expect(data.data).toHaveProperty('by_status');
      expect(data.data).toHaveProperty('approval_rate');
      expect(data.data).toHaveProperty('top_agents');
    }
  });

  test('workload response has expected structure', async ({ page }) => {
    const data = await page.evaluate(async () => {
      const res = await fetch('/api/plan/workload');
      return res.json();
    });

    expect(data).toHaveProperty('ok');
    if (data.ok && data.data && data.data.length > 0) {
      const agent = data.data[0];
      expect(agent).toHaveProperty('agent_id');
      expect(agent).toHaveProperty('active_plans');
      expect(agent).toHaveProperty('completed_plans');
      expect(agent).toHaveProperty('success_rate');
    }
  });
});
