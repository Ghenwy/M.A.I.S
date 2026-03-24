import { expect, type Page } from '@playwright/test';

const DOCK_REVEAL_WAIT_MS = 250;

async function moveToRevealEdge(page: Page, x: number, y: number): Promise<void> {
  await page.mouse.move(x, y);
  await page.waitForTimeout(DOCK_REVEAL_WAIT_MS);
}

export async function revealDock(page: Page): Promise<void> {
  const viewport = page.viewportSize();
  if (!viewport) return;

  // The dock currently autohides on the right edge by default, but older specs
  // assumed a bottom dock. Touch both reveal zones so the helper survives either.
  await moveToRevealEdge(page, viewport.width - 2, Math.round(viewport.height / 2));
  await moveToRevealEdge(page, Math.round(viewport.width / 2), viewport.height - 2);
}

export async function openDockApp(page: Page, appId: string, settleMs = 1_000): Promise<void> {
  const icon = page.locator(`#os-dock-container [data-app-id="${appId}"]`).first();

  await revealDock(page);
  await expect(icon).toBeVisible();

  try {
    await icon.hover();
  } catch {
    // Best-effort only; some hidden-edge states reject hover even when visible enough to focus.
  }

  await icon.scrollIntoViewIfNeeded();

  try {
    await icon.click();
  } catch {
    await icon.focus();
    await page.keyboard.press('Enter');
  }

  await page.waitForTimeout(settleMs);
}
