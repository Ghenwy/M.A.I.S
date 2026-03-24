import { test, expect } from '@playwright/test';
import { mockAllApis, mockEmptyRsiHistory } from './helpers/api-mocks';
import { SEL } from './helpers/selectors';

test.describe('08 - RsiHistoryPanel', () => {
  test.beforeEach(async ({ page }) => {
    // Arrange: set up all standard API mocks before navigation
    await mockAllApis(page);
  });

  test('should render the RSI history panel container', async ({ page }) => {
    // Arrange: mockAllApis wires rsi-history-8-entries.json
    // Act: navigate and wait for all network requests to settle
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: the panel wrapper is present and visible
    await expect(page.locator(SEL.rsiHistoryPanel)).toBeVisible();
  });

  test('should show the empty-state message when entries array is empty', async ({ page }) => {
    // Arrange: override RSI history before navigation to return empty entries
    await mockEmptyRsiHistory(page);

    // Act
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: empty-state message is visible inside the panel
    const panel = page.locator(SEL.rsiHistoryPanel);
    await expect(panel).toBeVisible();
    await expect(page.locator(SEL.historyEmpty)).toContainText('No RSI history');
  });

  test('should render exactly 8 history-item rows when fixture has 8 entries', async ({ page }) => {
    // Arrange: mockAllApis loads rsi-history-8-entries.json (8 entries)
    // Act
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: each entry produces one [data-testid="history-item"] element
    const items = page.locator(SEL.historyItem);
    await expect(items).toHaveCount(8);
  });

  test('should display IMPROVED status text in at least one history item', async ({ page }) => {
    // Arrange: fixture has 3 IMPROVED entries (mais_back_one, mais_qa_master, mais_ops_docs_one)
    // Act
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: at least one span with "IMPROVED" text exists inside the panel
    const panel = page.locator(SEL.rsiHistoryPanel);
    await expect(panel.getByText('IMPROVED').first()).toBeVisible();
  });

  test('should display REVERT status text in at least one history item', async ({ page }) => {
    // Arrange: fixture has 2 REVERT entries (mais_sec_worker_two, mais_styles_worker_one)
    // Act
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: at least one element with text "REVERT" is present in the panel
    const panel = page.locator(SEL.rsiHistoryPanel);
    await expect(panel.getByText('REVERT').first()).toBeVisible();
  });
});
