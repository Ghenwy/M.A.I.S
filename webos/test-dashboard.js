const { chromium } = require('playwright');
const TARGET_URL = process.env.TARGET_URL || 'http://localhost:5173';
const TIMESTAMP = new Date().toISOString().replace(/[:.]/g, '-');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const results = {
    url: TARGET_URL,
    timestamp: new Date().toISOString(),
    screenshots: [],
    consoleErrors: [],
    networkErrors: [],
    verifications: {
      agentObservatory: false,
      memoryReadable: false,
      no403Errors: true,
      widgetsRender: false
    }
  };

  page.on('console', msg => {
    if (msg.type() === 'error') {
      results.consoleErrors.push(msg.text());
    }
  });

  page.on('response', response => {
    if (response.status() >= 400) {
      results.networkErrors.push({
        url: response.url(),
        status: response.status()
      });
      if (response.status() === 403) {
        results.verifications.no403Errors = false;
      }
    }
  });

  try {
    console.log('[1/6] Navigating to WebOS...');
    await page.goto(TARGET_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);

    // Take boot screenshot
    await page.screenshot({
      path: `/home/eco-user/projects/M.A.I.S/.claude/Framework/evidence/webos-boot-${TIMESTAMP}.png`,
      fullPage: true
    });
    results.screenshots.push('webos-boot');

    console.log('[2/6] Waiting for desktop to load...');
    await page.waitForSelector('.dock-item', { timeout: 15000 });

    // Find and click MAIS Dashboard app
    console.log('[3/6] Opening MAIS Dashboard...');
    const dashboardIcon = await page.locator('.dock-item[title*="Dashboard"], .dock-item[title*="MAIS"]').first();

    if (await dashboardIcon.count() > 0) {
      await dashboardIcon.click();
      await page.waitForTimeout(2000);
    } else {
      // Fallback: look for any dock item that might be the dashboard
      const dockItems = await page.locator('.dock-item').all();
      for (const item of dockItems) {
        const title = await item.getAttribute('title');
        if (title && (title.includes('Dashboard') || title.includes('MAIS') || title.includes('mais'))) {
          await item.click();
          await page.waitForTimeout(2000);
          break;
        }
      }
    }

    // Wait for dashboard window
    await page.waitForSelector('.mais-dashboard, .window-content .mais-dashboard', { timeout: 10000 });
    await page.waitForTimeout(1500);

    console.log('[4/6] Taking screenshots of each tab...');

    // Get all tabs
    const tabs = await page.locator('.tab-btn').allTextContents();
    console.log('Found tabs:', tabs);

    // Screenshot Overview tab (default)
    await page.screenshot({
      path: `/home/eco-user/projects/M.A.I.S/.claude/Framework/evidence/dashboard-overview-${TIMESTAMP}.png`,
      fullPage: false
    });
    results.screenshots.push('dashboard-overview');

    // Check for Agent Observatory data
    console.log('[5/6] Verifying Agent Observatory...');
    const agentRows = await page.locator('.feed-item, .observatory-card .feed-list li').count();
    if (agentRows > 0) {
      results.verifications.agentObservatory = true;
      console.log(`  Agent Observatory: ${agentRows} entries found`);
    }

    // Check for "unreadable" text
    const pageContent = await page.content();
    if (!pageContent.includes('unreadable') && !pageContent.includes('Unreadable')) {
      results.verifications.memoryReadable = true;
    }

    // Click through each tab
    const tabButtons = await page.locator('.tab-btn').all();
    const tabNames = ['Overview', 'Memory', 'Agents', 'Intelligence', 'Tools'];

    for (let i = 0; i < Math.min(tabButtons.length, 5); i++) {
      try {
        await tabButtons[i].click();
        await page.waitForTimeout(800);

        const tabName = tabNames[i] || `tab-${i}`;
        await page.screenshot({
          path: `/home/eco-user/projects/M.A.I.S/.claude/Framework/evidence/dashboard-${tabName.toLowerCase()}-${TIMESTAMP}.png`,
          fullPage: false
        });
        results.screenshots.push(`dashboard-${tabName.toLowerCase()}`);
      } catch (e) {
        console.log(`  Tab ${i} click failed: ${e.message}`);
      }
    }

    console.log('[6/6] Checking widget render...');
    const widgetCount = await page.locator('.card, .widget, .vitals-bar, .tier-donut, .cost-widget').count();
    if (widgetCount >= 5) {
      results.verifications.widgetsRender = true;
    }
    console.log(`  Found ${widgetCount} widgets/cards`);

    // Final summary
    results.success = Object.values(results.verifications).every(v => v === true);

    console.log('\n=== VERIFICATION RESULTS ===');
    console.log('Agent Observatory:', results.verifications.agentObservatory ? 'PASS' : 'FAIL');
    console.log('Memory Readable:', results.verifications.memoryReadable ? 'PASS' : 'FAIL');
    console.log('No 403 Errors:', results.verifications.no403Errors ? 'PASS' : 'FAIL');
    console.log('Widgets Render:', results.verifications.widgetsRender ? 'PASS' : 'FAIL');
    console.log('Console Errors:', results.consoleErrors.length);
    console.log('Network Errors:', results.networkErrors.length);
    console.log('Screenshots:', results.screenshots.length);

  } catch (error) {
    results.error = error.message;
    console.error('ERROR:', error.message);

    await page.screenshot({
      path: `/home/eco-user/projects/M.A.I.S/.claude/Framework/evidence/dashboard-error-${TIMESTAMP}.png`,
      fullPage: true
    });
  }

  console.log('\n' + JSON.stringify(results, null, 2));
  await browser.close();
})();
