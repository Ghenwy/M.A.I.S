#!/usr/bin/env node
'use strict';

/**
 * @owner mais_tech_excell
 * MAIS+ Remote Monitor - Facade
 * Entry point and watch mode orchestrator.
 * Delegates metric collection to monitor-collectors.js
 * and display/persistence to monitor-reporters.js
 *
 * @module monitoring/remote-monitor
 * @version 2.0.0
 *
 * Usage:
 *   node remote-monitor.js              # Watch mode (default)
 *   node remote-monitor.js --watch 5    # Custom interval
 *   node remote-monitor.js --once       # Single report
 *   node remote-monitor.js --html       # HTML dashboard
 *   node remote-monitor.js --json       # JSON output
 *
 * @requires settings.local.json - Configuration and credentials
 */

const fs = require('fs');

const { getAllMetrics, log } = require('./monitor-collectors');
const { printReport, updateHistory, generateHTML, saveHTML, exec } = require('./monitor-reporters');

// Re-export exec from collectors (reporters re-exports it for saveHTML browser open)
// Pull exec directly from collectors for startWatchMode
const { exec: sshExec } = require('./monitor-collectors');

async function startWatchMode(interval = 30) {
  log(`\n[*] Watch mode: Updating every ${interval}s (Ctrl+C to exit)`, 'cyan');
  log(`   Opening HTML report in browser...`, 'cyan');

  let history = [];
  let maxMinHistory = require('./monitor-reporters').loadHistory();

  // Generate initial HTML
  const metrics = getAllMetrics();
  metrics.timestamp = Date.now();
  history.push(metrics);
  maxMinHistory = updateHistory(metrics);

  const html = generateHTML(metrics, history, maxMinHistory);
  const htmlPath = saveHTML(html);

  // Open in browser
  try {
    sshExec(`start ${htmlPath}`);
  } catch (e) {
    log(`\nHTML saved to: ${htmlPath}`, 'yellow');
  }

  // Watch loop
  let consecutiveErrors = 0;
  const maxErrors = 5;

  const intervalId = setInterval(() => {
    try {
      const newMetrics = getAllMetrics();
      newMetrics.timestamp = Date.now();

      history.push(newMetrics);
      if (history.length > 20) history.shift(); // Keep last 20 data points

      maxMinHistory = updateHistory(newMetrics);

      printReport(newMetrics, maxMinHistory);
      log(`\n[*] Watching... (Ctrl+C to exit)`, 'cyan');

      const newHtml = generateHTML(newMetrics, history, maxMinHistory);
      fs.writeFileSync(htmlPath, newHtml);

      // Reset error counter on success
      consecutiveErrors = 0;

    } catch (error) {
      consecutiveErrors++;
      log(`\n[!] Connection error (${consecutiveErrors}/${maxErrors}): ${error.message.replace(/\.*/, '').split('\n')[0]}`, 'yellow');

      if (consecutiveErrors >= maxErrors) {
        log(`\n[X] Too many consecutive errors. Stopping monitor.`, 'red');
        log(`  Check VPN/SSH connection and try again.`, 'yellow');
        clearInterval(intervalId);
        process.exit(1);
      }
    }
  }, interval * 1000);

  // Handle exit
  process.on('SIGINT', () => {
    clearInterval(intervalId);
    log('\n\n[OK] Monitor stopped', 'green');
    process.exit(0);
  });
}

function main() {
  const args = process.argv.slice(2);
  const watchMode = args.includes('--watch');
  const jsonMode = args.includes('--json');
  const htmlMode = args.includes('--html');
  const onceMode = args.includes('--once');
  const watchIntervalArg = args.indexOf('--watch') !== -1 && args[args.indexOf('--watch') + 1]
    ? args[args.indexOf('--watch') + 1]
    : null;

  let watchInterval = 30;
  if (watchIntervalArg !== null) {
    watchInterval = parseInt(watchIntervalArg);
    if (isNaN(watchInterval) || watchInterval < 1) {
      log('Error: --watch interval must be a positive number (seconds)', 'red');
      process.exit(1);
    }
  }

  // Default behavior: watch mode (unless --json, --html, or --once specified)
  if (!jsonMode && !htmlMode && !onceMode) {
    startWatchMode(watchInterval);
    return;
  }

  if (watchMode && !jsonMode && !htmlMode) {
    startWatchMode(watchInterval);
    return;
  }

  // Single report
  const metrics = getAllMetrics();

  // Always update history
  const maxMinHistory = updateHistory(metrics);

  if (jsonMode) {
    console.log(JSON.stringify(metrics, null, 2));
  } else if (htmlMode) {
    const html = generateHTML(metrics, [], maxMinHistory);
    const htmlPath = saveHTML(html);
    log(`\n[OK] HTML report generated: ${htmlPath}`, 'green');
    try {
      sshExec(`start ${htmlPath}`);
    } catch (e) {
      // Ignore browser open error
    }
  } else {
    printReport(metrics, maxMinHistory);
  }
}

if (require.main === module) {
  main();
}

// Backward-compatible export
module.exports = { getAllMetrics };
