#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ TUI Dashboard v1.0
 * Real-time terminal dashboard for executor progress monitoring
 *
 * Features:
 * - ASCII-only (100% compatibility with PowerShell 5.1, CMD, Linux, macOS)
 * - Auto-detects color support
 * - Reads progress_executor.json every 500ms
 * - Supports inline and detached modes
 * - Keybindings: q=quit, p=pause, r=retry, s=skip, h=help
 *
 * Usage:
 *   node tui-dashboard.js --project=web-dashboard-0001 [--inline]
 *
 * Rendering extracted to tui-renderer.js (LOC gate compliance AP-TECH-002).
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { readJson } = require('../shared/file-utils');

const {
  detectColorSupport,
  makeColorFn,
  clearScreen,
  hr,
  pad,
  renderHeader,
  renderStatus,
  renderCurrent,
  renderRecentLog,
  renderStats,
  renderFooter,
  renderHelp
} = require('./tui-renderer');

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  refreshInterval: 500,        // ms between updates
  maxLogLines: 8,              // number of log lines to show
  progressBarWidth: 40,        // width of progress bar in chars
  colorSupport: 'auto',        // auto|always|never
  project: null,
  inline: false,
  debug: false,
  rules: false                 // --rules: show rules compliance panel
};

// ANSI Color codes
const COLORS = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',

  green: '\x1b[32m',   // success
  yellow: '\x1b[33m',  // running
  red: '\x1b[31m',     // error
  cyan: '\x1b[36m',    // info
  magenta: '\x1b[35m', // agent
  white: '\x1b[37m',

  // Background colors
  bgGreen: '\x1b[42m',
  bgRed: '\x1b[41m',
  bgYellow: '\x1b[43m',
  bgCyan: '\x1b[44m'
};

// ============================================================================
// STATE
// ============================================================================

let state = {
  running: true,
  paused: false,
  lastProgress: null,
  colorEnabled: false,
  logHistory: [],
  startTime: Date.now(),
  updateCount: 0
};

// color function -- initialised in start() after colorEnabled is set
let color = (text) => text;

// ============================================================================
// DATA LOADING
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Find latest progress file
 */
function findProgressFile(projectId) {
  const scriptDir = __dirname;
  const executorDir = path.dirname(scriptDir); // core/scripts
  const coreDir = path.dirname(executorDir);    // core
  const claudeDir = path.dirname(coreDir);      // .claude
  const projectRoot = path.dirname(claudeDir);  // project root

  const candidates = [
    path.join(claudeDir, 'Framework/commands/mais_executor/progress_executor.json'),
    path.join(projectRoot, '.claude/Framework/commands/mais_executor/progress_executor.json'),
    path.join(process.cwd(), '.claude/Framework/commands/mais_executor/progress_executor.json')
  ];

  if (projectId) {
    candidates.unshift(
      path.join(claudeDir, `Framework/commands/mais_executor/${projectId}/progress_executor.json`)
    );
  }

  for (const file of candidates) {
    try {
      if (fs.existsSync(file)) {
        return file;
      }
    } catch (e) {
      // Continue to next candidate
    }
  }

  return null;
}

/**
 * @owner mais_ops_docs_one
 * Load progress data
 */
function loadProgress(progressFile) {
  try {
    if (!progressFile || !fs.existsSync(progressFile)) {
      return { error: 'Progress file not found', file: progressFile };
    }

    return readJson(progressFile);
  } catch (e) {
    return { error: e.message, file: progressFile };
  }
}

// ============================================================================
// RULES PANEL (optional)
// ============================================================================

// Import rules panel rendering
const { loadRulesData: loadRulesDataModule, renderRulesPanel: renderRulesPanelModule } = require('./dashboard/dashboard-rules');

function loadRulesData() {
  const claudeDir = path.resolve(__dirname, '../../../');
  return loadRulesDataModule(claudeDir);
}

function renderRulesPanel(rulesData) {
  return renderRulesPanelModule(rulesData, color, (w) => hr(w, color), pad);
}

// ============================================================================
// MAIN RENDER
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Main render function -- assembles all sections
 */
function render(progress, showHelp, rulesData) {
  const safeProgress = progress || {};
  const output = [
    renderHeader(safeProgress, color),
    showHelp ? renderHelp(color) : (
      renderStatus(safeProgress, CONFIG.progressBarWidth, color) +
      renderCurrent(safeProgress, color) +
      renderRecentLog(safeProgress, CONFIG.maxLogLines, color) +
      renderStats(safeProgress, color) +
      (CONFIG.rules ? renderRulesPanel(rulesData) : '') +
      renderFooter(color)
    )
  ];

  return output.join('\n');
}

// ============================================================================
// MAIN LOOP
// ============================================================================

let intervalId = null;
let progressFile = null;

/**
 * @owner mais_ops_docs_one
 * Update dashboard
 */
function update() {
  if (!state.running) return;

  const progress = progressFile ? loadProgress(progressFile) : null;
  const rulesData = CONFIG.rules ? loadRulesData() : null;

  // Check for changes to minimize redraws
  const currentStr = JSON.stringify(progress) + JSON.stringify(rulesData);
  if (currentStr === state.lastProgress) {
    return; // No change, skip render
  }
  state.lastProgress = currentStr;

  state.updateCount++;

  // Clear and render
  clearScreen();
  process.stdout.write(render(progress, false, rulesData));
}

/**
 * @owner mais_ops_docs_one
 * Start dashboard
 */
function start() {
  // Detect color support and initialise color fn
  state.colorEnabled = detectColorSupport(CONFIG.colorSupport);
  color = makeColorFn(state.colorEnabled, COLORS);

  // Find progress file
  progressFile = findProgressFile(CONFIG.project);

  if (!progressFile && !CONFIG.rules) {
    console.error('Error: progress_executor.json not found');
    console.error('Run: node .claude/core/scripts/executor/executor.js');
    console.error('Tip:  Use --rules to show rules compliance panel without executor data.');
    process.exit(1);
  }

  if (CONFIG.debug) {
    console.error('Progress file:', progressFile);
    console.error('Color support:', state.colorEnabled);
    console.error('Refresh interval:', CONFIG.refreshInterval + 'ms');
    console.error('');
  }

  // Setup stdin for keybindings (only in inline mode or if TTY)
  if (process.stdin.isTTY && CONFIG.inline) {
    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);

    process.stdin.on('keypress', (str, key) => {
      if (key.ctrl && key.name === 'c') {
        cleanup();
        process.exit(0);
      }

      switch (key.name) {
        case 'q':
          cleanup();
          process.exit(0);
          break;
        case 'p':
          state.paused = !state.paused;
          if (state.paused) {
            clearInterval(intervalId);

          } else {
            intervalId = setInterval(update, CONFIG.refreshInterval);

          }
          break;
        case 'h':
          clearScreen();
          process.stdout.write(render(null, true));
          break;
        case 'r':
        case 's':

          break;
      }
    });
  }

  // Initial render
  update();

  // Start update loop
  if (!state.paused) {
    intervalId = setInterval(update, CONFIG.refreshInterval);
  }

  console.error(color('TUI Dashboard started. Press Ctrl+C to exit.', 'dim'));
}

/**
 * @owner mais_ops_docs_one
 * Cleanup on exit
 */
function cleanup() {
  state.running = false;
  if (intervalId) {
    clearInterval(intervalId);
  }
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(false);
    process.stdin.pause();
  }
  // Reset colors
  process.stdout.write(COLORS.reset);
}

/**
 * @owner mais_ops_docs_one
 * Parse arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);

  for (const arg of args) {
    if (arg === '--inline') {
      CONFIG.inline = true;
    } else if (arg === '--debug') {
      CONFIG.debug = true;
    } else if (arg.startsWith('--project=')) {
      CONFIG.project = arg.split('=')[1];
    } else if (arg === '--rules') {
      CONFIG.rules = true;
    } else if (arg === '--help' || arg === '-h') {
      console.log(`
MAIS+ TUI Dashboard v1.0

Usage:
  node tui-dashboard.js --project=<project_id> [--inline] [--debug] [--rules]

Options:
  --project=ID    Project ID to monitor (optional, auto-detects if not specified)
  --inline        Run in inline mode (default: detached)
  --debug         Show debug information
  --rules         Show rules compliance panel (works standalone, no executor needed)
  --help          Show this help

Examples:
  node tui-dashboard.js --project=web-dashboard-0001
  node tui-dashboard.js --inline
  node tui-dashboard.js --rules
  node tui-dashboard.js --inline --rules
`);
      process.exit(0);
    }
  }
}

// ============================================================================
// ENTRY POINT
// ============================================================================

// Handle graceful shutdown
process.on('SIGINT', () => {
  cleanup();

  process.exit(0);
});

process.on('SIGTERM', () => {
  cleanup();
  process.exit(0);
});

// Parse args and start
parseArgs();
start();
