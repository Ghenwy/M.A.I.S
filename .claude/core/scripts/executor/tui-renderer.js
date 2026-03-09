#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ TUI Renderer v1.0
 * Extracted from tui-dashboard.js to comply with LOC gate (AP-TECH-002).
 * Contains: formatting helpers, color utilities, and all render* functions.
 */

'use strict';

const path = require('path');

// ============================================================================
// FORMATTING HELPERS
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Detect color support based on environment
 */
function detectColorSupport(colorSupport) {
  if (colorSupport === 'never') return false;
  if (colorSupport === 'always') return true;

  // Check CI environments
  if (process.env.CI || process.env.GITHUB_ACTIONS) {
    return true; // Most CI supports ANSI
  }

  // Check TERM variable (Unix-like)
  const term = process.env.TERM || '';
  if (term.includes('color') || term.includes('xterm') || term.includes('screen')) {
    return true;
  }

  // Windows 10+ supports ANSI colors
  if (process.platform === 'win32') {
    return true;
  }

  // Default: try to enable
  return true;
}

/**
 * @owner mais_ops_docs_one
 * Safe color wrapper
 */
function makeColorFn(colorEnabled, COLORS) {
  return function color(text, colorName) {
    if (!colorEnabled) return text;
    const code = COLORS[colorName];
    return code ? `${code}${text}${COLORS.reset}` : text;
  };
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
function makeProgressBar(current, total, width, color) {
  if (!isFinite(total) || total <= 0) {
    return '[' + '.'.repeat(width) + '] 0%';
  }

  let filled = Math.floor((current / total) * width);
  let empty = width - filled;
  const percent = Math.max(0, Math.min(Math.floor((current / total) * 100), 100));

  if (filled > width) filled = width;
  if (empty < 0) empty = 0;

  const bar = color('#'.repeat(filled), 'green') + '.'.repeat(empty);
  return `[${bar}] ${percent.toString().padStart(3)}%`;
}

/**
 * @owner mais_ops_docs_one
 * Get status icon (ASCII-only)
 */
function getStatusIcon(status, color) {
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
  process.stdout.write('\x1b[2J');
  process.stdout.write('\x1b[0f');
  process.stdout.write('\x1b[H');
}

/**
 * @owner mais_ops_docs_one
 * Create horizontal rule
 */
function hr(width, color) {
  return color('='.repeat(width), 'dim');
}

/**
 * @owner mais_ops_docs_one
 * Pad string to width
 */
function pad(str, width, align) {
  align = align || 'left';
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
// RENDER FUNCTIONS
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Render header section
 */
function renderHeader(progress, color) {
  const projectId = progress.project_id || progress.plan_id || 'Unknown';

  const lines = [
    '',
    color('MAIS+ Executor v2.0', 'bold') + ' | ' + color(projectId, 'cyan'),
    hr(60, color)
  ];

  return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Render status section
 */
function renderStatus(progress, progressBarWidth, color) {
  const status = progress.status || 'UNKNOWN';
  const icon = getStatusIcon(status, color);

  const completed = progress.execution_state?.completed_subphases?.length || 0;
  const failed = progress.execution_state?.failed_subphases?.length || 0;
  const blocked = progress.execution_state?.blocked_subphases?.length || 0;
  const total = progress.total_subphases || 0;

  const currentTotal = completed + failed + blocked;
  const actualCurrent = Math.min(currentTotal, total);
  const percent = total > 0 ? Math.floor((actualCurrent / total) * 100) : 0;

  const timing = progress.timing || {};
  const started = timing.started_at ? new Date(timing.started_at) : null;
  const eta = timing.eta_seconds || null;
  const elapsed = started ? Math.floor((Date.now() - started.getTime()) / 1000) : 0;

  const lines = [
    '',
    pad(`Status: ${icon} ${status}`, 40) + pad(`Progress: ${actualCurrent}/${total}`, 20),
    pad(`${makeProgressBar(actualCurrent, total, progressBarWidth, color)}`, 40) + pad(`${percent}%`, 10),
    pad(`Elapsed: ${formatDuration(elapsed)}`, 20) + pad(`ETA: ${formatDuration(eta || 0)}`, 20)
  ];

  return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Render current subphase section
 */
function renderCurrent(progress, color) {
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
function renderRecentLog(progress, maxLogLines, color) {
  const completed = progress.execution_state?.completed_subphases || [];
  const recent = completed.slice(-maxLogLines).reverse();

  let lines = ['', color('Recent Activity:', 'bold')];

  if (recent.length === 0) {
    lines.push('  ' + color('No activity yet', 'dim'));
  } else {
    for (const id of recent) {
      lines.push(`  ${getStatusIcon('COMPLETED', color)} ${id}`);
    }
  }

  return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Render stats section
 */
function renderStats(progress, color) {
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
function renderFooter(color) {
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
    hr(60, color),
    color('Keybindings: ', 'dim') + bindingStr,
    ''
  ];

  return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Render help overlay
 */
function renderHelp(color) {
  const lines = [
    '',
    hr(60, color),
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
    hr(60, color),
    ''
  ];

  return lines.join('\n');
}

module.exports = {
  detectColorSupport,
  makeColorFn,
  formatTime,
  formatDuration,
  makeProgressBar,
  getStatusIcon,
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
};
