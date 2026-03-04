'use strict';

/**
 * MAIS+ Remote Monitor - Reporters Module
 * Terminal display, history persistence, and HTML dashboard generation
 *
 * @module monitoring/monitor-reporters
 * @version 2.0.0
 *
 * Exports: displayBar, printReport, loadHistory, saveHistory,
 *          updateHistory, generateHTML, saveHTML
 *
 * @requires monitor-collectors - log, colors, CONFIG
 * @requires shared/file-utils  - readJson, writeJson, fileExists
 */

const fs = require('fs');
const path = require('path');

const { log, colors, CONFIG } = require('./monitor-collectors');
const { readJson, writeJson, fileExists } = require('../shared/file-utils');

// History storage for max/min values
const dataBaseDir = path.join(__dirname, '../../../Framework/temp/monitoring');
const historyFile = path.join(dataBaseDir, 'remote-monitor-history.json');

/**
 * Displays progress bar in terminal
 * @param {number} value - Current value
 * @param {number} max - Maximum value (default: 100)
 * @param {number} width - Bar width in characters (default: 30)
 * @returns {string} Progress bar string
 */
function displayBar(value, max = 100, width = 30) {
  const filled = Math.round((value / max) * width);
  const empty = width - filled;
  const bar = '█'.repeat(filled) + '░'.repeat(empty);
  return `[${bar}] ${value.toFixed(1)}%`;
}

/**
 * Prints terminal report with metrics and history
 * @param {Object} metrics - Metrics object from getAllMetrics()
 * @param {Object} maxMinHistory - History object with max/min values
 */
function printReport(metrics, maxMinHistory = null) {
  console.clear();
  const hist = maxMinHistory || loadHistory();

  log('\n╔══════════════════════════════════════════════════════════════╗', 'cyan');
  log(`║        MAIS+ Remote Monitor - develop2 Server                ║`, 'cyan');
  log('╚══════════════════════════════════════════════════════════════╝', 'cyan');

  // CPU
  log('\n> CPU', 'blue');
  const cpuColor = metrics.cpu.alert ? 'red' : (metrics.cpu.usage > 50 ? 'yellow' : 'green');
  log(`  Usage: ${displayBar(metrics.cpu.usage)} ${metrics.cpu.alert ? '[ALERT]' : ''}`, cpuColor);
  log(`  Global: Max ${hist.cpu.max.toFixed(1)}% | Min ${hist.cpu.min.toFixed(1)}%`, 'reset');

  // Memory
  log('\n> MEMORY', 'blue');
  const memColor = metrics.memory.alert ? 'red' : (metrics.memory.usage > 60 ? 'yellow' : 'green');
  log(`  Total:  ${metrics.memory.total}`, 'reset');
  log(`  Used:   ${metrics.memory.used} (${metrics.memory.usage}%) ${metrics.memory.alert ? '[ALERT]' : ''}`, memColor);
  log(`  Free:   ${metrics.memory.free}`, 'reset');
  log(`  Usage:  ${displayBar(parseFloat(metrics.memory.usage))}`, memColor);
  log(`  Global: Max ${hist.memory.max.toFixed(1)}% | Min ${hist.memory.min.toFixed(1)}%`, 'reset');

  // Swap
  if (metrics.swap) {
    log('\n> SWAP', 'blue');
    const swapColor = metrics.swap.alert ? 'red' : (metrics.swap.usage > 50 ? 'yellow' : 'green');
    log(`  Total:  ${metrics.swap.total}`, 'reset');
    log(`  Used:   ${metrics.swap.used} (${metrics.swap.usage}%) ${metrics.swap.alert ? '[ALERT]' : ''}`, swapColor);
    log(`  Free:   ${metrics.swap.free}`, 'reset');
    log(`  Usage:  ${displayBar(parseFloat(metrics.swap.usage))}`, swapColor);
    log(`  Global: Max ${hist.swap.max.toFixed(1)}% | Min ${hist.swap.min.toFixed(1)}%`, 'reset');
  }

  // Disk
  log('\n> DISK (/)', 'blue');
  const diskColor = metrics.disk.alert ? 'red' : (metrics.disk.usage > 70 ? 'yellow' : 'green');
  log(`  Total:  ${metrics.disk.total}`, 'reset');
  log(`  Used:   ${metrics.disk.used} (${metrics.disk.usage}%) ${metrics.disk.alert ? '[ALERT]' : ''}`, diskColor);
  log(`  Avail:  ${metrics.disk.avail}`, 'reset');
  log(`  Usage:  ${displayBar(metrics.disk.usage)}`, diskColor);
  log(`  Global: Max ${hist.disk.max}% | Min ${hist.disk.min}%`, 'reset');

  // Load Average
  log('\n> LOAD AVERAGE', 'blue');
  log(`  1 min:  ${metrics.load.load1}`, 'reset');
  log(`  5 min:  ${metrics.load.load5}`, 'reset');
  log(`  15 min: ${metrics.load.load15}`, 'reset');

  // Uptime
  log('\n> UPTIME', 'blue');
  log(`  ${metrics.uptime}`, 'reset');

  // Global History Summary
  log('\n' + '─'.repeat(60), 'cyan');
  log('  GLOBAL HISTORY (All Time Max/Min)', 'cyan');
  log('─'.repeat(60), 'cyan');
  log(`  CPU:    Max ${hist.cpu.max.toFixed(1)}% | Min ${hist.cpu.min.toFixed(1)}%`, 'reset');
  log(`  Memory: Max ${hist.memory.max.toFixed(1)}% | Min ${hist.memory.min.toFixed(1)}%`, 'reset');
  if (metrics.swap) {
    log(`  Swap:   Max ${hist.swap.max.toFixed(1)}% | Min ${hist.swap.min.toFixed(1)}%`, 'reset');
  }
  log(`  Disk:   Max ${hist.disk.max}% | Min ${hist.disk.min}%`, 'reset');

  // Timestamp
  log('─'.repeat(60), 'cyan');
  log(`  Updated: ${new Date().toLocaleString()}`, 'cyan');
  log('═'.repeat(60), 'cyan');
}

/**
 * Loads history from JSON file
 * @returns {Object} History object with max/min values for each metric
 */
function loadHistory() {
  try {
    if (fileExists(historyFile)) {
      return readJson(historyFile);
    }

    // Try to migrate from old location
    const oldHistoryFile = path.join(__dirname, 'dataBase', 'remote-monitor-history.json');
    if (fileExists(oldHistoryFile)) {
      const oldHistory = readJson(oldHistoryFile);
      log('[*] Migrating history from old location to Framework/temp/monitoring', 'yellow');
      writeJson(historyFile, oldHistory);
      return oldHistory;
    }
  } catch (e) {
    log(`Warning: Could not load history: ${e.message}`, 'yellow');
  }
  return {
    cpu: { max: 0, min: 0.3 },
    memory: { max: 0, min: 100 },
    disk: { max: 0, min: 100 },
    swap: { max: 0, min: 100 }
  };
}

/**
 * Saves history to JSON file using atomic write
 * @param {Object} history - History object to save
 */
function saveHistory(history) {
  writeJson(historyFile, history);
}

/**
 * Updates history with new metrics and saves to file
 * @param {Object} metrics - New metrics object
 * @returns {Object} Updated history object
 */
function updateHistory(metrics) {
  const hist = loadHistory();

  // Update CPU
  hist.cpu.max = Math.max(hist.cpu.max, metrics.cpu.usage);
  hist.cpu.min = Math.min(hist.cpu.min, metrics.cpu.usage);

  // Update Memory
  const memUsage = parseFloat(metrics.memory.usage);
  hist.memory.max = Math.max(hist.memory.max, memUsage);
  hist.memory.min = Math.min(hist.memory.min, memUsage);

  // Update Disk
  hist.disk.max = Math.max(hist.disk.max, metrics.disk.usage);
  hist.disk.min = Math.min(hist.disk.min, metrics.disk.usage);

  // Update Swap (if exists)
  if (metrics.swap && metrics.swap.usage !== undefined) {
    const swapUsage = parseFloat(metrics.swap.usage);
    hist.swap.max = Math.max(hist.swap.max, swapUsage);
    hist.swap.min = Math.min(hist.swap.min, swapUsage);
  }

  saveHistory(hist);
  return hist;
}

function generateHTML(metrics, history = [], maxMinHistory = null) {
  // MAIS+ Brandbook - Product UI palette (complete)
  const c = {
    navy: '#0B0B45',      // dark background, danger base
    blue: '#1E90FF',      // primary actions, links
    cyan: '#00BFFF',      // info, highlights
    sky: '#87CEEB',       // soft surfaces, subtle borders
    green: '#32CD32',     // success, positive
    lime: '#7FFF00',      // warnings, sparse accents
    white: '#FFFFFF',     // text on dark
    ink: '#333333',       // text on light
    red: '#DC2626',       // alert (custom)
    yellow: '#F59E0B'     // warning (custom)
  };

  // Semantic color mapping based on state
  const cpuColor = metrics.cpu.alert ? c.red : (metrics.cpu.usage > 50 ? c.lime : c.green);
  const memColor = metrics.memory.alert ? c.red : (metrics.memory.usage > 60 ? c.lime : c.green);
  const diskColor = metrics.disk.alert ? c.red : (metrics.disk.usage > 70 ? c.lime : c.green);
  const swapColor = metrics.swap.alert ? c.red : (metrics.swap.usage > 50 ? c.lime : c.green);

  const maxMin = maxMinHistory || { cpu: {}, memory: {}, disk: {}, swap: {} };

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>MAIS+ Remote Monitor - develop2</title>
  ${history.length > 0 ? '<meta http-equiv="refresh" content="30">' : ''}
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
    }
    body {
      background-image: url('../../../core/assetsGraficos/imagenes/Fondos/maiswp.jpeg');
      background-size: cover;
      background-position: center;
      background-repeat: no-repeat;
      background-attachment: fixed;
      color: ${c.ink};
      padding: 40px 20px;
      min-height: 100vh;
      position: relative;
    }
    body::before {
      content: '';
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(255, 255, 255, 0.70);
      z-index: -1;
      pointer-events: none;
    }
    .container { max-width: 1400px; margin: 0 auto; }
    h1 {
      text-align: center;
      color: ${c.navy};
      font-size: 2.75rem;
      margin-bottom: 10px;
      font-weight: 800;
      letter-spacing: -1px;
      line-height: 1.1;
      font-family: 'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, sans-serif;
    }
    .subtitle {
      text-align: center;
      color: ${c.blue};
      margin-bottom: 40px;
      font-size: 1rem;
      font-weight: 500;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 20px;
      margin-bottom: 30px;
    }
    .card {
      background: ${c.white};
      border-radius: 14px;
      padding: 20px;
      border: 2px solid ${c.sky};
      box-shadow: 0 4px 20px rgba(11, 11, 69, 0.1);
      transition: all 0.2s ease;
    }
    .card:hover {
      box-shadow: 0 8px 30px rgba(11, 11, 69, 0.15);
      border-color: ${c.blue};
      transform: translateY(-2px);
    }
    .card h3 {
      color: ${c.ink};
      font-size: 11px;
      margin-bottom: 16px;
      text-transform: uppercase;
      letter-spacing: 2px;
      font-weight: 600;
    }
    .metric {
      font-size: 42px;
      font-weight: 800;
      margin-bottom: 10px;
      line-height: 1;
    }
    .metric-label {
      color: ${c.sky};
      font-size: 14px;
    }
    .bar-bg {
      background: #f0f0f0;
      height: 16px;
      border-radius: 8px;
      overflow: hidden;
      margin-top: 16px;
      border: 1px solid #e8e8e8;
    }
    .bar-fill {
      height: 100%;
      border-radius: 8px;
      transition: width 0.5s ease;
    }
    .details {
      display: flex;
      justify-content: space-between;
      margin-top: 12px;
      font-size: 12px;
      color: ${c.ink};
    }
    .alert {
      color: ${c.white};
      font-size: 13px;
      margin-top: 12px;
      font-weight: 600;
      padding: 10px 14px;
      background: ${c.red};
      border-radius: 8px;
      border: 2px solid ${c.red};
    }
    .history-stats {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid #e8e8e8;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .history-stat {
      text-align: center;
      padding: 6px;
      background: #f8f9fa;
      border-radius: 6px;
    }
    .history-stat-label {
      font-size: 9px;
      color: ${c.sky};
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 3px;
    }
    .history-stat-value {
      font-size: 14px;
      font-weight: 700;
      color: ${c.ink};
    }
    .history-stat-value.max { color: ${c.red}; }
    .history-stat-value.min { color: ${c.green}; }
    .timestamp {
      text-align: center;
      color: ${c.sky};
      margin-top: 40px;
      font-size: 14px;
      padding: 20px 16px 16px 16px;
      background: ${c.white};
      border-radius: 16px;
      border: 2px solid ${c.sky};
      box-shadow: 0 4px 20px rgba(11, 11, 69, 0.08);
    }
    .history-section {
      background: #f8f9fa;
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 16px;
    }
    .history-title {
      font-size: 12px;
      font-weight: 600;
      color: ${c.ink};
      margin-bottom: 12px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .history-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
    }
    .history-item {
      text-align: center;
      padding: 12px;
      background: ${c.white};
      border-radius: 8px;
      border: 1px solid ${c.sky};
    }
    .history-item-label {
      font-size: 10px;
      color: ${c.sky};
      margin-bottom: 6px;
    }
    .history-item-values {
      font-size: 13px;
      font-weight: 600;
    }
    .badge {
      display: inline-block;
      padding: 5px 14px;
      background: ${c.navy};
      color: ${c.white};
      border-radius: 20px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      margin-bottom: 8px;
    }
    strong {
      color: ${c.ink};
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>MAIS+ Remote Monitor</h1>
    <p class="subtitle">develop2 Server • Real-time Metrics</p>

    <div class="grid">
      <div class="card">
        <span class="badge">CPU</span>
        <h3>Processor Usage</h3>
        <div class="metric" style="color: ${cpuColor}">${metrics.cpu.usage.toFixed(1)}%</div>
        <div class="bar-bg">
          <div class="bar-fill" style="width: ${Math.min(metrics.cpu.usage, 100)}%; background: ${cpuColor};"></div>
        </div>
        ${metrics.cpu.alert ? '<div class="alert">[ALERT] HIGH CPU USAGE</div>' : '<div class="metric-label">[OK] Load normal</div>'}
        <div class="history-stats">
          <div class="history-stat">
            <div class="history-stat-label">Max</div>
            <div class="history-stat-value max">${maxMin.cpu.max ? maxMin.cpu.max.toFixed(1) + '%' : 'N/A'}</div>
          </div>
          <div class="history-stat">
            <div class="history-stat-label">Min</div>
            <div class="history-stat-value min">${maxMin.cpu.min ? maxMin.cpu.min.toFixed(1) + '%' : 'N/A'}</div>
          </div>
        </div>
      </div>

      <div class="card">
        <span class="badge">Memory</span>
        <h3>RAM Usage</h3>
        <div class="metric" style="color: ${memColor}">${metrics.memory.usage}%</div>
        <div class="details">
          <span>Used: <strong>${metrics.memory.used}</strong></span>
          <span>Total: <strong>${metrics.memory.total}</strong></span>
        </div>
        <div class="bar-bg">
          <div class="bar-fill" style="width: ${metrics.memory.usage}%; background: ${memColor};"></div>
        </div>
        ${metrics.memory.alert ? '<div class="alert">[ALERT] HIGH MEMORY USAGE</div>' : '<div class="metric-label">[OK] ' + metrics.memory.free + ' free</div>'}
        <div class="history-stats">
          <div class="history-stat">
            <div class="history-stat-label">Max</div>
            <div class="history-stat-value max">${maxMin.memory.max ? maxMin.memory.max.toFixed(1) + '%' : 'N/A'}</div>
          </div>
          <div class="history-stat">
            <div class="history-stat-label">Min</div>
            <div class="history-stat-value min">${maxMin.memory.min ? maxMin.memory.min.toFixed(1) + '%' : 'N/A'}</div>
          </div>
        </div>
      </div>

      <div class="card">
        <span class="badge">Storage</span>
        <h3>Disk Usage (/)</h3>
        <div class="metric" style="color: ${diskColor}">${metrics.disk.usage}%</div>
        <div class="details">
          <span>Used: <strong>${metrics.disk.used}</strong></span>
          <span>Total: <strong>${metrics.disk.total}</strong></span>
        </div>
        <div class="bar-bg">
          <div class="bar-fill" style="width: ${metrics.disk.usage}%; background: ${diskColor};"></div>
        </div>
        ${metrics.disk.alert ? '<div class="alert">[ALERT] HIGH DISK USAGE</div>' : '<div class="metric-label">[OK] ' + metrics.disk.avail + ' available</div>'}
        <div class="history-stats">
          <div class="history-stat">
            <div class="history-stat-label">Max</div>
            <div class="history-stat-value max">${maxMin.disk.max ? maxMin.disk.max + '%' : 'N/A'}</div>
          </div>
          <div class="history-stat">
            <div class="history-stat-label">Min</div>
            <div class="history-stat-value min">${maxMin.disk.min ? maxMin.disk.min + '%' : 'N/A'}</div>
          </div>
        </div>
      </div>

      <div class="card">
        <span class="badge">Swap</span>
        <h3>Swap Memory</h3>
        <div class="metric" style="color: ${swapColor}">${metrics.swap.usage}%</div>
        <div class="details">
          <span>Used: <strong>${metrics.swap.used}</strong></span>
          <span>Total: <strong>${metrics.swap.total}</strong></span>
        </div>
        <div class="bar-bg">
          <div class="bar-fill" style="width: ${Math.min(metrics.swap.usage, 100)}%; background: ${swapColor};"></div>
        </div>
        ${metrics.swap.alert ? '<div class="alert">[ALERT] HIGH SWAP USAGE</div>' : '<div class="metric-label">[OK] ' + metrics.swap.free + ' free</div>'}
        <div class="history-stats">
          <div class="history-stat">
            <div class="history-stat-label">Max</div>
            <div class="history-stat-value max">${maxMin.swap.max ? maxMin.swap.max.toFixed(1) + '%' : 'N/A'}</div>
          </div>
          <div class="history-stat">
            <div class="history-stat-label">Min</div>
            <div class="history-stat-value min">${maxMin.swap.min ? maxMin.swap.min.toFixed(1) + '%' : 'N/A'}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="card" style="margin-top: 24px;">
      <span class="badge">System</span>
      <h3>Load Average & Uptime</h3>
      <div class="details" style="font-size: 18px; margin-top: 20px;">
        <span>1 min: <strong style="color: ${c.green}">${metrics.load.load1}</strong></span>
        <span>5 min: <strong style="color: ${c.lime}">${metrics.load.load5}</strong></span>
        <span>15 min: <strong style="color: ${c.sky}">${metrics.load.load15}</strong></span>
      </div>
      <div style="margin-top: 16px; font-size: 16px; color: ${c.ink};">
        <strong>Uptime:</strong> ${metrics.uptime}
      </div>
    </div>

    <div class="timestamp">
      <div class="history-section">
        <div class="history-title">Global History (All Time Max/Min)</div>
        <div class="history-grid">
          <div class="history-item">
            <div class="history-item-label">CPU</div>
            <div class="history-item-values">
              <span style="color: ${c.red}">Max: ${maxMin.cpu.max ? maxMin.cpu.max.toFixed(1) + '%' : '--'}</span><br>
              <span style="color: ${c.green}">Min: ${maxMin.cpu.min ? maxMin.cpu.min.toFixed(1) + '%' : '--'}</span>
            </div>
          </div>
          <div class="history-item">
            <div class="history-item-label">Memory</div>
            <div class="history-item-values">
              <span style="color: ${c.red}">Max: ${maxMin.memory.max ? maxMin.memory.max.toFixed(1) + '%' : '--'}</span><br>
              <span style="color: ${c.green}">Min: ${maxMin.memory.min ? maxMin.memory.min.toFixed(1) + '%' : '--'}</span>
            </div>
          </div>
          <div class="history-item">
            <div class="history-item-label">Disk</div>
            <div class="history-item-values">
              <span style="color: ${c.red}">Max: ${maxMin.disk.max ? maxMin.disk.max + '%' : '--'}</span><br>
              <span style="color: ${c.green}">Min: ${maxMin.disk.min ? maxMin.disk.min + '%' : '--'}</span>
            </div>
          </div>
          <div class="history-item">
            <div class="history-item-label">Swap</div>
            <div class="history-item-values">
              <span style="color: ${c.red}">Max: ${maxMin.swap.max ? maxMin.swap.max.toFixed(1) + '%' : '--'}</span><br>
              <span style="color: ${c.green}">Min: ${maxMin.swap.min ? maxMin.swap.min.toFixed(1) + '%' : '--'}</span>
            </div>
          </div>
        </div>
      </div>
      <div style="font-weight: 600; margin-bottom: 8px; color: ${c.navy};">MAIS+ Framework v10.3.2</div>
      Last updated: ${new Date().toLocaleString()}
      ${history.length > 0 ? '<br><small>Auto-refreshing every 30s...</small>' : ''}
    </div>
  </div>
</body>
</html>
  `;
}

function saveHTML(html) {
  const outputDir = path.join(__dirname, '../../../Framework/monitoring');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  const outputFile = path.join(outputDir, 'remote-monitor.html');
  fs.writeFileSync(outputFile, html);
  return outputFile;
}

module.exports = {
  displayBar,
  printReport,
  loadHistory,
  saveHistory,
  updateHistory,
  generateHTML,
  saveHTML
};
