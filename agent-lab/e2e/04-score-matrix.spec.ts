import { test, expect } from '@playwright/test';
import { mockAllApis } from './helpers/api-mocks';
import { SEL } from './helpers/selectors';

test.describe('04 - Score matrix', () => {
  test.beforeEach(async ({ page }) => {
    await mockAllApis(page);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should make the score matrix container visible', async ({ page }) => {
    // Arrange: benchmark data is loaded in beforeEach
    // Act: locate the matrix by its data-testid
    const matrix = page.locator(SEL.scoreMatrix);
    // Assert: it is present and visible
    await expect(matrix).toBeVisible();
  });

  test('should render exactly 34 agent rows', async ({ page }) => {
    // Arrange: fixture has 34 agents
    // Act: count rows by their data-testid prefix
    const rows = page.locator('[data-testid^="agent-row-"]');
    // Assert: one row per agent
    await expect(rows).toHaveCount(34);
  });

  test('should show a non-empty grade for every row', async ({ page }) => {
    // Arrange: all rows are rendered after data load
    // Act: collect grade cells
    const gradeCells = page.locator('.grade');
    const count = await gradeCells.count();
    expect(count).toBeGreaterThan(0);
    // Assert: no grade cell is empty
    for (let i = 0; i < count; i++) {
      const text = (await gradeCells.nth(i).textContent())?.trim() ?? '';
      expect(text.length).toBeGreaterThan(0);
    }
  });

  test('should show a non-empty tier label for every row', async ({ page }) => {
    // Arrange: rows rendered from fixture
    // Act: collect tier cells
    const tierCells = page.locator('.tier');
    const count = await tierCells.count();
    expect(count).toBeGreaterThan(0);
    // Assert: no tier cell is empty
    for (let i = 0; i < count; i++) {
      const text = (await tierCells.nth(i).textContent())?.trim() ?? '';
      expect(text.length).toBeGreaterThan(0);
    }
  });

  test('should place mais_cto in the first row (sorted by total descending)', async ({ page }) => {
    // Arrange: fixture total for mais_cto=95 is the highest value
    // Act: get the data-testid of the first row
    const firstRow = page.locator('[data-testid^="agent-row-"]').first();
    const testId = await firstRow.getAttribute('data-testid');
    // Assert: the top-sorted agent is mais_cto
    expect(testId).toBe('agent-row-mais_cto');
  });

  test('should display the agent name in the first row cell', async ({ page }) => {
    // Arrange: mais_cto is the first agent in sorted order
    // Act: read the text content of the first agent row
    const firstRow = page.locator(SEL.agentRow('mais_cto'));
    // Assert: the agent identifier is visible in the row
    await expect(firstRow).toContainText('cto');
  });

  test('should render the table header with all expected column names', async ({ page }) => {
    // Arrange: table is rendered with a thead
    // Act: read the entire header row text
    const thead = page.locator(`${SEL.scoreMatrix} thead`);
    const headerText = await thead.textContent();
    // Assert: all expected columns are present in the header
    const expectedColumns = ['Agent', 'Tier', 'SC', 'CQ', 'TD', 'OP', 'Total', 'Grade'];
    for (const col of expectedColumns) {
      expect(headerText).toContain(col);
    }
  });
});
