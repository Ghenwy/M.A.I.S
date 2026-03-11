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
  widgets_found: [],
  widgets_with_data: []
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
    await page.waitForTimeout(2000);

    // Take boot screenshot
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, `webos-boot-${TIMESTAMP}.png`)
    });
    results.screenshots.push('webos-boot');

    // Step 2: Wait for desktop to load
    console.log('[STEP 2] Waiting for desktop...');
    await page.waitForSelector('.desktop', { timeout: 15000 });
    await page.waitForTimeout(1000);

    // Step 3: Find and click MAIS Dashboard app
    console.log('[STEP 3] Opening MAIS Dashboard...');
    const dashboardIcon = await page.locator('[data-app-id="mais-dashboard"], .dock-icon:has-text("Dashboard")').first();

    if (await dashboardIcon.count() > 0) {
      await dashboardIcon.click();
      await page.waitForTimeout(2000);
    } else {
      // Try double-clicking desktop icon
      const desktopIcon = await page.locator('.desktop-icon:has-text("Dashboard")').first();
      if (await desktopIcon.count() > 0) {
        await desktopIcon.dblclick();
        await page.waitForTimeout(2000);
      }
    }

    // Wait for dashboard window
    await page.waitForSelector('.window.mais-dashboard, [class*="MaisDashboard"]', { timeout: 10000 });
    await page.waitForTimeout(1500);

    await page.screenshot({
      path: path.join(EVIDENCE_DIR, `dashboard-overview-${TIMESTAMP}.png`),
      fullPage: true
    });
    results.screenshots.push('dashboard-overview');

    // Step 4: Check for Agent Observatory
    console.log('[STEP 4] Checking Agent Observatory...');
    const agentObs = await page.locator('.agent-observatory, [class*="AgentObservatory"]').first();
    if (await agentObs.count() > 0) {
      const text = await agentObs.textContent();
      if (text && !text.includes('unreadable') && !text.includes('error')) {
        results.checks.agent_observatory_loads = true;
      }
    }

    // Step 5: Check Memory panel
    console.log('[STEP 5] Checking Memory panel...');
    const memoryPanel = await page.locator('.memory-explorer, [class*="Memory"]').first();
    if (await memoryPanel.count() > 0) {
      const text = await memoryPanel.textContent();
      if (text && !text.includes('unreadable') && !text.includes('Failed to read')) {
        results.checks.memory_readable = true;
      }
    }

    // Step 6: Check Session Intelligence
    console.log('[STEP 6] Checking Session Intelligence...');
    const sessionInt = await page.locator('.session-card, [class*="Session"]').first();
    if (await sessionInt.count() > 0) {
      const text = await sessionInt.textContent();
      // Check if it shows real data (not the "pendiente de activacion" message)
      if (text && !text.includes('pendiente de activacion') && text.includes('Sessions')) {
        results.checks.session_intelligence_active = true;
      }
    }

    // Step 7: Find all widget cards
    console.log('[STEP 7] Inventorying widgets...');
    const widgets = await page.locator('.card, [class*="Widget"]').all();
    for (const widget of widgets) {
      const classes = await widget.getAttribute('class');
      results.widgets_found.push(classes);
    }

    // Step 8: Check for data in widgets (not just placeholders)
    console.log('[STEP 8] Checking widget data...');
    const statCells = await page.locator('.stat-cell, .stat-value, .metric-value').all();
    let widgetsHaveData = 0;
    for (const cell of statCells) {
      const text = await cell.textContent();
      if (text && !text.includes('—') && !text.includes('...') && text.trim().length > 0) {
        widgetsHaveData++;
      }
    }
    results.checks.all_widgets_render = widgetsHaveData > 3;

    // Step 9: Check contrast issues (gap-notice, cmd-text)
    console.log('[STEP 9] Checking contrast fixes...');
    const gapNotice = await page.locator('.gap-notice').first();
    if (await gapNotice.count() > 0) {
      const styles = await gapNotice.evaluate(el => window.getComputedStyle(el));
      console.log(`[CONTRAST] gap-notice color: ${styles.color}`);
    }

    // Step 10: Click through tabs if they exist
    console.log('[STEP 10] Checking tabs...');
    const tabs = ['Memory', 'Agents', 'Intelligence', 'Tools'];
    for (const tabName of tabs) {
      const tab = await page.locator(`button:has-text("${tabName}"), [role="tab"]:has-text("${tabName}")`).first();
      if (await tab.count() > 0) {
        await tab.click();
        await page.waitForTimeout(800);
        await page.screenshot({
          path: path.join(EVIDENCE_DIR, `dashboard-${tabName.toLowerCase()}-${TIMESTAMP}.png`)
        });
        results.screenshots.push(`dashboard-${tabName.toLowerCase()}`);
      }
    }

    // Final screenshot
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, `dashboard-final-${TIMESTAMP}.png`),
      fullPage: true
    });
    results.screenshots.push('dashboard-final');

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
  console.log(`Network errors: ${results.network_errors.length}`);
  console.log(`403 errors: ${results.checks.no_403_errors ? 'NONE' : 'FOUND!'}`);
  console.log(`Agent Observatory: ${results.checks.agent_observatory_loads ? 'OK' : 'FAILED'}`);
  console.log(`Memory readable: ${results.checks.memory_readable ? 'OK' : 'FAILED'}`);
  console.log(`Session Intelligence: ${results.checks.session_intelligence_active ? 'ACTIVE' : 'INACTIVE'}`);
  console.log(`Widgets render: ${results.checks.all_widgets_render ? 'OK' : 'PARTIAL'}`);
  console.log(`Screenshots: ${results.screenshots.length}`);
})();
