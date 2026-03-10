import { test, expect } from '@playwright/test';
import { mockAllApis } from './helpers/api-mocks';
import { SEL } from './helpers/selectors';

test.describe('09 - TerminalPane', () => {
  test.beforeEach(async ({ page }) => {
    // Arrange: mock all APIs then navigate to the app
    await mockAllApis(page);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should render the terminal pane container', async ({ page }) => {
    // Arrange: page loaded in beforeEach
    // Act: locate the outer panel wrapper
    const pane = page.locator(SEL.terminalPane);
    // Assert: container is present and visible
    await expect(pane).toBeVisible();
  });

  test('should display the initial header line "[Agent Lab Terminal]"', async ({ page }) => {
    // Arrange: TerminalPane initialises lines with '[Agent Lab Terminal]' as first entry
    // Act: locate the terminal content region
    const content = page.locator(SEL.terminalContent);
    // Assert: the initial header line is rendered inside the content div
    await expect(content.getByText('[Agent Lab Terminal]')).toBeVisible();
  });

  test('should display the initial instruction line', async ({ page }) => {
    // Arrange: second initial line is the usage hint
    // Act: locate the terminal content region
    const content = page.locator(SEL.terminalContent);
    // Assert: the hint text is rendered as a terminal line
    await expect(content.getByText('Type commands or view eval output here.')).toBeVisible();
  });

  test('should have scrollable overflow on the terminal content element', async ({ page }) => {
    // Arrange: terminal-content has overflow-y:auto in the component stylesheet
    // Act: evaluate the computed style for the content container
    const overflowY = await page.locator(SEL.terminalContent).evaluate(
      (el) => getComputedStyle(el).overflowY
    );
    // Assert: the element is configured to scroll when content overflows
    expect(['auto', 'scroll']).toContain(overflowY);
  });

  test('should render at least 2 terminal-line elements on initial load', async ({ page }) => {
    // Arrange: initial state has 3 lines including an empty trailing line
    // Act: count all .terminal-line children inside terminal-content
    const lineCount = await page.locator(`${SEL.terminalContent} .terminal-line`).count();
    // Assert: minimum 2 meaningful initial lines are present
    expect(lineCount).toBeGreaterThanOrEqual(2);
  });
});
