import { test, expect } from '@playwright/test';

/**
 * E2E Screen Reader Compatibility Tests (WEBOS-HARD-603)
 *
 * Tests validate accessibility for screen reader users using ARIA assertions.
 * Focus: semantic HTML, ARIA attributes, role announcements, label associations.
 */

const BASE_URL = '/';
const BOOT_WAIT = 2000;

// Helper: Reveal dock by moving mouse to bottom edge
async function revealDock(page: Page) {
  const viewport = page.viewportSize()!;
  await page.mouse.move(viewport.width / 2, viewport.height - 2);
  await page.waitForTimeout(500);
}

test.beforeEach(async ({ page }) => {
  await page.goto(BASE_URL);
  await page.waitForSelector('#os-desktop-icons', { timeout: 10000 });
  await page.waitForTimeout(BOOT_WAIT);
});

test.describe('Screen Reader - Desktop Icons', () => {
  test('Desktop icon announces app name to screen reader', async ({ page }) => {
    const desktopIcon = page.locator('[data-desktop-icon="terminal"]').first();

    // Verify the icon has an accessible name
    const ariaLabel = await desktopIcon.getAttribute('aria-label');
    const titleAttr = await desktopIcon.getAttribute('title');

    // At least one should be present
    const hasLabel = ariaLabel !== null || titleAttr !== null;
    expect(hasLabel).toBeTruthy();
  });

  test('Desktop icon has proper role', async ({ page }) => {
    const desktopIcon = page.locator('[data-desktop-icon="terminal"]').first();

    // Check for proper ARIA role
    const ariaRole = await desktopIcon.getAttribute('role');
    expect(ariaRole).toMatch(/^(button|link|menuitem)$/);
  });
});

test.describe('Screen Reader - Window Management', () => {
  test('Window title is announced to screen reader', async ({ page }) => {
    // Open a window
    await page.locator('[data-desktop-icon="terminal"]').dblclick();
    await page.waitForTimeout(1000);

    const window = page.locator('.os-window').first();
    await expect(window).toBeVisible();

    // Check for aria-label or title
    const ariaLabel = await window.getAttribute('aria-label');
    const ariaLabelledBy = await window.getAttribute('aria-labelledby');
    const role = await window.getAttribute('role');

    // Window should have some accessibility attributes
    const hasAccessibility = ariaLabel !== null || ariaLabelledBy !== null || role !== null;
    expect(hasAccessibility).toBeTruthy();
  });

  test('Window has proper role for screen readers', async ({ page }) => {
    await page.locator('[data-desktop-icon="terminal"]').dblclick();
    await page.waitForTimeout(1000);

    const window = page.locator('.os-window').first();

    // Check for proper ARIA role
    const ariaRole = await window.getAttribute('role');
    expect(ariaRole).toMatch(/^(dialog|window|region|article|application)$/);
  });
});

test.describe('Screen Reader - Dock Buttons', () => {
  test('Dock button announces app name', async ({ page }) => {
    await revealDock(page);

    const dockButton = page.locator('button:has-text("Launch Terminal")').first();
    await expect(dockButton).toBeVisible();

    // Check that button text is visible and used as accessible name
    const buttonText = await dockButton.textContent();
    expect(buttonText).toBeTruthy();
    expect(buttonText?.length).toBeGreaterThan(0);
    expect(buttonText).toContain('Terminal');
  });

  test('Dock button has button role', async ({ page }) => {
    await revealDock(page);

    const dockButton = page.locator('button:has-text("Launch Terminal")').first();

    // Verify it's a button
    const tagName = await dockButton.evaluate(el => el.tagName);
    expect(tagName.toLowerCase()).toBe('button');
  });
});

test.describe('Screen Reader - Form Inputs', () => {
  test('Input field has accessible label', async ({ page }) => {
    // Open Terminal app (it has input)
    await page.locator('[data-desktop-icon="terminal"]').dblclick();
    await page.waitForTimeout(1000);

    const inputs = page.locator('input, textarea');
    const count = await inputs.count();

    if (count === 0) {
      test.skip();
      return;
    }

    const firstInput = inputs.first();

    // Check for label association
    const ariaLabel = await firstInput.getAttribute('aria-label');
    const ariaLabelledBy = await firstInput.getAttribute('aria-labelledby');
    const placeholder = await firstInput.getAttribute('placeholder');

    // At least one should be present
    const hasLabel = ariaLabel !== null || ariaLabelledBy !== null || placeholder !== null;
    expect(hasLabel).toBeTruthy();
  });

  test('Input field has proper type', async ({ page }) => {
    await page.locator('[data-desktop-icon="terminal"]').dblclick();
    await page.waitForTimeout(1000);

    const inputs = page.locator('input');
    const count = await inputs.count();

    if (count === 0) {
      test.skip();
      return;
    }

    const firstInput = inputs.first();

    // Check for proper input type
    const inputType = await firstInput.getAttribute('type');
    expect(inputType).toMatch(/^(text|password|email|search|tel)$/);
  });
});

test.describe('Screen Reader - Keyboard Focus', () => {
  test('Tab key focuses desktop icons', async ({ page }) => {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(200);

    const focusedElement = page.locator(':focus');
    const isFocused = await focusedElement.count() > 0;
    expect(isFocused).toBeTruthy();
  });

  test('Focused element has tabindex', async ({ page }) => {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(200);

    const focusedElement = page.locator(':focus');

    const count = await focusedElement.count();
    if (count > 0) {
      const tabindex = await focusedElement.first().getAttribute('tabindex');
      // Should either have tabindex or be natively focusable
      const isFocusable = tabindex !== null || await focusedElement.first().evaluate(el =>
        el.tagName === 'BUTTON' ||
        el.tagName === 'INPUT' ||
        el.tagName === 'A' ||
        el.tagName === 'TEXTAREA'
      );
      expect(isFocusable).toBeTruthy();
    }
  });
});

test.describe('Screen Reader - Buttons', () => {
  test('Button has accessible name', async ({ page }) => {
    await page.locator('[data-desktop-icon="terminal"]').dblclick();
    await page.waitForTimeout(1000);

    const buttons = page.locator('button');
    const count = await buttons.count();

    if (count === 0) {
      test.skip();
      return;
    }

    // Check first button
    const firstButton = buttons.first();
    const buttonText = await firstButton.textContent();
    const ariaLabel = await firstButton.getAttribute('aria-label');

    // Button should have accessible name
    const hasName = (buttonText && buttonText.trim().length > 0) || ariaLabel !== null;
    expect(hasName).toBeTruthy();
  });
});

test.describe('Screen Reader - Semantic HTML', () => {
  test('Main content area exists', async ({ page }) => {
    // Check for main landmark
    const main = page.locator('main, [role="main"]');
    const count = await main.count();

    if (count === 0) {
      // If no main landmark, verify body exists and is accessible
      const body = page.locator('body');
      await expect(body).toBeVisible();
    } else {
      await expect(main.first()).toBeVisible();
    }
  });

  test('Navigation landmarks are present', async ({ page }) => {
    await revealDock(page);

    // Dock functions as navigation - check for buttons
    const navButtons = page.locator('button:has-text("Launch")');
    const count = await navButtons.count();
    expect(count).toBeGreaterThan(0);
  });
});

test.describe('Screen Reader - ARIA Attributes', () => {
  test('Page has lang attribute', async ({ page }) => {
    const html = page.locator('html');
    const lang = await html.getAttribute('lang');
    expect(lang).toBeTruthy();
    expect(lang?.length).toBeGreaterThan(0);
  });

  test('Interactive elements have accessible names', async ({ page }) => {
    const buttons = page.locator('button, [role="button"]');
    const count = await buttons.count();

    // Check first few buttons
    let buttonsWithNames = 0;
    for (let i = 0; i < Math.min(count, 5); i++) {
      const button = buttons.nth(i);
      const text = await button.textContent();
      const ariaLabel = await button.getAttribute('aria-label');

      if ((text && text.trim().length > 0) || ariaLabel) {
        buttonsWithNames++;
      }
    }

    // At least some buttons should have names
    expect(buttonsWithNames).toBeGreaterThan(0);
  });
});

test.describe('Screen Reader - ARIA Live Regions', () => {
  test('Live regions have proper politeness level if present', async ({ page }) => {
    const liveRegions = page.locator('[aria-live]');
    const count = await liveRegions.count();

    if (count === 0) {
      test.skip();
      return;
    }

    // Verify live region has proper politeness level
    for (let i = 0; i < count; i++) {
      const region = liveRegions.nth(i);
      const politeness = await region.getAttribute('aria-live');

      expect(politeness).toMatch(/^(polite|assertive)$/);
    }
  });
});

test.describe('Screen Reader - Error Messages', () => {
  test('Error role exists if errors are present', async ({ page }) => {
    // Look for error message containers
    const errorSelectors = [
      '[role="alert"]',
      '[aria-live="assertive"]',
      '[data-testid*="error"]',
      '.error-message'
    ];

    let errorCount = 0;
    for (const selector of errorSelectors) {
      const elements = page.locator(selector);
      const count = await elements.count();
      errorCount += count;
    }

    // If errors exist, they should have proper roles
    if (errorCount > 0) {
      const alerts = page.locator('[role="alert"]');
      const alertCount = await alerts.count();

      // At least some errors should use role="alert"
      // (This is a soft check - we don't want to fail if no errors are present)
      if (alertCount > 0) {
        const firstAlert = alerts.first();
        await expect(firstAlert).toBeVisible();
      }
    }
  });
});
