import { test, expect } from '@playwright/test';

const BOOT_WAIT = 2000;

async function revealDock(page: import('@playwright/test').Page) {
  const viewport = page.viewportSize()!;
  await page.mouse.move(viewport.width / 2, viewport.height - 2);
  await page.waitForTimeout(400);
}

async function openMaiStack(page: import('@playwright/test').Page) {
  await page.locator('[data-app-id="maistack"]').first().waitFor({ state: 'attached', timeout: 15000 });
  await revealDock(page);
  const dockItem = page.locator('#os-dock-container [data-app-id="maistack"]');
  if (await dockItem.count() > 0 && await dockItem.isVisible()) {
    await dockItem.click({ force: true });
  } else {
    // Fallback: double-click desktop shortcut
    const desktopIcon = page.locator('[data-app-id="maistack"]').first();
    await desktopIcon.scrollIntoViewIfNeeded();
    await desktopIcon.dblclick({ force: true });
  }
  
  // Wait for the window to actually open
  const win = page.locator('.os-window').first();
  await win.waitFor({ state: 'visible', timeout: 15000 });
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

test.describe('MaiStack Sessions and Context Verification', () => {

  test('T-11: Session persistence across reloads', async ({ page }) => {
    test.setTimeout(180_000);

    // Initial Load
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);
    await openMaiStack(page);

    const inputEl = await findInputBar(page);
    expect(inputEl).not.toBeNull();

    const uniqueId = Date.now().toString();
    const testMessage = `Test persistence message: ${uniqueId}`;

    // Act: Send message
    await inputEl!.click();
    await inputEl!.fill(testMessage);
    await inputEl!.press('Control+Enter');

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

    // Assert: The message should still be there, either auto-loaded or via sidebar
    let restoredText = await page.locator('.os-window').first().textContent() ?? '';
    
    if (!restoredText.includes(uniqueId)) {
        // Try clicking the first element in the session list on sidebar
        const firstSession = page.locator('.session-list-item').first();
        if (await firstSession.count() > 0) {
            await firstSession.click();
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

    const inputEl = await findInputBar(page);
    expect(inputEl).not.toBeNull();

    // Send Secret
    await inputEl!.click();
    await inputEl!.fill('My secret word is "Ostrich". Please just say "ok".');
    await inputEl!.press('Control+Enter');
    
    await page.waitForTimeout(8000); // Give it time to response

    // Send 5 dummy messages to simulate a long conversation
    for (let i = 0; i < 5; i++) {
        await inputEl!.click();
        await inputEl!.fill(`This is dummy message ${i}, just reply with "received".`);
        await inputEl!.press('Control+Enter');
        await page.waitForTimeout(5000); // Wait for the network/AI
    }

    // Ask for the secret
    await inputEl!.click();
    await inputEl!.fill('What was my secret word from the beginning?');
    await inputEl!.press('Control+Enter');

    // Verify it knows the secret
    const chatWindow = page.locator('.os-window').first();
    await expect(async () => {
        const text = await chatWindow.textContent() ?? '';
        // "Ostrich" is typed by user once. Assistant responding with it means 2+ occurrences.
        const occurrences = (text.match(/Ostrich/gi) ?? []).length;
        expect(occurrences).toBeGreaterThanOrEqual(2);
    }).toPass({ timeout: 60_000 });
  });

});
