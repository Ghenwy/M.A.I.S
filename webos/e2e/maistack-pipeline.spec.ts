import { test, expect } from '@playwright/test';

const BOOT_WAIT = 2000;

async function revealDock(page: import('@playwright/test').Page): Promise<void> {
  const viewport = page.viewportSize()!;
  await page.mouse.move(viewport.width / 2, viewport.height - 2);
  await page.waitForTimeout(400);
}

async function openMaiStack(page: import('@playwright/test').Page): Promise<void> {
  await revealDock(page);
  const dockItem = page.locator('#os-dock-container [data-app-id="maistack"]');
  if (await dockItem.count() > 0) {
    await dockItem.click({ force: true });
  } else {
    const desktopIcon = page.locator('[data-app-id="maistack"]').first();
    await desktopIcon.dblclick({ force: true });
  }
  await page.waitForTimeout(1500);
}

async function activatePipelineTab(page: import('@playwright/test').Page): Promise<void> {
  const sidebar = page.locator('aside.sidebar');
  const pipelineTab = sidebar.locator('[role="tab"][aria-controls="sidebar-panel-pipeline"]');
  await expect(pipelineTab).toBeVisible({ timeout: 5000 });
  await pipelineTab.click();
  await page.waitForTimeout(500);
}

test.describe('MaiStack — G-8 Pipeline Panel', () => {

  test('should render the Pipeline tab button in the sidebar navigation', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Assert
    const sidebar = page.locator('aside.sidebar');
    await expect(sidebar).toBeVisible({ timeout: 5000 });
    const pipelineTab = sidebar.locator('[role="tab"][aria-controls="sidebar-panel-pipeline"]');
    await expect(pipelineTab).toBeVisible({ timeout: 5000 });
    await page.screenshot({ path: 'webos/e2e/screenshots/maistack-pipeline.png' });
  });

  test('should activate pipeline panel tabpanel when Pipeline tab is clicked', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Act
    await activatePipelineTab(page);

    // Assert: the tab is selected
    const sidebar = page.locator('aside.sidebar');
    const pipelineTab = sidebar.locator('[role="tab"][aria-controls="sidebar-panel-pipeline"]');
    await expect(pipelineTab).toHaveAttribute('aria-selected', 'true');
  });

  test('should render the pipeline-panel container with template cards', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);
    await activatePipelineTab(page);

    // Assert: the pipeline panel is visible with template cards
    const pipelinePanel = page.locator('.pipeline-panel');
    await expect(pipelinePanel).toBeVisible({ timeout: 5000 });

    const templateCards = pipelinePanel.locator('.pipeline-template-card');
    // PIPELINE_TEMPLATES defines 3 entries: Full Dev, QA Sweep, Security Audit
    await expect(templateCards).toHaveCount(3);
  });

  test('should show "Full Dev", "QA Sweep" and "Security Audit" template names', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);
    await activatePipelineTab(page);

    // Act
    const pipelinePanel = page.locator('.pipeline-panel');
    await expect(pipelinePanel).toBeVisible({ timeout: 5000 });

    // Assert: each template name matches PipelineEngine.PIPELINE_TEMPLATES
    const names = pipelinePanel.locator('.pipeline-template-name');
    await expect(names.nth(0)).toHaveText('Full Dev');
    await expect(names.nth(1)).toHaveText('QA Sweep');
    await expect(names.nth(2)).toHaveText('Security Audit');
  });

  test('should show Run Pipeline button after selecting a template', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);
    await activatePipelineTab(page);

    const pipelinePanel = page.locator('.pipeline-panel');
    await expect(pipelinePanel).toBeVisible({ timeout: 5000 });

    // Act: select the first template card
    const firstCard = pipelinePanel.locator('.pipeline-template-card').first();
    await firstCard.click();
    await page.waitForTimeout(200);

    // Assert: the Run Pipeline button appears
    const runBtn = pipelinePanel.locator('.pipeline-run-btn[aria-label]');
    await expect(runBtn).toBeVisible({ timeout: 3000 });
    await expect(runBtn).toContainText('Run Pipeline');
  });

});
