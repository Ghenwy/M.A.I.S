import { test, expect } from '@playwright/test';

test('Screenshot and error check for localhost:5173', async ({ page }) => {
  // Capture all console messages
  const consoleLogs: any[] = [];
  page.on('console', msg => {
    consoleLogs.push({
      type: msg.type(),
      text: msg.text()
    });
  });

  // Capture page errors
  const pageErrors: any[] = [];
  page.on('pageerror', err => {
    pageErrors.push({
      error: err.message
    });
  });

  // Navigate
  const startTime = Date.now();
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle', timeout: 10000 });
  const loadTime = Date.now() - startTime;

  // Wait for content
  await page.waitForTimeout(1000);

  // Get page info
  const title = await page.title();
  const url = page.url();

  // Check for errors in DOM
  const domErrors = await page.evaluate(() => {
    const errors: any[] = [];
    document.querySelectorAll('[role="alert"], .error, [class*="error"]').forEach(el => {
      const text = el.textContent?.trim();
      if (text && text.length > 0) {
        errors.push({
          text: text.substring(0, 200),
          class: el.className,
          id: el.id
        });
      }
    });
    return errors;
  });

  // Get visible text summary
  const textSummary = await page.textContent('body');

  // Take screenshot
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const screenshotPath = `./e2e/screenshots/live-check-${timestamp}.png`;
  await page.screenshot({ path: screenshotPath, fullPage: true });

  // Log results
  console.log('========== SCREENSHOT CHECK RESULTS ==========');
  console.log(`URL: ${url}`);
  console.log(`Title: ${title}`);
  console.log(`Load Time: ${loadTime}ms`);
  console.log(`Console Messages: ${consoleLogs.length} total`);
  const errors = consoleLogs.filter(c => c.type === 'error');
  const warnings = consoleLogs.filter(c => c.type === 'warning');
  console.log(`  - Errors: ${errors.length}`);
  console.log(`  - Warnings: ${warnings.length}`);
  console.log(`Page Errors: ${pageErrors.length}`);
  console.log(`DOM Errors: ${domErrors.length}`);
  console.log(`Text Content Length: ${textSummary?.length || 0} chars`);
  console.log(`Screenshot: ${screenshotPath}`);
  
  if (errors.length > 0) {
    console.log('\nConsole Errors:');
    errors.slice(0, 10).forEach((log, i) => {
      console.log(`  [${i+1}] ${log.text}`);
    });
  }

  if (warnings.length > 0) {
    console.log('\nConsole Warnings (first 5):');
    warnings.slice(0, 5).forEach((log, i) => {
      console.log(`  [${i+1}] ${log.text}`);
    });
  }

  if (pageErrors.length > 0) {
    console.log('\nPage Errors:');
    pageErrors.forEach((err, i) => {
      console.log(`  [${i+1}] ${err.error}`);
    });
  }

  if (domErrors.length > 0) {
    console.log('\nDOM Error Elements:');
    domErrors.forEach((err, i) => {
      console.log(`  [${i+1}] ${err.text}`);
    });
  }

  console.log('============================================');
  
  expect(pageErrors).toHaveLength(0);
});
