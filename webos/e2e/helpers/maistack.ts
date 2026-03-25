import { expect, type Page } from '@playwright/test';

import { openDockApp } from './dock';

export async function openMaiStack(page: Page, settleMs = 1_500): Promise<void> {
  await page.locator('[data-app-id="maistack"]').first().waitFor({ state: 'attached', timeout: 15_000 });
  await openDockApp(page, 'maistack', settleMs);
  await expect(page.locator('.os-window').first()).toBeVisible({ timeout: 15_000 });
}
