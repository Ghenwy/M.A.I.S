import { test, expect } from '@playwright/test';
import { mockAllApis } from './helpers/api-mocks';
import { SEL } from './helpers/selectors';

test.describe('09 - TerminalPane', () => {
  test.beforeEach(async ({ page }) => {
    // Arrange: mock all APIs then navigate to the app
    await mockAllApis(page);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should render the terminal pane container', async ({ page }) => {
    // Arrange: page loaded in beforeEach
    // Act: locate the outer panel wrapper
    const pane = page.locator(SEL.terminalPane);
    // Assert: container is present and visible
    await expect(pane).toBeVisible();
  });

  test('should display the initial header line "[Agent Lab Terminal]"', async ({ page }) => {
    // Arrange: TerminalPane writes '[Agent Lab Terminal]' to xterm on mount (before WS connects)
    // Act: locate the xterm container and wait for text to appear
    const content = page.locator(SEL.terminalContent);
    // Assert: xterm DOM renderer exposes the banner inside the terminal container
    await expect(content).toContainText('[Agent Lab Terminal]', { timeout: 5_000 });
  });

  test('should display the initial instruction line', async ({ page }) => {
    // Arrange: second initial line is the usage hint, written to xterm on mount
    // Act: locate the terminal content region
    const content = page.locator(SEL.terminalContent);
    // Assert: the hint text is rendered in the terminal container
    await expect(content).toContainText('Type commands or view eval output here.', { timeout: 5_000 });
  });

  test('should have scrollable overflow on the xterm viewport element', async ({ page }) => {
    // Arrange: xterm.js injects .xterm-viewport with overflow-y:scroll inside terminal-content
    // Wait for xterm to mount
    await page.locator('[data-testid="terminal-content"] .xterm-viewport').waitFor({ timeout: 5_000 });
    // Act: evaluate the computed style for the xterm viewport
    const overflowY = await page.locator('[data-testid="terminal-content"] .xterm-viewport').evaluate(
      (el) => getComputedStyle(el).overflowY
    );
    // Assert: the viewport is configured to scroll when content overflows
    expect(['auto', 'scroll']).toContain(overflowY);
  });

  test('should render at least 2 row elements inside xterm-rows on initial load', async ({ page }) => {
    // Arrange: xterm renders rows as div children of .xterm-rows (default 24 rows minimum)
    // Wait for xterm to mount and rows to render
    await page.locator('[data-testid="terminal-content"] .xterm-rows').waitFor({ timeout: 5_000 });
    // Act: count all div children of .xterm-rows (one per terminal row)
    const lineCount = await page.locator(`${SEL.terminalContent} .xterm-rows > div`).count();
    // Assert: minimum 2 rows are present (xterm fills the viewport height)
    expect(lineCount).toBeGreaterThanOrEqual(2);
  });
});
