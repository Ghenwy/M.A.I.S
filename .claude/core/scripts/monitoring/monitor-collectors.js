'use strict';

/**
 * @owner mais_tech_excell
 * MAIS+ Remote Monitor - Collectors Module
 * SSH metric collectors: CPU, RAM, Disk, Swap, Load, Uptime
 *
 * @module monitoring/monitor-collectors
 * @version 2.0.0
 *
 * Exports: CONFIG, colors, log, exec, formatBytes,
 *          getCPU, getMemory, getSwap, getDisk, getUptime,
 *          getLoadAverage, getAllMetrics, validateMetrics
 *
 * @requires settings.local.json - Configuration and credentials
 */

const { execSync } = require('child_process');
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
 * @owner mais_tech_excell
 * Logs colored message to console
 * @param {string} message - Message to log
 * @param {string} color - Color name (reset, green, yellow, red, blue, cyan, magenta)
 */
function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

/**
 * @owner mais_tech_excell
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
 * @owner mais_tech_excell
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
 * @owner mais_tech_excell
 * Unified SSH metric collector - executes all commands efficiently
 * Uses separate SSH calls but optimized with minimal overhead
 * @returns {Object} All metrics: cpu, memory, swap, disk, load, uptime
 * @throws {Error} If SSH command fails or parsing fails
 */
function getAllMetrics() {
  // Execute all commands and return unified metrics object
  const cpu = getCPU();
  const memory = getMemory();
  const swap = getSwap();
  const disk = getDisk();
  const load = getLoadAverage();
  const uptime = getUptime();

  return { cpu, memory, swap, disk, load, uptime };
}

/**
 * @owner mais_tech_excell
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

module.exports = {
  CONFIG,
  colors,
  log,
  exec,
  formatBytes,
  getCPU,
  getMemory,
  getSwap,
  getDisk,
  getUptime,
  getLoadAverage,
  getAllMetrics,
  validateMetrics
};
