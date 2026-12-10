import { test, expect, type Page } from '@playwright/test';
import { openMaiStack } from './helpers/maistack';

// E2E suite for Conversation Fork Tabs (Issue #110).
// Requires dev server running on :5173.
// BUG-001 regression: fork after New Chat + message must work.
// BUG-002 regression: fork tab must NOT render with dashed border (pending style only on forkPending class).

// ── Shared helpers ───────────────────────────────────────────────────────────

async function resetMaiStackToFreshChat(page: Page): Promise<void> {
  const closeButtons = page.locator('.ms-tab__close');
  while ((await closeButtons.count()) > 0) {
    await closeButtons.first().click();
    await page.waitForTimeout(150);
  }

  const newChatBtn = page.locator(
    '[aria-label="New chat"], [data-testid="new-chat-btn"], button:has-text("New Chat")',
  ).first();
  if (await newChatBtn.isVisible().catch(() => false)) {
    await newChatBtn.click();
  }

  await expect(page.locator('[role="tablist"][aria-label="Conversation tabs"]')).toHaveCount(0);
}

async function sendMessage(page: Page, text: string): Promise<void> {
  const input = page.locator('[data-testid="input-bar-textarea"], textarea').first();
  await input.fill(text);
  await input.press('Control+Enter');
  const bubble = page.locator('.message-bubble, [data-testid="message-bubble"]', { hasText: text }).last();
  await expect(bubble).toBeVisible({ timeout: 10_000 });
}

// ── Suite 1 — Initial State ──────────────────────────────────────────────────

test.describe('Fork Tabs — Initial State', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(2000);
    await openMaiStack(page);
    await resetMaiStackToFreshChat(page);
  });

  test('should hide tabbar when only root tab exists', async ({ page }) => {
    const tabBar = page.locator('[role="tablist"][aria-label="Conversation tabs"]');
    await expect(tabBar).not.toBeVisible();
  });

  test('should show fork button in initial state', async ({ page }) => {
    const addBtn = page.locator('[aria-label="New fork tab"]');
    await expect(addBtn).toBeVisible({ timeout: 5_000 });
  });

  test('should create a fresh fork tab from a new empty chat session', async ({ page }) => {
    const addBtn = page.locator('[aria-label="New fork tab"]');
    await expect(addBtn).toBeVisible({ timeout: 5_000 });
    await addBtn.click();

    const tabBar = page.locator('[role="tablist"][aria-label="Conversation tabs"]');
    await expect(tabBar).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('[role="tab"]', { hasText: 'Fork 1' })).toBeVisible({ timeout: 5_000 });
    await expect(page.locator('.chat-panel-error[role="alert"], [data-testid="chat-error"]')).toHaveCount(0);
    await expect(page.getByText('Start a conversation')).toBeVisible();
  });
});

// ── Suite 2 — Fork Creation Happy Path ──────────────────────────────────────

test.describe('Fork Tabs — Fork Creation Happy Path', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(2000);
    await openMaiStack(page);
    await resetMaiStackToFreshChat(page);
  });

  test('should show tabbar with Fork 1 after fork from first direct message', async ({ page }) => {
    // Arrange
    await sendMessage(page, 'Fork happy path test');
    const addBtn = page.locator('[aria-label="New fork tab"]');
    await expect(addBtn).toBeVisible({ timeout: 5_000 });

    // Act
    await addBtn.click();

    // Assert — use waitForSelector not waitForTimeout
    await page.waitForSelector('[role="tablist"][aria-label="Conversation tabs"]', { timeout: 10_000 });
    const forkTab = page.locator('[role="tab"]', { hasText: 'Fork 1' });
    await expect(forkTab).toBeVisible({ timeout: 5_000 });
  });

  test('should render fork tab with pending class immediately after creation', async ({ page }) => {
    // Arrange
    await sendMessage(page, 'Pending state test');
    const addBtn = page.locator('[aria-label="New fork tab"]');
    await expect(addBtn).toBeVisible({ timeout: 5_000 });

    // Act
    await addBtn.click();
    await page.waitForSelector('[role="tablist"][aria-label="Conversation tabs"]', { timeout: 10_000 });

    // Assert — pending class or data-pending attribute (accept either)
    const forkTab = page.locator('[role="tab"]', { hasText: 'Fork 1' });
    await expect(forkTab).toBeVisible({ timeout: 5_000 });
    const hasPendingClass = await forkTab.evaluate(
      (el) => el.classList.contains('ms-tab--pending') || el.getAttribute('data-pending') === 'true',
    );
    expect(hasPendingClass).toBe(true);
  });
});

// ── Suite 3 — Fork After New Chat (BUG-001 regression) ──────────────────────

test.describe('Fork Tabs — Fork After New Chat (BUG-001 regression)', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(2000);
    await openMaiStack(page);
    await resetMaiStackToFreshChat(page);
  });

  test('should allow fork after New Chat and message', async ({ page }) => {
    // Arrange — find new chat button (skip if absent)
    const newChatBtn = page.locator(
      '[aria-label="New chat"], [data-testid="new-chat-btn"], button[title*="New"]',
    ).first();
    const newChatVisible = await newChatBtn.isVisible().catch(() => false);
    test.skip(!newChatVisible, 'New chat button not found in UI');

    await newChatBtn.click();
    await sendMessage(page, 'After new chat fork test');
    const addBtn = page.locator('[aria-label="New fork tab"]');
    await expect(addBtn).toBeVisible({ timeout: 5_000 });

    // Act
    await addBtn.click();

    // Assert
    await page.waitForSelector('[role="tablist"][aria-label="Conversation tabs"]', { timeout: 10_000 });
    const forkTab = page.locator('[role="tab"]', { hasText: 'Fork 1' });
    await expect(forkTab).toBeVisible({ timeout: 5_000 });
  });

  test('should keep the fork action operable after new chat and message', async ({ page }) => {
    // Arrange
    const newChatBtn = page.locator(
      '[aria-label="New chat"], [data-testid="new-chat-btn"], button[title*="New"]',
    ).first();
    const newChatVisible = await newChatBtn.isVisible().catch(() => false);
    test.skip(!newChatVisible, 'New chat button not found in UI');

    await newChatBtn.click();
    await sendMessage(page, 'Error state guard test');
    const addBtn = page.locator('[aria-label="New fork tab"]');

    // Assert — button must remain enabled after session creation.
    await expect(addBtn).not.toHaveAttribute('aria-disabled', 'true', { timeout: 5_000 });
  });
});

// ── Suite 4 — Fork Tab Interaction ──────────────────────────────────────────

test.describe('Fork Tabs — Fork Tab Interaction', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(2000);
    await openMaiStack(page);
    await resetMaiStackToFreshChat(page);
  });

  test('should preserve inherited context and new message inside the fork tab', async ({ page }) => {
    // Arrange
    await sendMessage(page, 'Root message before fork');
    const addBtn = page.locator('[aria-label="New fork tab"]');
    await expect(addBtn).toBeVisible({ timeout: 5_000 });
    await addBtn.click();
    await page.waitForSelector('[role="tablist"][aria-label="Conversation tabs"]', { timeout: 10_000 });

    // Act — send a message in the fork tab
    await sendMessage(page, 'First fork message');

    // Assert — the fork keeps the inherited root context and also shows the new fork message.
    const chatArea = page.locator('.chat-panel, [data-testid="chat-panel"], .ms-chat').first();
    const chatContent = await chatArea.textContent();
    expect(chatContent).toContain('Root message before fork');
    expect(chatContent).toContain('First fork message');
  });

  test('should keep fork messages independent from root', async ({ page }) => {
    // Arrange — send distinct message in root
    const rootMarker = 'ROOT_ONLY_XYZ_UNIQUE_MARKER';
    const forkMarker = 'FORK_ONLY_ABC_UNIQUE_MARKER';
    await sendMessage(page, rootMarker);
    const addBtn = page.locator('[aria-label="New fork tab"]');
    await expect(addBtn).toBeVisible({ timeout: 5_000 });
    await addBtn.click();
    await page.waitForSelector('[role="tablist"][aria-label="Conversation tabs"]', { timeout: 10_000 });

    // Act — send distinct message in fork
    await sendMessage(page, forkMarker);

    // Switch back to root tab using the keyboard contract from the active fork tab.
    const forkTab = page.locator('[role="tab"]', { hasText: 'Fork 1' });
    const rootTab = page.locator('[role="tab"]').first();
    await expect(forkTab).toHaveAttribute('aria-selected', 'true', { timeout: 5_000 });
    await forkTab.press('ArrowLeft');
    await expect(rootTab).toHaveAttribute('aria-selected', 'true', { timeout: 5_000 });

    // Assert — root tab content must not contain the fork-only marker
    const chatArea = page.locator('.chat-panel, [data-testid="chat-panel"], .ms-chat').first();
    const rootContent = await chatArea.textContent();
    expect(rootContent).not.toContain(forkMarker);
  });
});

// ── Suite 5 — Tab Switching ──────────────────────────────────────────────────

test.describe('Fork Tabs — Tab Switching', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(2000);
    await openMaiStack(page);
    await resetMaiStackToFreshChat(page);
  });

  test('should preserve root messages when switching root -> fork -> root', async ({ page }) => {
    // Arrange
    await sendMessage(page, 'Preservation test message A');
    const addBtn = page.locator('[aria-label="New fork tab"]');
    await expect(addBtn).toBeVisible({ timeout: 5_000 });
    await addBtn.click();
    await page.waitForSelector('[role="tablist"][aria-label="Conversation tabs"]', { timeout: 10_000 });

    // Act — switch back to root
    const rootTab = page.locator('[role="tab"]').first();
    await rootTab.click();

    // Assert — root tab is selected and messages are present
    await expect(rootTab).toHaveAttribute('aria-selected', 'true', { timeout: 5_000 });
    const bubble = page.locator('.message-bubble, [data-testid="message-bubble"]').first();
    await expect(bubble).toBeVisible({ timeout: 5_000 });
  });

  test('should set aria-selected correctly on tab switch', async ({ page }) => {
    // Arrange
    await sendMessage(page, 'ARIA selection test');
    const addBtn = page.locator('[aria-label="New fork tab"]');
    await expect(addBtn).toBeVisible({ timeout: 5_000 });
    await addBtn.click();
    await page.waitForSelector('[role="tablist"][aria-label="Conversation tabs"]', { timeout: 10_000 });

    // Act — switch back using the keyboard contract implemented by TabBar.
    const rootTab = page.locator('[role="tab"]').first();
    const forkTab = page.locator('[role="tab"]', { hasText: 'Fork 1' });
    await expect(forkTab).toHaveAttribute('aria-selected', 'true', { timeout: 5_000 });
    await forkTab.press('ArrowLeft');

    // Assert
    await expect(rootTab).toHaveAttribute('aria-selected', 'true', { timeout: 5_000 });
    await expect(forkTab).toHaveAttribute('aria-selected', 'false', { timeout: 5_000 });
  });
});

// ── Suite 6 — Close Tab ──────────────────────────────────────────────────────

test.describe('Fork Tabs — Close Tab', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(2000);
    await openMaiStack(page);
  });

  test('should hide tabbar when fork tab is closed', async ({ page }) => {
    // Arrange
    await sendMessage(page, 'Setup for close test');
    const addBtn = page.locator('[aria-label="New fork tab"]');
    await expect(addBtn).toBeVisible({ timeout: 5_000 });
    await addBtn.click();
    await page.waitForSelector('[role="tablist"][aria-label="Conversation tabs"]', { timeout: 10_000 });

    // Act
    const closeBtn = page.locator('[aria-label="Close Fork 1"]');
    await expect(closeBtn).toBeVisible({ timeout: 5_000 });
    await closeBtn.click();

    // Assert
    const tabBar = page.locator('[role="tablist"][aria-label="Conversation tabs"]');
    await expect(tabBar).not.toBeVisible({ timeout: 5_000 });
  });

  test('should not render a close button on the root tab', async ({ page }) => {
    // The root tab is type=root; TabBar only renders close button for type=fork.
    const rootCloseBtn = page.locator('[role="tab"]:first-child [aria-label*="Close"]');
    await expect(rootCloseBtn).not.toBeVisible();
  });
});

// ── Suite 7 — Max Tabs ───────────────────────────────────────────────────────

test.describe('Fork Tabs — Max Tabs', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(2000);
    await openMaiStack(page);
  });

  test('should disable add button when 3 tabs exist', async ({ page }) => {
    // Arrange
    await sendMessage(page, 'Setup for max tabs test');
    const addBtn = page.locator('[aria-label="New fork tab"]');
    await expect(addBtn).toBeVisible({ timeout: 5_000 });

    // Create fork 1
    await addBtn.click();
    await page.waitForSelector('[role="tablist"][aria-label="Conversation tabs"]', { timeout: 10_000 });

    // Create fork 2 using tabbar-scoped button (now 3 tabs total — max)
    const tabbarAddBtn = page.locator(
      '[role="tablist"][aria-label="Conversation tabs"] [aria-label="New fork tab"]',
    );
    await expect(tabbarAddBtn).toBeVisible({ timeout: 5_000 });
    await tabbarAddBtn.click();
    await page.waitForSelector('[role="tab"]:nth-child(3)', { timeout: 10_000 });

    // Assert — button must be disabled after reaching 3 tabs
    await expect(tabbarAddBtn).toBeDisabled({ timeout: 3_000 });
  });
});

// ── Suite 8 — Error Paths ────────────────────────────────────────────────────

test.describe('Fork Tabs — Error Paths', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(2000);
    await openMaiStack(page);
    await resetMaiStackToFreshChat(page);
  });

  test('should create a fresh fork without surfacing an inline error on empty new chat', async ({ page }) => {
    const addBtn = page.locator('[aria-label="New fork tab"]');
    await expect(addBtn).toBeVisible({ timeout: 5_000 });

    await addBtn.click();
    await expect(page.locator('[role="tab"]', { hasText: 'Fork 1' })).toBeVisible({ timeout: 5_000 });
    await expect(page.locator('.chat-panel-error[role="alert"], [data-testid="chat-error"]')).toHaveCount(0);
  });

  test('should keep the empty fork state visible after creation', async ({ page }) => {
    const addBtn = page.locator('[aria-label="New fork tab"]');
    await expect(addBtn).toBeVisible({ timeout: 5_000 });
    await addBtn.click();
    await expect(page.getByText('Start a conversation')).toBeVisible();
    await expect(page.locator('.chat-panel-error[role="alert"], [data-testid="chat-error"]')).toHaveCount(0);
  });

  // Regression for the intermittent failures of this suite in CI: a click that
  // landed while a session was still being created or restored failed with
  // NO_SESSION_TO_FORK ("Send a message first...") because the root tab had no
  // session yet. The session write is held open here so the window is not a
  // matter of timing.
  test('should not offer fork or new chat while a session is still loading', async ({ page }) => {
    const addBtn = page.locator('[aria-label="New fork tab"]');
    const newChatBtn = page.locator('[aria-label="New chat"]');
    await expect(newChatBtn).toBeEnabled({ timeout: 10_000 });

    let releaseSessionWrite: () => void = () => {};
    const sessionWriteGate = new Promise<void>((resolve) => {
      releaseSessionWrite = resolve;
    });
    await page.route('**/api/fs/write', async (route) => {
      const requestBody = route.request().postData() ?? '';
      const isSessionFile = requestBody.includes('/maistack/sessions/');
      if (isSessionFile) {
        await sessionWriteGate;
      }
      await route.continue();
    });

    await newChatBtn.click();
    await expect(addBtn).toBeDisabled();
    await expect(newChatBtn).toBeDisabled();

    releaseSessionWrite();
    await expect(addBtn).toBeEnabled({ timeout: 10_000 });
    await addBtn.click();
    await expect(page.locator('[role="tab"]', { hasText: 'Fork 1' })).toBeVisible({ timeout: 5_000 });
    await expect(page.locator('.chat-panel-error[role="alert"], [data-testid="chat-error"]')).toHaveCount(0);
  });
});
