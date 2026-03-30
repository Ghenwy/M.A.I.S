import { test, expect } from '@playwright/test';
import { openMaiStack } from './helpers/maistack';

test.use({ viewport: { width: 1280, height: 1080 } });

test.describe('MaiStack app', () => {
  test('opens with chat input and provider badge visible', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);
    await openMaiStack(page, 800);

    await expect(page.getByRole('textbox', { name: 'Message' })).toBeVisible();
    await expect(page.locator('[data-testid="active-provider-badge"]')).toBeVisible();
  });

  test('opens provider settings without mutating provider state', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);
    await openMaiStack(page, 800);

    await page.getByRole('button', { name: /Configure AI provider/i }).click();

    await expect(page.getByRole('dialog', { name: 'AI Provider Settings' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save provider settings' })).toBeVisible();

    await page.getByRole('button', { name: 'Cancel provider settings' }).click();
    await expect(page.getByRole('dialog', { name: 'AI Provider Settings' })).toBeHidden();
  });

  test('shows run panel and file tree in the standard workspace layout', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);
    await openMaiStack(page, 800);

    await page.getByRole('button', { name: 'Toggle run panel' }).click();
    await page.getByRole('tab', { name: 'Files' }).click();

    await expect(page.getByRole('region', { name: 'Run panel' })).toBeVisible();
    await expect(page.getByTestId('file-tree')).toBeVisible();
  });
});
