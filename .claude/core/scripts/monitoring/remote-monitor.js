#!/usr/bin/env node

/**
 * MAIS+ Remote Server Monitor
 * Monitors develop2 server: CPU, RAM, Disk, Swap, Load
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

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

// Load configuration from settings.local.json
const { readJson, writeJson, fileExists } = require('../shared/file-utils');

// Find project root by going up from __dirname
const projectRoot = path.resolve(__dirname, '../../../../');
const settingsPath = path.join(projectRoot, '.claude/settings.local.json');
const settings = readJson(settingsPath);

// Configuración from settings
const CONFIG = {
  remote: {
    host: settings.secrets.develop2_monitoring.ssh_host.value,
    port: settings.secrets.develop2_monitoring.ssh_port.value,
    user: settings.secrets.develop2_monitoring.ssh_user.value
  },
  sshKey: path.join(os.homedir(), '.ssh', settings.secrets.develop2_monitoring.ssh_key_filename.value),
  thresholds: settings.monitoring.thresholds,
  watchInterval: settings.monitoring.watch_interval,
  sshTimeout: settings.monitoring.ssh_timeout,
  retryDelays: settings.monitoring.retry_delays
};

// Colores
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m'
};

/**
 * Logs colored message to console
 * @param {string} message - Message to log
 * @param {string} color - Color name (reset, green, yellow, red, blue, cyan, magenta)
 */
function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

/**
 * Executes SSH command with custom retry logic
 * @param {string} command - SSH command to execute
 * @param {number} retries - Number of retry attempts (default: 5)
 * @returns {string} Command output
 * @throws {Error} If all retries fail
 */
function exec(command, retries = 5) {
  let lastError;
  // Custom retry sequence: 10s, 5s, 5s, 5s, 15s
  const retryDelays = [10000, 5000, 5000, 5000, 15000];

  for (let i = 0; i < retries; i++) {
    try {
      return execSync(command, { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024, timeout: 10000 });
    } catch (error) {
      lastError = error;
      if (i < retries - 1) {
        const delay = retryDelays[i] || 5000;
        // Silent wait, don't log in watch mode
        if (!process.argv.includes('--watch')) {
          log(`  Retry ${i + 1}/${retries} after ${delay/1000}s...`, 'yellow');
        }
        // Cross-platform delay using Atomics.wait (Node.js)
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, delay);
      }
    }
  }
  throw new Error(`SSH command failed after ${retries} retries: ${lastError.message}`);
}

/**
 * Formats bytes to human-readable string
 * @param {number} bytes - Number of bytes
 * @returns {string} Formatted string (e.g., "1.5 GB")
 */
function formatBytes(bytes) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let size = bytes;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit++;
  }
  return `${size.toFixed(1)} ${units[unit]}`;
}

function getCPU() {
  const cmd = `ssh -p ${CONFIG.remote.port} -i ${CONFIG.sshKey} ${CONFIG.remote.user}@${CONFIG.remote.host} "top -bn1 | grep 'Cpu(s)' | awk '{print \$2}' | cut -d'%' -f1"`;
  const output = exec(cmd).trim();
  const usage = parseFloat(output);
  return {
    usage: isNaN(usage) ? 0 : usage,
    alert: usage > CONFIG.thresholds.cpu
  };
}

function getMemory() {
  const cmd = `ssh -p ${CONFIG.remote.port} -i ${CONFIG.sshKey} ${CONFIG.remote.user}@${CONFIG.remote.host} "free -b | grep Mem"`;
  const output = exec(cmd);
  const parts = output.trim().split(/\s+/);
  const total = parseInt(parts[1]);
  const used = parseInt(parts[2]);
  const usage = (used / total) * 100;

  return {
    total: formatBytes(total),
    used: formatBytes(used),
    free: formatBytes(total - used),
    usage: usage.toFixed(1),
    alert: usage > CONFIG.thresholds.memory
  };
}

function getSwap() {
  const cmd = `ssh -p ${CONFIG.remote.port} -i ${CONFIG.sshKey} ${CONFIG.remote.user}@${CONFIG.remote.host} "free -b | grep Swap"`;
  const output = exec(cmd);
  const parts = output.trim().split(/\s+/);
  const total = parseInt(parts[1]);
  const used = parseInt(parts[2]);
  const usage = total > 0 ? (used / total) * 100 : 0;

  return {
    total: formatBytes(total),
    used: formatBytes(used),
    free: formatBytes(total - used),
    usage: usage.toFixed(1),
    alert: usage > CONFIG.thresholds.memory
  };
}

function getDisk() {
  const cmd = `ssh -p ${CONFIG.remote.port} -i ${CONFIG.sshKey} ${CONFIG.remote.user}@${CONFIG.remote.host} "df -h / | tail -1"`;
  const output = exec(cmd);
  const parts = output.trim().split(/\s+/);
  const total = parts[1];
  const used = parts[2];
  const usage = parseInt(parts[4]);
  const avail = parts[3];

  return {
    total,
    used,
    avail,
    usage,
    alert: usage > CONFIG.thresholds.disk
  };
}

function getUptime() {
  const cmd = `ssh -p ${CONFIG.remote.port} -i ${CONFIG.sshKey} ${CONFIG.remote.user}@${CONFIG.remote.host} "uptime -p"`;
  const output = exec(cmd).trim();
  return output;
}

function getLoadAverage() {
  const cmd = `ssh -p ${CONFIG.remote.port} -i ${CONFIG.sshKey} ${CONFIG.remote.user}@${CONFIG.remote.host} "cat /proc/loadavg"`;
  const output = exec(cmd).trim();
  const [load1, load5, load15] = output.split(/\s+/).slice(0, 3);
  return { load1, load5, load15 };
}

/**
 * Unified SSH metric collector - executes all commands in a single connection
 * @returns {Object} All metrics: cpu, memory, swap, disk, load, uptime
 * @throws {Error} If SSH command fails or parsing fails
 */
function getAllMetrics() {
  const sshCmd = `ssh -p ${CONFIG.remote.port} -i ${CONFIG.sshKey} ${CONFIG.remote.user}@${CONFIG.remote.host} '
top -bn1 | grep "Cpu(s)" | awk "{print \\\\$2}" | cut -d"%" -f1
free -b | grep Mem
free -b | grep Swap
df -h / | tail -1
cat /proc/loadavg | awk "{print \\\\$1 " " \\\\$2 " " \\\\$3}"
uptime -p
'`;

  const output = exec(sshCmd);
  const lines = output.trim().split('\n');

  if (lines.length < 6) {
    throw new Error(`Unexpected SSH output format: expected 6 lines, got ${lines.length}`);
  }

  // Parse CPU (line 0)
  const cpuUsage = parseFloat(lines[0].trim());
  const cpu = {
    usage: isNaN(cpuUsage) ? 0 : cpuUsage,
    alert: cpuUsage > CONFIG.thresholds.cpu
  };

  // Parse Memory (line 1)
  const memParts = lines[1].trim().split(/\s+/);
  const memTotal = parseInt(memParts[1]);
  const memUsed = parseInt(memParts[2]);
  const memUsage = (memUsed / memTotal) * 100;
  const memory = {
    total: formatBytes(memTotal),
    used: formatBytes(memUsed),
    free: formatBytes(memTotal - memUsed),
    usage: memUsage.toFixed(1),
    alert: memUsage > CONFIG.thresholds.memory
  };

  // Parse Swap (line 2)
  const swapParts = lines[2].trim().split(/\s+/);
  const swapTotal = parseInt(swapParts[1]);
  const swapUsed = parseInt(swapParts[2]);
  const swapUsage = swapTotal > 0 ? (swapUsed / swapTotal) * 100 : 0;
  const swap = {
    total: formatBytes(swapTotal),
    used: formatBytes(swapUsed),
    free: formatBytes(swapTotal - swapUsed),
    usage: swapUsage.toFixed(1),
    alert: swapUsage > CONFIG.thresholds.swap
  };

  // Parse Disk (line 3)
  const diskParts = lines[3].trim().split(/\s+/);
  const disk = {
    total: diskParts[1],
    used: diskParts[2],
    avail: diskParts[3],
    usage: parseInt(diskParts[4]),
    alert: parseInt(diskParts[4]) > CONFIG.thresholds.disk
  };

  // Parse Load Average (line 4)
  const loadParts = lines[4].trim().split(/\s+/);
  const load = {
    load1: loadParts[0],
    load5: loadParts[1],
    load15: loadParts[2]
  };

  // Parse Uptime (line 5)
  const uptime = lines[5].trim();

  return { cpu, memory, swap, disk, load, uptime };
}

/**
 * Validates metrics object structure and values
 * @param {Object} metrics - Metrics object to validate
 * @throws {Error} If validation fails
 */
function validateMetrics(metrics) {
  const requiredFields = ['cpu', 'memory', 'swap', 'disk', 'load', 'uptime'];
  for (const field of requiredFields) {
    if (!metrics[field]) {
      throw new Error(`Missing required metric: ${field}`);
    }
  }

  // Validate CPU
  if (typeof metrics.cpu.usage !== 'number' || metrics.cpu.usage < 0 || metrics.cpu.usage > 100) {
    throw new Error(`Invalid CPU usage: ${metrics.cpu.usage}`);
  }

  // Validate Memory
  const memUsage = parseFloat(metrics.memory.usage);
  if (isNaN(memUsage) || memUsage < 0 || memUsage > 100) {
    throw new Error(`Invalid Memory usage: ${metrics.memory.usage}`);
  }

  // Validate Disk
  if (typeof metrics.disk.usage !== 'number' || metrics.disk.usage < 0 || metrics.disk.usage > 100) {
    throw new Error(`Invalid Disk usage: ${metrics.disk.usage}`);
  }

  // Validate Swap
  const swapUsage = parseFloat(metrics.swap.usage);
  if (isNaN(swapUsage) || swapUsage < 0 || swapUsage > 100) {
    throw new Error(`Invalid Swap usage: ${metrics.swap.usage}`);
  }

  // Validate Load
  if (!metrics.load.load1 || !metrics.load.load5 || !metrics.load.load15) {
    throw new Error('Invalid Load Average values');
  }

  // Validate Uptime
  if (typeof metrics.uptime !== 'string' || metrics.uptime.length === 0) {
    throw new Error('Invalid Uptime value');
  }
}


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

// History storage for max/min values
const dataBaseDir = path.join(__dirname, '../../Framework/temp/monitoring');
const historyFile = path.join(dataBaseDir, 'remote-monitor-history.json');

/**
 * Loads history from JSON file
 * @returns {Object} History object with max/min values for each metric
 */
function loadHistory() {
  try {
    if (fileExists(historyFile)) {
      return readJson(historyFile);
    }
  } catch (e) {
    log(`Warning: Could not load history: ${e.message}`, 'yellow');
  }
  return {
    cpu: { max: 0, min: 100 },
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
      <div style="font-weight: 600; margin-bottom: 8px; color: ${c.navy};">MAIS+ Framework v10.1.0</div>
      Last updated: ${new Date().toLocaleString()}
      ${history.length > 0 ? '<br><small>Auto-refreshing every 30s...</small>' : ''}
    </div>
  </div>
</body>
</html>
  `;
}

function saveHTML(html) {
  const outputDir = path.join(__dirname, '../../Framework/monitoring');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  const outputFile = path.join(outputDir, 'remote-monitor.html');
  fs.writeFileSync(outputFile, html);
  return outputFile;
}

async function startWatchMode(interval = 30) {
  log(`\n[*] Watch mode: Updating every ${interval}s (Ctrl+C to exit)`, 'cyan');
  log(`   Opening HTML report in browser...`, 'cyan');

  let history = [];
  let maxMinHistory = loadHistory();

  // Generate initial HTML
  const metrics = getAllMetrics();
  metrics.timestamp = Date.now();
  history.push(metrics);
  maxMinHistory = updateHistory(metrics);

  const html = generateHTML(metrics, history, maxMinHistory);
  const htmlPath = saveHTML(html);

  // Open in browser
  try {
    exec(`start ${htmlPath}`);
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
      exec(`start ${htmlPath}`);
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

module.exports = { getAllMetrics };
