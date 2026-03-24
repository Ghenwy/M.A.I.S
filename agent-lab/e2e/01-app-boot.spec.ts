import { test, expect } from '@playwright/test';
import { mockAllApis } from './helpers/api-mocks';
import { SEL } from './helpers/selectors';

test.describe('01 - App boot', () => {
  test.beforeEach(async ({ page }) => {
    await mockAllApis(page);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should load the page without an HTTP error', async ({ page }) => {
    // Arrange: page is loaded in beforeEach
    // Act: check the response of the root URL
    const response = await page.request.get('/');
    // Assert: server responds with 200
    expect(response.status()).toBe(200);
  });

  test('should set the html lang attribute to en', async ({ page }) => {
    // Arrange: page loaded in beforeEach
    // Act: read the lang attribute from the root element
    const lang = await page.locator('html').getAttribute('lang');
    // Assert: lang is explicitly set to English
    expect(lang).toBe('en');
  });

  test('should display the MAIS+ AGENT LAB logo in the sidebar', async ({ page }) => {
    // Arrange: page loaded in beforeEach
    // Act: locate the logo element by its text content
    const logo = page.locator('.logo');
    // Assert: logo is visible and contains the expected brand text
    await expect(logo).toBeVisible();
    await expect(logo).toContainText('MAIS+ AGENT LAB');
  });

  test('should render the primary workspace columns', async ({ page }) => {
    // Arrange: page loaded in beforeEach
    // Act: locate the two main workspace columns
    const agentListColumn = page.locator(SEL.agentListColumn);
    const agentDetailColumn = page.locator(SEL.agentDetailColumn);
    // Assert: both halves of the workspace are present and visible
    await expect(agentListColumn).toBeVisible();
    await expect(agentDetailColumn).toBeVisible();
  });

  test('should render the main content area with ScoreMatrix', async ({ page }) => {
    // Arrange: page loaded in beforeEach
    // Act: locate the score matrix data-testid element
    const matrix = page.locator(SEL.scoreMatrix);
    // Assert: the main content area is rendered and contains the table
    await expect(matrix).toBeVisible();
  });

  test('should load a monospaced font on the control panel', async ({ page }) => {
    // Arrange: page loaded in beforeEach
    // Act: read the computed fontFamily on the control panel element
    const fontFamily = await page
      .locator(SEL.controlPanel)
      .first()
      .evaluate((el) => getComputedStyle(el).fontFamily);
    // Assert: the font stack includes a monospaced family (mono or monospace)
    expect(fontFamily.toLowerCase()).toMatch(/mono/);
  });

  test('should not emit any console errors during page boot', async ({ page }) => {
    // Arrange: collect console errors BEFORE navigation
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    // Act: navigate fresh with the error listener in place
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Assert: no console errors were emitted
    expect(consoleErrors).toHaveLength(0);
  });
});
