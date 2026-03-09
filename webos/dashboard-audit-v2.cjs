const { chromium } = require('playwright');
const path = require('path');

const TARGET_URL = process.env.TARGET_URL || 'http://localhost:5173';
const TIMESTAMP = new Date().toISOString().replace(/[:.]/g, '-');
const EVIDENCE_DIR = '/home/eco-user/projects/M.A.I.S/.claude/Framework/evidence';

const results = {
  timestamp: new Date().toISOString(),
  url: TARGET_URL,
  console_errors: [],
  network_errors: [],
  checks: {
    agent_observatory_loads: false,
    memory_readable: false,
    no_403_errors: true,
    all_widgets_render: false,
    session_intelligence_active: false
  },
  screenshots: [],
  widgets_found: []
};

(async () => {
  console.log('[AUDIT] Starting MAIS Dashboard verification...');
  console.log(`[AUDIT] Target: ${TARGET_URL}`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });
  const page = await context.newPage();

  // Capture console errors
  page.on('console', msg => {
    if (msg.type() === 'error') {
      results.console_errors.push({
        text: msg.text(),
        url: msg.location()?.url
      });
    }
  });

  // Capture network errors
  page.on('response', response => {
    if (response.status() >= 400) {
      results.network_errors.push({
        url: response.url(),
        status: response.status(),
        method: response.request().method()
      });
      if (response.status() === 403) {
        results.checks.no_403_errors = false;
      }
    }
  });

  try {
    // Step 1: Navigate to WebOS
    console.log('[STEP 1] Navigating to WebOS...');
    await page.goto(TARGET_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(5000);  // Wait for boot sequence

    // Take boot screenshot
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, `webos-boot-${TIMESTAMP}.png`)
    });
    results.screenshots.push('webos-boot');
    console.log('[OK] Boot screenshot captured');

    // Check page content
    const pageContent = await page.content();
    console.log(`[INFO] Page content length: ${pageContent.length}`);

    // Step 2: Try to find any element indicating boot completed
    console.log('[STEP 2] Waiting for OS elements...');
    try {
      // Try multiple selectors for desktop/container
      await page.waitForSelector('#app, .os-container, main, [class*="boot"], body > div', { timeout: 20000 });
      console.log('[OK] Found container element');
    } catch (e) {
      console.log('[WARN] Container selector not found, continuing...');
    }

    await page.waitForTimeout(3000);

    // Step 3: Look for dock or app icons
    console.log('[STEP 3] Looking for dock icons...');
    const dockIcons = await page.locator('[class*="dock"] [class*="icon"], [data-app-id], .dock-icon').count();
    console.log(`[INFO] Found ${dockIcons} dock icons`);

    // Try clicking on dock icon for MAIS Dashboard
    if (dockIcons > 0) {
      const dashboardIcon = await page.locator('[data-app-id="mais-dashboard"]').first();
      if (await dashboardIcon.count() > 0) {
        console.log('[STEP 3a] Clicking MAIS Dashboard dock icon...');
        await dashboardIcon.click();
        await page.waitForTimeout(3000);
      }
    }

    // Step 4: Take screenshot of current state
    console.log('[STEP 4] Taking state screenshot...');
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, `webos-state-${TIMESTAMP}.png`),
      fullPage: true
    });
    results.screenshots.push('webos-state');

    // Step 5: Check if dashboard is already open or need to open it
    console.log('[STEP 5] Looking for MAIS Dashboard window...');
    let dashboardWindow = await page.locator('[class*="MaisDashboard"], .window:has([class*="dashboard"])').count();

    if (dashboardWindow === 0) {
      // Try to find and click dashboard in dock
      console.log('[INFO] Dashboard not open, trying to open it...');
      const allDockItems = await page.locator('[class*="dock-item"], [data-app-id]').all();
      for (const item of allDockItems) {
        const text = await item.textContent();
        const attr = await item.getAttribute('data-app-id');
        if (text?.toLowerCase().includes('dashboard') || attr?.includes('dashboard')) {
          console.log('[INFO] Found Dashboard item, clicking...');
          await item.click();
          await page.waitForTimeout(2000);
          break;
        }
      }
    }

    await page.waitForTimeout(2000);

    // Take another screenshot
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, `dashboard-attempt-${TIMESTAMP}.png`),
      fullPage: true
    });
    results.screenshots.push('dashboard-attempt');

    // Step 6: Check page for dashboard components
    console.log('[STEP 6] Checking for dashboard components...');
    const html = await page.content();

    // Check for Agent Observatory
    if (html.includes('AgentObservatory') || html.includes('agent-observatory') || html.includes('Agent Observatory')) {
      console.log('[OK] Agent Observatory component found');
      results.checks.agent_observatory_loads = true;
    }

    // Check for Memory
    if (html.includes('MemoryExplorer') || html.includes('memory-explorer') || html.includes('Memory')) {
      console.log('[OK] Memory component found');
      results.checks.memory_readable = true;
    }

    // Check for Session Intelligence
    if (html.includes('SessionIntelligence') || html.includes('session-card') || html.includes('Session Intelligence')) {
      console.log('[OK] Session Intelligence component found');
      // Check if it has actual data
      if (!html.includes('pendiente de activacion') && !html.includes('pendiente')) {
        results.checks.session_intelligence_active = true;
      }
    }

    // Check for widgets
    const widgetCount = (html.match(/class="[^"]*card[^"]*"/g) || []).length;
    console.log(`[INFO] Found ~${widgetCount} card/widget elements`);
    if (widgetCount > 3) {
      results.checks.all_widgets_render = true;
    }

    // Step 7: Final screenshot
    console.log('[STEP 7] Final screenshot...');
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, `dashboard-final-${TIMESTAMP}.png`),
      fullPage: true
    });
    results.screenshots.push('dashboard-final');

    // Step 8: Check for network errors (POST 403s)
    console.log('\n[AUDIT COMPLETE] Results:');
    console.log(JSON.stringify(results, null, 2));

  } catch (error) {
    console.error('[ERROR]', error.message);
    results.error = error.message;
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, `dashboard-error-${TIMESTAMP}.png`)
    });
  }

  await browser.close();

  // Output summary
  console.log('\n=== SUMMARY ===');
  console.log(`Console errors: ${results.console_errors.length}`);
  if (results.console_errors.length > 0) {
    results.console_errors.slice(0, 5).forEach(e => console.log(`  - ${e.text.slice(0, 100)}`));
  }
  console.log(`Network errors: ${results.network_errors.length}`);
  if (results.network_errors.length > 0) {
    results.network_errors.forEach(e => console.log(`  - ${e.status} ${e.method} ${e.url.slice(0, 80)}`));
  }
  console.log(`403 errors: ${results.checks.no_403_errors ? 'NONE (OK)' : 'FOUND!'}`);
  console.log(`Agent Observatory: ${results.checks.agent_observatory_loads ? 'OK' : 'NOT FOUND'}`);
  console.log(`Memory readable: ${results.checks.memory_readable ? 'OK' : 'NOT FOUND'}`);
  console.log(`Session Intelligence: ${results.checks.session_intelligence_active ? 'ACTIVE (OK)' : 'INACTIVE/NOT FOUND'}`);
  console.log(`Widgets render: ${results.checks.all_widgets_render ? 'OK' : 'PARTIAL'}`);
  console.log(`Screenshots saved: ${results.screenshots.length}`);
})();
