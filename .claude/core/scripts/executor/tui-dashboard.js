#!/usr/bin/env node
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
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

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

// ============================================================================
// UTILITIES
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Detect color support based on environment
 */
function detectColorSupport() {
  if (CONFIG.colorSupport === 'never') return false;
  if (CONFIG.colorSupport === 'always') return true;

  // Check CI environments
  if (process.env.CI || process.env.GITHUB_ACTIONS) {
    return true; // Most CI supports ANSI
  }

  // Check TERM variable (Unix-like)
  const term = process.env.TERM || '';
  if (term.includes('color') || term.includes('xterm') || term.includes('screen')) {
    return true;
  }

  // Check Windows
  if (process.platform === 'win32') {
    // Windows 10+ supports ANSI colors
    const version = process.version.replace('v', '').split('.').map(Number);
    // Node.js 4+ on Windows 10+ supports ANSI
    return true;
  }

  // Default: try to enable
  return true;
}

/**
 * @owner mais_ops_docs_one
 * Safe color wrapper
 */
function color(text, colorName) {
  if (!state.colorEnabled) return text;
  const code = COLORS[colorName];
  return code ? `${code}${text}${COLORS.reset}` : text;
}

/**
 * @owner mais_ops_docs_one
 * Format seconds to HH:MM:SS
 */
function formatTime(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '--:--:--';

  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  const pad = (n) => n.toString().padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/**
 * @owner mais_ops_docs_one
 * Format duration in human readable
 */
function formatDuration(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '--m --s';

  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

/**
 * @owner mais_ops_docs_one
 * Create ASCII progress bar
 */
function makeProgressBar(current, total, width = CONFIG.progressBarWidth) {
  if (!isFinite(total) || total <= 0) {
    return '[' + '.'.repeat(width) + '] 0%';
  }

  // Calculate filled/empty, ensuring they're within bounds
  let filled = Math.floor((current / total) * width);
  let empty = width - filled;
  // Clamp percent between 0 and 100
  const percent = Math.max(0, Math.min(Math.floor((current / total) * 100), 100));

  // Handle edge case when current >= total
  if (filled > width) filled = width;
  if (empty < 0) empty = 0;

  const bar = color('#'.repeat(filled), 'green') + '.'.repeat(empty);
  return `[${bar}] ${percent.toString().padStart(3)}%`;
}

/**
 * @owner mais_ops_docs_one
 * Get status icon (ASCII-only)
 */
function getStatusIcon(status) {
  const icons = {
    RUNNING: color('[RUN]', 'yellow'),
    COMPLETED: color('[OK]', 'green'),
    FAILED: color('[ERR]', 'red'),
    BLOCKED: color('[WAIT]', 'cyan'),
    PAUSED: color('[PAUSE]', 'yellow'),
    SKIPPED: color('[SKIP]', 'dim'),
    ABORTED: color('[ABORT]', 'red'),
    INITIALIZING: color('[INIT]', 'cyan'),
    NOT_STARTED: color('[PEND]', 'dim')
  };
  return icons[status] || '[?]';
}

/**
 * @owner mais_ops_docs_one
 * Clear screen (cross-platform)
 */
function clearScreen() {
  // ANSI escape codes work on most modern terminals
  process.stdout.write('\x1b[2J'); // Clear screen
  process.stdout.write('\x1b[0f'); // Move cursor to top-left
  process.stdout.write('\x1b[H');  // Alternative: home cursor
}

/**
 * @owner mais_ops_docs_one
 * Create horizontal rule
 */
function hr(width = 60) {
  return color('='.repeat(width), 'dim');
}

/**
 * @owner mais_ops_docs_one
 * Pad string to width
 */
function pad(str, width, align = 'left') {
  const s = str.toString();
  if (s.length >= width) return s.substring(0, width);

  const padding = ' '.repeat(width - s.length);
  if (align === 'right') return padding + s;
  if (align === 'center') {
    const half = Math.floor((width - s.length) / 2);
    return ' '.repeat(half) + s + ' '.repeat(width - s.length - half);
  }
  return s + padding;
}

// ============================================================================
// DATA LOADING
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Find latest progress file
 */
function findProgressFile(projectId) {
  // Get project root by going up from __dirname (scripts/executor -> core -> .claude -> project root)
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

    const data = fs.readFileSync(progressFile, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    return { error: e.message, file: progressFile };
  }
}

// ============================================================================
// RENDERING
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Render header section
 */
function renderHeader(progress) {
  const projectId = progress.project_id || progress.plan_id || 'Unknown';
  const executorId = progress.executor_id || '';

  const lines = [
    '',
    color('MAIS+ Executor v2.0', 'bold') + ' | ' + color(projectId, 'cyan'),
    hr(60)
  ];

  return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Render status section
 */
function renderStatus(progress) {
  const status = progress.status || 'UNKNOWN';
  const icon = getStatusIcon(status);

  const completed = progress.execution_state?.completed_subphases?.length || 0;
  const failed = progress.execution_state?.failed_subphases?.length || 0;
  const blocked = progress.execution_state?.blocked_subphases?.length || 0;
  const total = progress.total_subphases || 0;

  // Calculate progress - clamp currentTotal to never exceed total
  const currentTotal = completed + failed + blocked;
  const actualCurrent = Math.min(currentTotal, total); // Never exceed total
  const percent = total > 0 ? Math.floor((actualCurrent / total) * 100) : 0;

  // ETA calculation
  const timing = progress.timing || {};
  const started = timing.started_at ? new Date(timing.started_at) : null;
  const eta = timing.eta_seconds || null;

  const elapsed = started ? Math.floor((Date.now() - started.getTime()) / 1000) : 0;

  const lines = [
    '',
    pad(`Status: ${icon} ${status}`, 40) + pad(`Progress: ${actualCurrent}/${total}`, 20),
    pad(`${makeProgressBar(actualCurrent, total)}`, 40) + pad(`${percent}%`, 10),
    pad(`Elapsed: ${formatDuration(elapsed)}`, 20) + pad(`ETA: ${formatDuration(eta || 0)}`, 20)
  ];

  return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Render current subphase section
 */
function renderCurrent(progress) {
  const current = progress.execution_state?.current_subphase;
  const phase = progress.execution_state?.current_phase;

  let lines = ['', color('Current:', 'bold')];

  if (current) {
    const subphaseInfo = progress.plan?.phases?.[phase]?.subphases?.find(sp => sp.id === current);
    const name = subphaseInfo?.name || current;
    const agent = subphaseInfo?.assigned_agent || subphaseInfo?.agent || 'Unknown';

    lines.push(`  Subphase: ${color(current, 'cyan')}`);
    lines.push(`  Name: ${name}`);
    lines.push(`  Agent: ${color(agent, 'magenta')}`);
  } else {
    lines.push('  ' + color('No active subphase', 'dim'));
  }

  return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Render recent log
 */
function renderRecentLog(progress) {
  const completed = progress.execution_state?.completed_subphases || [];
  const recent = completed.slice(-CONFIG.maxLogLines).reverse();

  let lines = ['', color('Recent Activity:', 'bold')];

  if (recent.length === 0) {
    lines.push('  ' + color('No activity yet', 'dim'));
  } else {
    for (const id of recent) {
      lines.push(`  ${getStatusIcon('COMPLETED')} ${id}`);
    }
  }

  return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Render stats section
 */
function renderStats(progress) {
  const healing = progress.self_healing || {};
  const retries = healing.auto_retries || 0;
  const patches = healing.auto_patches || 0;

  const lines = [
    '',
    color('Self-Healing:', 'bold') +
      ` Retries: ${color(retries.toString(), 'cyan')} | ` +
      `Patches: ${color(patches.toString(), 'cyan')}`
  ];

  return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Render footer with keybindings
 */
function renderFooter() {
  const bindings = [
    ['q', 'Quit'],
    ['p', 'Pause'],
    ['r', 'Retry'],
    ['s', 'Skip'],
    ['h', 'Help']
  ];

  const bindingStr = bindings
    .map(([k, v]) => color(k, 'bold') + ':' + v)
    .join(' | ');

  const lines = [
    '',
    hr(60),
    color('Keybindings: ', 'dim') + bindingStr,
    ''
  ];

  return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Render help overlay
 */
function renderHelp() {
  const lines = [
    '',
    hr(60),
    color('MAIS+ TUI Dashboard - Help', 'bold'),
    '',
    color('Keybindings:', 'bold'),
    '  ' + color('q', 'bold') + ' - Quit (with confirmation)',
    '  ' + color('p', 'bold') + ' - Pause/resume execution',
    '  ' + color('r', 'bold') + ' - Retry current subphase',
    '  ' + color('s', 'bold') + ' - Skip current subphase (with confirmation)',
    '  ' + color('h', 'bold') + ' - Show this help',
    '  ' + color('Ctrl+C', 'bold') + ' - Force quit',
    '',
    color('Status Icons:', 'bold'),
    '  ' + color('[RUN]', 'yellow') + '  - Currently executing',
    '  ' + color('[OK]', 'green') + '   - Completed successfully',
    '  ' + color('[ERR]', 'red') + '   - Failed with error',
    '  ' + color('[WAIT]', 'cyan') + '  - Waiting/blocked',
    '  ' + color('[SKIP]', 'dim') + '  - Skipped',
    '  ' + color('[PAUSE]', 'yellow') + ' - Paused',
    '',
    color('Press any key to return...', 'dim'),
    hr(60),
    ''
  ];

  return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Load rules compliance data from health report + maisMemory
 */
function loadRulesData() {
  const claudeDir = path.resolve(__dirname, '../../../');
  const reportPath = path.join(
    claudeDir,
    'Framework/reports/hardening/latest/framework_health_report.json'
  );
  const memoryPath = path.join(claudeDir, 'Memory/maisMemory.json');

  const result = { reportFound: false, report: null, violations: [], reportPath };

  try {
    if (fs.existsSync(reportPath)) {
      result.report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
      result.reportFound = true;
    }
  } catch (e) { /* ignore */ }

  try {
    if (fs.existsSync(memoryPath)) {
      const memory = JSON.parse(fs.readFileSync(memoryPath, 'utf8'));
      const negatives = (memory.behaviors && memory.behaviors.negative) || [];
      result.violations = negatives
        .filter(e => e.id && e.id.startsWith('N-RULE-'))
        .slice(-5)
        .reverse();
    }
  } catch (e) { /* ignore */ }

  return result;
}

/**
 * @owner mais_ops_docs_one
 * Render rules compliance panel (5 metrics)
 */
function renderRulesPanel(rulesData) {
  const lines = [
    '',
    hr(60),
    color('Rules Compliance Panel', 'bold'),
    hr(60)
  ];

  if (!rulesData || !rulesData.reportFound) {
    lines.push('');
    lines.push('  ' + color('[NO DATA]', 'yellow') + ' Health report not found.');
    lines.push('  Run: node .claude/core/scripts/hardening/framework-health.js --check all');
    lines.push('');
    return lines.join('\n');
  }

  const report = rulesData.report;
  const findings = report.findings || [];

  // Metric 1: Enforcement Rate
  const totalRuleFiles = 16;
  const checksRan = (report.checks_ran || []).includes('rules');
  const automatedFindings = findings.filter(f =>
    (f.source || '').includes('rules-frontmatter') && f.severity === 'INFO'
  ).length;
  const enforcementColor = checksRan
    ? (automatedFindings >= 12 ? 'green' : automatedFindings >= 8 ? 'yellow' : 'red')
    : 'dim';
  const enforcementText = checksRan
    ? `${automatedFindings}/${totalRuleFiles} automated (${Math.round((automatedFindings / totalRuleFiles) * 100)}%)`
    : 'Run --check rules for data';

  // Metric 2: Drift Warnings
  const driftFindings = findings.filter(f => (f.source || '').includes('rules-drift'));
  const driftCount = driftFindings.length;
  const driftColor = driftCount === 0 ? 'green' : driftCount <= 3 ? 'yellow' : 'red';

  // Metric 3: Recent Violations (from maisMemory N-RULE-*)
  const violations = rulesData.violations || [];

  // Metric 4: File Health (LOC violations)
  const locFindings = findings.filter(f =>
    (f.code || '').includes('LOC') || (f.source || '').includes('file-limits')
  );
  const fileHealthOk = locFindings.length === 0;

  // Metric 5: Last Health Run
  const runTimestamp = report.timestamp || report.generated_at || null;
  const runStatus = report.status || report.gate || 'UNKNOWN';
  const runDisplay = runTimestamp
    ? new Date(runTimestamp).toISOString().replace('T', ' ').substring(0, 16) + ' | ' + runStatus
    : 'Never';
  const runColor = runStatus === 'PASS' ? 'green' : runStatus === 'WARN' ? 'yellow' : 'red';

  lines.push('');
  lines.push(`  Enforcement Rate:  ${color(enforcementText, enforcementColor)}`);
  lines.push(`  Drift Warnings:    ${color(driftCount + ' rule(s) with copy drift', driftColor)}`);

  if (violations.length > 0) {
    lines.push(`  Recent Violations:`);
    for (const v of violations) {
      lines.push(`    ${color('[' + v.id + ']', 'red')} ${v.code || v.pattern || ''}`);
    }
  } else {
    lines.push(`  Recent Violations: ${color('None', 'green')}`);
  }

  lines.push(`  File Health:       ${color('All files within LOC limits: ' + (fileHealthOk ? 'YES' : 'NO'), fileHealthOk ? 'green' : 'red')}`);
  lines.push(`  Last Health Run:   ${color(runDisplay, runColor)}`);
  lines.push('');

  return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Main render function
 */
function render(progress, showHelp = false, rulesData = null) {
  const safeProgress = progress || {};
  const output = [
    renderHeader(safeProgress),
    showHelp ? renderHelp() : (
      renderStatus(safeProgress) +
      renderCurrent(safeProgress) +
      renderRecentLog(safeProgress) +
      renderStats(safeProgress) +
      (CONFIG.rules ? renderRulesPanel(rulesData) : '') +
      renderFooter()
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
  // Detect color support
  state.colorEnabled = detectColorSupport();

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
          console.log('\n' + color('Dashboard closed.', 'cyan'));
          process.exit(0);
          break;
        case 'p':
          state.paused = !state.paused;
          if (state.paused) {
            clearInterval(intervalId);
            console.log('\n' + color('Paused. Press p to resume.', 'yellow'));
          } else {
            intervalId = setInterval(update, CONFIG.refreshInterval);
            console.log('\n' + color('Resumed.', 'green'));
          }
          break;
        case 'h':
          clearScreen();
          process.stdout.write(render(null, true));
          break;
        case 'r':
        case 's':
          console.log('\n' + color(`${key.name.toUpperCase()} not implemented in detached mode.`, 'yellow'));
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
  console.log('\n' + color('Dashboard closed.', 'cyan'));
  process.exit(0);
});

process.on('SIGTERM', () => {
  cleanup();
  process.exit(0);
});

// Parse args and start
parseArgs();
start();
