import { test, expect } from '@playwright/test';
import { mockAllApis, mockEmptyRsiHistory } from './helpers/api-mocks';
import { SEL } from './helpers/selectors';

const VALID_GRADES = new Set(['S+', 'S', 'A', 'B', 'C', 'D', 'CR']);
const VALID_TIERS = new Set(['SPC', 'SKL', 'CHL', 'MST', 'DIA', 'EMR']);

test.describe('02 - API contracts', () => {
  test.beforeEach(async ({ page }) => {
    await mockAllApis(page);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should render exactly 34 agent rows after benchmark data loads', async ({ page }) => {
    // Arrange: benchmark-34-agents.json has 34 agents, served by mockAllApis
    // Act: count rendered rows
    const rows = page.locator('[data-testid^="agent-row-"]');
    // Assert: one row per agent in the fixture
    await expect(rows).toHaveCount(34);
  });

  test('should display only valid grade values in every row', async ({ page }) => {
    // Arrange: rows are rendered after data load
    // Act: collect the text content of every grade cell
    const gradeCells = page.locator('[data-testid^="agent-grade-"]');
    const count = await gradeCells.count();
    // Assert: each cell contains a known grade enum value
    for (let i = 0; i < count; i++) {
      const text = (await gradeCells.nth(i).textContent())?.trim() ?? '';
      expect(VALID_GRADES.has(text)).toBe(true);
    }
  });

  test('should display only valid tier values across all agent rows', async ({ page }) => {
    // Arrange: rows rendered from fixture data
    // Act: collect text content of tier cells
    const tierCells = page.locator('[data-testid^="agent-tier-"]');
    const count = await tierCells.count();
    // Assert: every tier value belongs to the canonical tier set
    for (let i = 0; i < count; i++) {
      const text = (await tierCells.nth(i).textContent())?.trim() ?? '';
      expect(VALID_TIERS.has(text)).toBe(true);
    }
  });

  test('should sort agents by total descending — mais_cto row appears first', async ({ page }) => {
    // Arrange: fixture places mais_cto at total=95 (highest)
    // Act: read the data-testid of the first row in the score matrix
    const firstRow = page.locator('[data-testid^="agent-row-"]').first();
    const testId = await firstRow.getAttribute('data-testid');
    // Assert: the first rendered row belongs to mais_cto
    expect(testId).toBe('agent-row-mais_cto');
  });

  test('should display the terminal initial welcome line after SSE connects', async ({ page }) => {
    // Arrange: TerminalPane writes banner to xterm on mount (before WS connects)
    // Act: locate the terminal content element
    const terminal = page.locator(SEL.terminalContent);
    // Assert: xterm DOM renderer exposes the text in the terminal container
    await expect(terminal).toContainText('[Agent Lab Terminal]', { timeout: 5_000 });
  });

  test('should expose WebSocket terminal endpoint at /ws/terminal', async ({ page }) => {
    // Arrange: server is started by playwright webServer config
    // Act: open a WebSocket connection to the terminal endpoint
    const wsResult = await page.evaluate(async () => {
      return new Promise<string>((resolve) => {
        const ws = new WebSocket('ws://localhost:4175/ws/terminal');
        ws.onopen = () => { ws.close(); resolve('connected'); };
        ws.onerror = () => resolve('error');
        setTimeout(() => resolve('timeout'), 3000);
      });
    });
    // Assert: WS connection succeeds (server accepts upgrade on /ws/terminal)
    expect(wsResult).toBe('connected');
  });

  test('should render 8 RSI history entries from the history fixture', async ({ page }) => {
    // Arrange: rsi-history-8-entries.json has 8 entries, served by mockAllApis
    // Act: count rendered history items
    const items = page.locator(SEL.historyItem);
    // Assert: all 8 entries are displayed
    await expect(items).toHaveCount(8);
  });

  test('should accept the trends response without logging a console error', async ({ page }) => {
    // Arrange: collect errors before navigation
    const errors: string[] = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    // Act: navigate so trends are fetched
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    // Assert: no error was logged while processing the trends response
    expect(errors).toHaveLength(0);
  });

  test('should handle a 404 on /api/v2/eval/baseline without crashing the app', async ({ page }) => {
    // Arrange: mockAllApis already mocks /api/v2/eval/baseline to return 404
    // Act: the score matrix should still be visible (app degrades gracefully)
    const matrix = page.locator(SEL.scoreMatrix);
    // Assert: the app did not crash; the matrix is rendered
    await expect(matrix).toBeVisible();
  });

  test('should make the score-matrix container visible after data loads', async ({ page }) => {
    // Arrange: benchmark data is mocked and loaded
    // Act: locate the score matrix by its data-testid
    const matrix = page.locator(SEL.scoreMatrix);
    // Assert: the container is in the DOM and visible
    await expect(matrix).toBeVisible();
  });
});
