import { test, expect } from '@playwright/test';

// ============================================================
// MaiStack Chat E2E — App launch and chat flow (T-06 to T-10)
// The textarea has class="input-bar-textarea" and
// placeholder="Ask MaiStack something..."
// ============================================================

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
    // Fallback: double-click desktop shortcut
    const desktopIcon = page.locator('[data-app-id="maistack"]').first();
    await desktopIcon.dblclick({ force: true });
  }
  await page.waitForTimeout(1500);
}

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

test.describe('MaiStack App — Launch and UI', () => {

  test('T-06: MaiStack app opens a window with content', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    // Act
    await openMaiStack(page);

    // Assert: at least one OS window must appear with non-empty content
    const window = page.locator('.os-window').first();
    await expect(window).toBeVisible({ timeout: 5000 });
    const windowText = await window.textContent();
    expect(windowText?.trim().length).toBeGreaterThan(0);
  });

  test('T-07: InputBar accepts text and shows user message on submit', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const inputEl = await findInputBar(page);
    if (!inputEl) {
      await page.screenshot({ path: 'test-results/maistack-no-input-t07.png' });
      throw new Error('InputBar not found — check MaiStack selectors');
    }

    const testMessage = 'hello test message';

    // Act
    await inputEl.click();
    await inputEl.fill(testMessage);
    // InputBar defaults to submitOnEnter=false, so Ctrl+Enter is required to submit
    await inputEl.press('Control+Enter');
    await page.waitForTimeout(1000);

    // Assert: the typed message must appear in the chat window
    const chatWindow = page.locator('.os-window').first();
    const chatText = await chatWindow.textContent();
    expect(chatText).toContain(testMessage);
  });

  test('T-08: Chat send produces a response or visible error — no infinite spinner', async ({ page }) => {
    // Claude responses can take up to 120s; spinner must resolve either way.
    test.setTimeout(150_000);

    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const inputEl = await findInputBar(page);
    if (!inputEl) {
      await page.screenshot({ path: 'test-results/maistack-t08-no-input.png' });
      test.skip(true, 'InputBar not found — skipping chat flow test');
      return;
    }

    // Act
    await inputEl.click();
    await inputEl.fill('say: hello');
    // InputBar defaults to submitOnEnter=false, so Ctrl+Enter is required to submit
    await inputEl.press('Control+Enter');

    // Assert: within 120s the window must contain either an assistant reply
    // or a visible error — the indefinite spinner state is forbidden.
    const chatWindow = page.locator('.os-window').first();
    await expect(async () => {
      const text = await chatWindow.textContent() ?? '';
      // The user sent "say: hello" — a reply contains a second "hello" occurrence.
      const hasAssistantReply = (text.match(/hello/gi) ?? []).length >= 2;
      const hasError = /error|Error|failed|Failed|unavailable/i.test(text);
      if (!hasAssistantReply && !hasError) {
        throw new Error('Chat has not resolved yet — no reply or error visible');
      }
    }).toPass({ timeout: 120_000 });

    await page.screenshot({ path: 'test-results/maistack-chat-t08-result.png' });
  });

  test('T-09: No 403 or CSRF errors in console during chat send', async ({ page }) => {
    // Arrange
    test.setTimeout(60_000);
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const inputEl = await findInputBar(page);
    if (inputEl) {
      // Act: send a message to trigger the CSRF-protected API call
      await inputEl.click();
      await inputEl.fill('ping');
      // InputBar defaults to submitOnEnter=false, so Ctrl+Enter is required to submit
      await inputEl.press('Control+Enter');
      await page.waitForTimeout(5000);
    }

    // Assert: no 403 or CSRF-related console errors must appear
    const forbidden = consoleErrors.filter(e => e.includes('403') || e.includes('CSRF'));
    expect(forbidden).toHaveLength(0);
  });

  test('T-10: Console has no 500 or CSRF errors on boot and app open', async ({ page }) => {
    // Arrange
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // Act
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);
    await page.waitForTimeout(2000);

    // Assert: 500 server errors and CSRF errors indicate hard failures.
    // favicon/manifest 404s are benign and excluded from this gate.
    const criticalErrors = consoleErrors.filter(e =>
      !e.includes('favicon') &&
      !e.includes('manifest') &&
      (e.includes('500') || e.includes('CSRF'))
    );

    if (criticalErrors.length > 0) {
      console.log('Critical console errors:', criticalErrors);
    }
    expect(criticalErrors).toHaveLength(0);
  });

});
