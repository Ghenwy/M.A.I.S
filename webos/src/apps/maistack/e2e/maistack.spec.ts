// MaiStack IDE — E2E test skeleton (Playwright)
// All tests are skipped: dev server is not available in CI.
// To run: start `cd webos && npm run dev` then set BASE_URL=http://localhost:5173
// and run: npx playwright test webos/src/apps/maistack/e2e/maistack.spec.ts

import { test, expect, type Page } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173';

function expectText(value: string | null): string {
  expect(value).toBeTruthy();
  if (!value) {
    throw new Error('Expected text content');
  }
  return value;
}

// -----------------------------------------------------------------------
// Helper: navigate to WebOS and open MaiStack IDE app
// -----------------------------------------------------------------------
async function openMaiStack(page: Page): Promise<void> {
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  // The MaiStack app is registered in the Dock. Locate the icon by its aria-label.
  const dockButton = page.getByRole('button', { name: /MaiStack/i });
  await dockButton.click();
  // Wait until the app window is visible.
  await page.locator('.window[data-app-id="maistack"]').waitFor({ state: 'visible', timeout: 10000 });
}

// -----------------------------------------------------------------------
// UC-001: User sends message and receives streaming response
// -----------------------------------------------------------------------
test.describe('MaiStack IDE', () => {
  test('UC-001: User sends message and receives streaming response', async ({ page }) => {
    // Arrange
    await openMaiStack(page);
    const inputBar = page.getByRole('textbox', { name: /^message$/i });
    const sendButton = page.getByRole('button', { name: /send message/i });

    // Act
    await inputBar.fill('Hello, what is 2 + 2?');
    await sendButton.click();

    // Assert
    // At minimum one assistant message bubble should appear
    const assistantBubble = page.locator('.message-bubble[data-role="assistant"]').first();
    await assistantBubble.waitFor({ state: 'visible', timeout: 60000 });
    const text = expectText(await assistantBubble.textContent());
    expect(text.length).toBeGreaterThan(0);
  });

  // -----------------------------------------------------------------------
  // UC-002: User switches AI provider
  // -----------------------------------------------------------------------
  test('UC-002: User switches AI provider', async ({ page }) => {
    // Arrange
    await openMaiStack(page);
    const settingsButton = page.getByRole('button', { name: /provider settings/i });

    // Act
    await settingsButton.click();
    const providerSelect = page.getByRole('combobox', { name: /active provider/i });
    await providerSelect.selectOption('anthropic');
    const saveButton = page.getByRole('button', { name: /save/i });
    await saveButton.click();

    // Assert
    // Provider badge in the UI should reflect the new selection
    const badge = page.locator('[data-testid="active-provider-badge"]');
    await badge.waitFor({ state: 'visible' });
    const badgeText = await badge.textContent();
    expect(badgeText).toContain('Anthropic');
  });

  // -----------------------------------------------------------------------
  // UC-003: User navigates file tree
  // -----------------------------------------------------------------------
  test('UC-003: User navigates file tree', async ({ page }) => {
    // Arrange
    await openMaiStack(page);
    const fileTreeToggle = page.getByRole('button', { name: /file tree/i });

    // Act
    await fileTreeToggle.click();
    const fileTree = page.locator('[data-testid="file-tree"]');
    await fileTree.waitFor({ state: 'visible' });

    // Assert
    // At minimum the root directory entry should be visible
    const rootEntry = fileTree.locator('[data-testid="file-tree-entry"]').first();
    await rootEntry.waitFor({ state: 'visible' });
    const entryText = expectText(await rootEntry.textContent());
    expect(entryText.trim().length).toBeGreaterThan(0);
  });

  // -----------------------------------------------------------------------
  // UC-004: User views git status
  // -----------------------------------------------------------------------
  test('UC-004: User views git status', async ({ page }) => {
    // Arrange — navigate to the MaiStack Git companion app
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const dockButton = page.getByRole('button', { name: /MaiStack Git/i });
    await dockButton.click();
    await page.locator('.window[data-app-id="maistack-git"]').waitFor({ state: 'visible', timeout: 10000 });

    // Act
    const gitStatusPanel = page.locator('[data-testid="git-status-panel"]');
    await gitStatusPanel.waitFor({ state: 'visible' });

    // Assert — at minimum the panel should have some content
    const content = await gitStatusPanel.textContent();
    const gitStatusText = expectText(content);
    // One of: "nothing to commit", a file path, or branch name
    expect(gitStatusText.trim().length).toBeGreaterThan(0);
  });

  // -----------------------------------------------------------------------
  // UC-005: User commits changes
  // -----------------------------------------------------------------------
  test('UC-005: User commits changes', async ({ page }) => {
    // Arrange
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const dockButton = page.getByRole('button', { name: /MaiStack Git/i });
    await dockButton.click();
    await page.locator('.window[data-app-id="maistack-git"]').waitFor({ state: 'visible', timeout: 10000 });

    const commitInput = page.getByRole('textbox', { name: /commit message/i });
    const commitButton = page.getByRole('button', { name: /commit/i });

    // Act
    await commitInput.fill('test: SP-05 e2e verification');
    await commitButton.click();

    // Assert — feedback should appear (success or no-changes message)
    const feedback = page.locator('[data-testid="git-feedback"]');
    await feedback.waitFor({ state: 'visible', timeout: 10000 });
    const feedbackText = await feedback.textContent();
    expect(feedbackText).toBeTruthy();
  });

  // -----------------------------------------------------------------------
  // UC-006: User runs a command
  // -----------------------------------------------------------------------
  test('UC-006: User runs a command', async ({ page }) => {
    // Arrange
    await openMaiStack(page);
    const runPanelToggle = page.getByRole('button', { name: /run panel/i });

    // Act
    await runPanelToggle.click();
    const runInput = page.getByRole('textbox', { name: /command to run/i });
    await runInput.waitFor({ state: 'visible' });
    await runInput.fill('echo hello-from-e2e');

    const runButton = page.getByRole('button', { name: /^run$/i });
    await runButton.click();

    // Assert — output panel should show the echo result
    const outputPanel = page.locator('[data-testid="run-output"]');
    await outputPanel.waitFor({ state: 'visible', timeout: 15000 });
    const outputText = await outputPanel.textContent();
    expect(outputText).toContain('hello-from-e2e');
  });
});
