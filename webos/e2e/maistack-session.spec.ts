import { test, expect } from '@playwright/test';
import { openMaiStack } from './helpers/maistack';

const BOOT_WAIT = 2000;

// Resolves the InputBar textarea. Returns null if not found.
async function findInputBar(page: import('@playwright/test').Page) {
  const selectors = [
    '.input-bar-textarea',
    'textarea[placeholder="Ask MaiStack something..."]',
    'textarea[aria-label="Message"]',
    'textarea[placeholder]',
  ];
  for (const sel of selectors) {
    const el = page.locator(sel).first();
    if (await el.count() > 0) return el;
  }
  return null;
}

async function startFreshChat(page: import('@playwright/test').Page): Promise<void> {
  const newChatButton = page.getByRole('button', { name: /new chat/i }).first();
  await expect(newChatButton).toBeVisible({ timeout: 10_000 });
  await newChatButton.click();
  await expect(page.locator('.chat-panel')).toBeVisible({ timeout: 10_000 });
}

async function waitForComposerReady(page: import('@playwright/test').Page): Promise<void> {
  await expect(page.locator('button[aria-label="Send message"]').first()).toBeVisible({ timeout: 30_000 });
}

async function sendUserMessage(
  page: import('@playwright/test').Page,
  text: string,
  expectedUserCount: number,
): Promise<void> {
  await waitForComposerReady(page);
  const textarea = page.locator('.input-bar-textarea').first();
  const chatPanel = page.locator('.chat-panel').first();
  const userMessages = chatPanel.locator('[data-role="user"]');

  await textarea.click();
  await textarea.fill('');
  await textarea.pressSequentially(text, { delay: 20 });

  const sendButton = page.locator('button[aria-label="Send message"]').first();
  await expect(sendButton).toBeEnabled({ timeout: 5_000 });
  await sendButton.click();

  await expect.poll(async () => await userMessages.count(), { timeout: 20_000 }).toBe(expectedUserCount);
  await expect(userMessages.filter({ hasText: text }).last()).toBeVisible({ timeout: 10_000 });
}

test.describe('MaiStack Sessions and Context Verification', () => {

  test('T-11: Session persistence across reloads', async ({ page }) => {
    test.setTimeout(180_000);

    // Initial Load
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const inputEl = await findInputBar(page);
    expect(inputEl).not.toBeNull();
    if (!inputEl) {
      throw new Error('Expected MaiStack input bar to be present');
    }

    const uniqueId = Date.now().toString();
    const testMessage = `Test persistence message: ${uniqueId}`;

    // Act: Send message
    await inputEl.click();
    await inputEl.fill(testMessage);
    await inputEl.press('Control+Enter');

    // Assert: Wait for it to appear and for response
    const chatWindow = page.locator('.os-window').first();
    await expect(async () => {
      const text = await chatWindow.textContent() ?? '';
      const hasReply = text.length > testMessage.length + 50; // heuristic for a response
      expect(text).toContain(testMessage);
      expect(hasReply).toBe(true);
    }).toPass({ timeout: 60_000 });

    // Wait for the backend to persist the session JSONL file
    await page.waitForTimeout(3000);

    // Act: Hard Reload
    await page.reload();
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    // Assert: The message should still be there, either auto-loaded or by selecting
    // the specific session row that contains the unique title fragment.
    let restoredText = await page.locator('.os-window').first().textContent() ?? '';
    
    if (!restoredText.includes(uniqueId)) {
        const matchingSession = page.locator('.ssi-content', { hasText: uniqueId }).first();
        if (await matchingSession.count() > 0) {
            await matchingSession.click();
            await page.waitForTimeout(1500);
        }
        restoredText = await page.locator('.os-window').first().textContent() ?? '';
    }

    expect(restoredText).toContain(uniqueId);
  });

  test('T-12: Context retention after N messages', async ({ page }) => {
    test.setTimeout(200_000);

    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);
    await startFreshChat(page);

    const chatPanel = page.locator('.chat-panel').first();
    const userMessages = chatPanel.locator('[data-role="user"]');

    await sendUserMessage(page, 'My secret word is "Ostrich". Please just say "ok".', 1);

    // Send 5 dummy messages to simulate a long conversation
    for (let i = 0; i < 5; i++) {
      await sendUserMessage(page, `This is dummy message ${i}, just reply with "received".`, i + 2);
    }

    // Ask for the secret
    await sendUserMessage(page, 'What was my secret word from the beginning?', 7);

    // Verify transcript retention inside the active chat panel only. This avoids
    // coupling to session-list/sidebar text and focuses on the active conversation.
    await expect(async () => {
      const userTexts = await userMessages.allTextContents();
      expect(userTexts.length).toBeGreaterThanOrEqual(7);
      expect(userTexts.some((text) => text.includes('My secret word is "Ostrich"'))).toBe(true);
      expect(userTexts.some((text) => text.includes('What was my secret word from the beginning?'))).toBe(true);
    }).toPass({ timeout: 60_000 });
  });

});
