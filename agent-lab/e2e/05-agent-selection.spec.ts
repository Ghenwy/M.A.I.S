import { test, expect } from '@playwright/test';
import { mockAllApis } from './helpers/api-mocks';
import { SEL } from './helpers/selectors';

test.describe('05 - Agent selection', () => {
  test.beforeEach(async ({ page }) => {
    await mockAllApis(page);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should show the empty state before any agent is selected', async ({ page }) => {
    // Arrange: no agent has been clicked; selectedAgent is ''
    // Act: locate the empty-state placeholder in AgentDetailPane
    const emptyState = page.locator(SEL.agentDetailEmpty);
    // Assert: empty state is visible and detail pane is not
    await expect(emptyState).toBeVisible();
  });

  test('should populate AgentDetailPane when a row is clicked', async ({ page }) => {
    // Arrange: rows are rendered with fixture data
    // Act: click the first agent row (mais_cto)
    await page.locator(SEL.agentRow('mais_cto')).click();
    // Assert: the detail pane is now visible (empty state replaced by data)
    const detail = page.locator(SEL.agentDetail);
    await expect(detail).toBeVisible();
  });

  test('should display the grade badge in the detail pane after selection', async ({ page }) => {
    // Arrange: click any agent row to trigger selection
    await page.locator(SEL.agentRow('mais_cto')).click();
    // Act: locate the detail pane
    const detail = page.locator(SEL.agentDetail);
    // Assert: a grade badge is visible inside the pane
    await expect(detail.locator('.grade')).toBeVisible();
  });

  test('should display the three dimension bars (sc, cq, td) in the detail pane', async ({ page }) => {
    // Arrange: select an agent with the three dimension scores
    await page.locator(SEL.agentRow('mais_cto')).click();
    const detail = page.locator(SEL.agentDetail);
    // Assert: each dimension label appears in the pane (AgentDetailPane renders full label names)
    await expect(detail).toContainText('Structure');
    await expect(detail).toContainText('Content Quality');
    await expect(detail).toContainText('Tech Depth');
    // The static evaluator no longer produces an Operations score.
    await expect(detail).not.toContainText('Operations');
  });

  test('should show mais_cto name and S+ grade in the detail pane after clicking that row', async ({ page }) => {
    // Arrange: mais_cto has grade "S+" and total=95 in the fixture
    // Act: click the mais_cto row
    await page.locator(SEL.agentRow('mais_cto')).click();
    const detail = page.locator(SEL.agentDetail);
    // Assert: the agent name and grade are present in the pane
    await expect(detail).toContainText('mais_cto');
    await expect(detail).toContainText('S+');
  });
});
