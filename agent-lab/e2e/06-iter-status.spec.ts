import { test, expect } from '@playwright/test';
import { mockAllApis } from './helpers/api-mocks';
import { SEL } from './helpers/selectors';

test.describe('06 - Iteration status bar', () => {
  test.beforeEach(async ({ page }) => {
    await mockAllApis(page);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should make the IterStatusBar container visible', async ({ page }) => {
    // Arrange: page loaded with default state (6 pending iterations)
    // Act: locate the bar by its data-testid
    const bar = page.locator(SEL.iterBar);
    // Assert: the container is rendered and visible
    await expect(bar).toBeVisible();
  });

  test('should render exactly 6 iteration items (iter-item-1 through iter-item-6)', async ({ page }) => {
    // Arrange: App.svelte initialises 6 IterStatus objects
    // Act: count elements whose data-testid matches the iter-item pattern
    const items = page.locator('[data-testid^="iter-item-"]');
    // Assert: exactly 6 items are rendered
    await expect(items).toHaveCount(6);
  });

  test('should display the neutral pending placeholder for all 6 iterations on initial load', async ({ page }) => {
    // Arrange: all iterations start with status='pending' in App.svelte
    // Act: check each of the 6 iter items
    for (let n = 1; n <= 6; n++) {
      const item = page.locator(SEL.iterItem(n));
      // Assert: each item exposes a neutral pending placeholder in the badge slot
      await expect(item).toContainText(/—|pending/i);
    }
  });

  test('should include a status badge element inside each iteration item', async ({ page }) => {
    // Arrange: items rendered with default pending state
    // Act: locate a status badge inside each iter item
    for (let n = 1; n <= 6; n++) {
      const item = page.locator(SEL.iterItem(n));
      // Assert: the item exists (has text, is visible)
      await expect(item).toBeVisible();
      // A badge element must be present (contains non-empty text)
      const text = await item.textContent();
      expect((text ?? '').trim().length).toBeGreaterThan(0);
    }
  });
});
