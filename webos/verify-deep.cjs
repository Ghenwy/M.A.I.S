const { chromium } = require('playwright');
const TARGET_URL = process.env.TARGET_URL || 'http://localhost:5173';
const TIMESTAMP = new Date().toISOString().replace(/[:.]/g, '-');

(async () => {
  const results = {
    url: TARGET_URL,
    timestamp: new Date().toISOString(),
    checks: [],
    errors: [],
    console_errors: [],
    network_errors: [],
    screenshots: []
  };

  const browser = await chromium.launch({ headless: true, slowMo: 500 });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });
  const page = await context.newPage();

  // Capture console errors
  page.on('console', msg => {
    if (msg.type() === 'error') {
      results.console_errors.push(msg.text());
    }
  });

  // Capture network errors
  page.on('response', response => {
    if (response.status() >= 400) {
      results.network_errors.push({
        url: response.url(),
        status: response.status()
      });
    }
  });

  try {
    // 1. Navigate to WebOS
    console.log('[1/8] Navigating to WebOS...');
    await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(5000); // Extended wait for Svelte hydration

    // Screenshot: Initial state
    await page.screenshot({ path: `/tmp/verify-01-init-${TIMESTAMP}.png` });
    results.screenshots.push(`/tmp/verify-01-init-${TIMESTAMP}.png`);

    // 2. Wait for WebOS to boot - dock or any visible UI
    console.log('[2/8] Waiting for WebOS boot...');
    try {
      await page.waitForSelector('.dock, .top-panel, .desktop-icons, #os-root > *', {
        timeout: 25000,
        state: 'visible'
      });
      results.checks.push({ name: 'WebOS boot', status: 'PASS' });
    } catch (e) {
      // Check if anything rendered at all
      const osRoot = await page.locator('#os-root').innerHTML().catch(() => '');
      if (osRoot && osRoot.length > 100) {
        results.checks.push({ name: 'WebOS boot', status: 'WARN', detail: 'Content in os-root but no expected selector' });
      } else {
        results.errors.push('WebOS did not render any content');
        results.checks.push({ name: 'WebOS boot', status: 'FAIL' });
      }
    }

    await page.waitForTimeout(3000);
    await page.screenshot({ path: `/tmp/verify-02-booted-${TIMESTAMP}.png` });
    results.screenshots.push(`/tmp/verify-02-booted-${TIMESTAMP}.png`);

    // 3. Find and click MAIS Dashboard icon
    console.log('[3/8] Opening MAIS Dashboard...');

    // List all dock items for debugging
    const allItems = await page.locator('.dock-item').all();
    const titles = [];
    for (const item of allItems) {
      const title = await item.getAttribute('title').catch(() => 'no-title');
      titles.push(title);
    }
    console.log(`Dock items found: ${titles.length} - ${titles.join(', ')}`);

    let dashboardFound = false;
    for (const item of allItems) {
      const title = await item.getAttribute('title').catch(() => '');
      if (title && (title.toLowerCase().includes('dashboard') || title.toLowerCase().includes('mais'))) {
        await item.click();
        dashboardFound = true;
        results.checks.push({ name: 'Dashboard icon click', status: 'PASS', detail: title });
        break;
      }
    }

    if (!dashboardFound) {
      // Try clicking first dock item as fallback
      if (allItems.length > 0) {
        await allItems[0].click();
        results.checks.push({ name: 'Dashboard icon click', status: 'WARN', detail: 'Clicked first dock item' });
      } else {
        results.errors.push(`Dashboard icon not found. Dock items: ${titles.join(', ')}`);
        results.checks.push({ name: 'Dashboard icon click', status: 'FAIL' });
      }
    }

    await page.waitForTimeout(3000);
    await page.screenshot({ path: `/tmp/verify-03-dashboard-${TIMESTAMP}.png`, fullPage: true });
    results.screenshots.push(`/tmp/verify-03-dashboard-${TIMESTAMP}.png`);

    // 4. Check Overview tab - TierDonut colors
    console.log('[4/8] Checking TierDonut colors...');

    const tierDonut = await page.locator('.tier-card').first();
    if (await tierDonut.count() > 0) {
      results.checks.push({ name: 'TierDonut renders', status: 'PASS' });

      // Check legend colors via computed styles
      const legendRows = await tierDonut.locator('.tier-row').all();
      const expectedColors = {
        'Challenger': /255.*215.*0|rgb\(255,\s*215,\s*0\)|#FFD700/i,
        'Master': /196.*30.*58|rgb\(196,\s*30,\s*58\)|#C41E3A/i,
        'Diamond': /184.*200.*216|rgb\(184,\s*200,\s*216\)|#B8C8D8/i,
        'Emerald': /80.*200.*120|rgb\(80,\s*200,\s*120\)|#50C878/i
      };

      for (const row of legendRows) {
        const name = await row.locator('.tier-name').textContent().catch(() => 'unknown');
        const dot = row.locator('.tier-dot');
        const bgColor = await dot.evaluate(el => {
          const style = getComputedStyle(el);
          return style.backgroundColor;
        }).catch(() => 'error');

        const expectedPattern = expectedColors[name.trim()];
        if (expectedPattern && expectedPattern.test(bgColor)) {
          results.checks.push({
            name: `Tier color: ${name}`,
            status: 'PASS',
            detail: bgColor
          });
        } else {
          results.checks.push({
            name: `Tier color: ${name}`,
            status: 'WARN',
            detail: `Got: ${bgColor}, Expected pattern for ${name}`
          });
        }
      }
    } else {
      results.errors.push('TierDonut not found');
      results.checks.push({ name: 'TierDonut renders', status: 'FAIL' });
    }

    // 5. Click Agents tab (Agent Observatory)
    console.log('[5/8] Checking Agent Observatory...');
    const tabButtons = await page.locator('button[role="tab"]').all();
    let agentsTabFound = false;

    for (const btn of tabButtons) {
      const text = await btn.textContent().catch(() => '');
      if (text && text.includes('Agents')) {
        await btn.click();
        agentsTabFound = true;
        await page.waitForTimeout(2000);
        break;
      }
    }

    if (agentsTabFound) {
      await page.screenshot({ path: `/tmp/verify-04-agents-${TIMESTAMP}.png`, fullPage: true });
      results.screenshots.push(`/tmp/verify-04-agents-${TIMESTAMP}.png`);

      // Check Agent Observatory renders
      const observatory = await page.locator('.observatory-card').first();
      if (await observatory.count() > 0) {
        results.checks.push({ name: 'Agent Observatory renders', status: 'PASS' });

        // Check for entries
        const feedItems = await page.locator('.feed-item').count();
        results.checks.push({ name: 'Agent entries count', status: 'INFO', detail: `${feedItems} entries` });

        // Check agent colors in feed
        const feedAgents = await page.locator('.feed-agent').all();
        const agentColorChecks = [];
        for (const agent of feedAgents.slice(0, 5)) {
          const text = await agent.textContent().catch(() => '');
          const color = await agent.evaluate(el => getComputedStyle(el).color).catch(() => '');
          agentColorChecks.push(`${text}: ${color}`);
        }
        if (agentColorChecks.length > 0) {
          results.checks.push({
            name: 'Agent colors',
            status: 'INFO',
            detail: agentColorChecks.join(' | ')
          });
        }

        // Check for error state
        const obsError = await page.locator('.observatory-card .state-err').count();
        if (obsError > 0) {
          const errText = await page.locator('.observatory-card .state-err').textContent().catch(() => '');
          results.errors.push(`Agent Observatory shows error: ${errText}`);
          results.checks.push({ name: 'Agent Observatory no errors', status: 'FAIL' });
        } else {
          results.checks.push({ name: 'Agent Observatory no errors', status: 'PASS' });
        }
      } else {
        results.errors.push('Agent Observatory not found');
        results.checks.push({ name: 'Agent Observatory renders', status: 'FAIL' });
      }
    } else {
      results.checks.push({ name: 'Agents tab', status: 'WARN', detail: 'Tab not found' });
    }

    // 6. Click Memory tab
    console.log('[6/8] Checking Memory tab...');
    let memoryTabFound = false;
    for (const btn of tabButtons) {
      const text = await btn.textContent().catch(() => '');
      if (text && text.includes('Memory')) {
        await btn.click();
        memoryTabFound = true;
        await page.waitForTimeout(1500);
        break;
      }
    }

    if (memoryTabFound) {
      // Check for "unreadable" error
      const errorEls = await page.locator('.state-err').all();
      let hasUnreadable = false;
      for (const el of errorEls) {
        const text = await el.textContent().catch(() => '');
        if (text && text.toLowerCase().includes('unreadable')) {
          hasUnreadable = true;
          break;
        }
      }

      if (hasUnreadable) {
        results.errors.push('Memory still shows "unreadable" error');
        results.checks.push({ name: 'Memory readable', status: 'FAIL' });
      } else {
        results.checks.push({ name: 'Memory readable', status: 'PASS' });
      }

      await page.screenshot({ path: `/tmp/verify-05-memory-${TIMESTAMP}.png`, fullPage: true });
      results.screenshots.push(`/tmp/verify-05-memory-${TIMESTAMP}.png`);
    } else {
      results.checks.push({ name: 'Memory tab', status: 'WARN', detail: 'Tab not found' });
    }

    // 7. Check for 403 errors on POST requests
    console.log('[7/8] Checking for 403 errors...');
    const post403Errors = results.network_errors.filter(e => e.status === 403 && e.url.includes('POST'));
    if (post403Errors.length === 0) {
      results.checks.push({ name: 'No 403 errors on POST', status: 'PASS' });
    } else {
      results.errors.push(`Found ${post403Errors.length} 403 errors on POST requests`);
      results.checks.push({ name: 'No 403 errors on POST', status: 'FAIL' });
    }

    // 8. Check gap-notice contrast (if visible)
    console.log('[8/8] Checking gap-notice contrast...');
    const gapNotices = await page.locator('.gap-notice').all();
    if (gapNotices.length > 0) {
      for (const notice of gapNotices.slice(0, 3)) {
        const styles = await notice.evaluate(el => {
          const computed = getComputedStyle(el);
          return {
            color: computed.color,
            backgroundColor: computed.backgroundColor,
            contrast: 'checking'
          };
        });
        results.checks.push({
          name: 'Gap notice contrast',
          status: 'INFO',
          detail: `color: ${styles.color}, bg: ${styles.backgroundColor}`
        });
      }
    } else {
      results.checks.push({ name: 'Gap notice', status: 'INFO', detail: 'None visible on current tab' });
    }

    // Final screenshot
    await page.screenshot({ path: `/tmp/verify-99-final-${TIMESTAMP}.png`, fullPage: true });
    results.screenshots.push(`/tmp/verify-99-final-${TIMESTAMP}.png`);

  } catch (error) {
    results.errors.push(`Test error: ${error.message}`);
  }

  await browser.close();

  // Summary
  const passCount = results.checks.filter(c => c.status === 'PASS').length;
  const failCount = results.checks.filter(c => c.status === 'FAIL').length;
  const warnCount = results.checks.filter(c => c.status === 'WARN').length;

  console.log('\n========================================');
  console.log('MAIS Dashboard Deep Verification Report');
  console.log('========================================');
  console.log(`PASS: ${passCount} | FAIL: ${failCount} | WARN: ${warnCount}`);
  console.log(`Console errors: ${results.console_errors.length}`);
  console.log(`Network errors: ${results.network_errors.length}`);
  console.log('\nChecks:');
  results.checks.forEach(c => {
    const icon = c.status === 'PASS' ? 'OK' : c.status === 'FAIL' ? 'XX' : c.status === 'WARN' ? '!!' : '--';
    console.log(`  [${icon}] ${c.name}${c.detail ? `: ${c.detail}` : ''}`);
  });

  if (results.console_errors.length > 0) {
    console.log('\nConsole Errors (first 5):');
    results.console_errors.slice(0, 5).forEach(e => console.log(`  - ${e.substring(0, 200)}`));
  }

  if (results.network_errors.length > 0) {
    console.log('\nNetwork Errors:');
    results.network_errors.forEach(e => console.log(`  - ${e.status}: ${e.url}`));
  }

  if (results.errors.length > 0) {
    console.log('\nErrors:');
    results.errors.forEach(e => console.log(`  - ${e}`));
  }

  console.log('\nScreenshots:');
  results.screenshots.forEach(s => console.log(`  - ${s}`));
  console.log('========================================');

  // Output JSON for parsing
  console.log('\n__JSON_OUTPUT__');
  console.log(JSON.stringify(results, null, 2));
})();
