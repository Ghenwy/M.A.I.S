import type { Page } from '@playwright/test';
import { SEL } from './selectors';

export async function openAdvancedControls(page: Page): Promise<void> {
  const advancedSection = page.locator(SEL.advancedSection);
  const isOpen = await advancedSection.evaluate((element) => {
    return element instanceof HTMLDetailsElement ? element.open : false;
  });

  if (!isOpen) {
    await page.locator(SEL.advancedToggle).click();
  }
}
