#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * Git Activity Report Generator - MAIS+ Framework v3.1
 *
 * CHANGELOG.md is written by hand, per version. This script only renders a
 * commit-by-commit report from git and never writes to CHANGELOG.md.
 *
 * Usage:
 *   node generate.js                  # Write the report to the default path (gitignored)
 *   node generate.js --compact        # Compact format
 *   node generate.js --scope=feat     # Filter by type
 *   node generate.js --limit=50       # Limit commits
 *   node generate.js --output=<file>  # Write the report to <file>
 *   node generate.js --help           # Print usage, write nothing
 */

const fs = require('fs');
const path = require('path');
const {
  getGitCommits,
  categorizeCommit,
  isBreakingChange,
  calculateStats,
  getFrameworkRoot,
  formatDate,
  formatDateShort,
  CATEGORIES,
  MAX_LINES,
  MAX_DETAIL_DAYS,
  MAX_MEDIUM_DAYS
} = require('./common');

const DEFAULT_REPORT_PATH = path.join('.claude', 'Framework', 'reports', 'changelog', 'activity-report.md');

// Parse CLI args
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    compact: false,
    help: false,
    output: null,
    scope: null,
    author: null,
    component: null,
    since: null,
    until: null,
    limit: null
  };

  args.forEach(arg => {
    if (arg === '--compact' || arg === '-c') {
      options.compact = true;
    } else if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg.startsWith('--output=')) {
      options.output = arg.split('=')[1];
    } else if (arg.startsWith('--scope=')) {
      options.scope = arg.split('=')[1];
    } else if (arg.startsWith('--author=')) {
      options.author = arg.split('=')[1];
    } else if (arg.startsWith('--component=')) {
      options.component = arg.split('=')[1];
    } else if (arg.startsWith('--since=')) {
      options.since = arg.split('=')[1];
    } else if (arg.startsWith('--until=')) {
      options.until = arg.split('=')[1];
    } else if (arg.startsWith('--limit=') || arg.startsWith('-n=')) {
      options.limit = parseInt(arg.split('=')[1], 10);
    }
  });

  return options;
}

// Filter commits
function filterCommits(commits, options) {
  let filtered = [...commits];

  if (options.scope) {
    filtered = filtered.filter(c => {
      const cat = categorizeCommit(c.subject);
      return cat.type === options.scope;
    });
  }

  if (options.author) {
    filtered = filtered.filter(c =>
      c.author.toLowerCase().includes(options.author.toLowerCase())
    );
  }

  if (options.component) {
    filtered = filtered.filter(c =>
      c.subject.toLowerCase().includes(`(${options.component.toLowerCase()})`)
    );
  }

  if (options.since) {
    filtered = filtered.filter(c => c.date >= options.since);
  }

  if (options.until) {
    filtered = filtered.filter(c => c.date <= options.until);
  }

  if (options.limit) {
    filtered = filtered.slice(-options.limit);
  }

  return filtered;
}

// Group commits by time zone
function groupByZone(commits) {
  const now = new Date();
  const zones = {
    detail: [],      // Last 7 days
    medium: {},      // Last 30 days by day
    history: {}      // Older, by month
  };

  commits.forEach(commit => {
    const commitDate = new Date(commit.date);
    const daysAgo = Math.floor((now - commitDate) / (1000 * 60 * 60 * 24));

    // Add category info
    const cat = categorizeCommit(commit.subject);
    commit.emoji = cat.emoji;
    commit.category = cat.name;
    commit.type = cat.type;

    if (daysAgo <= MAX_DETAIL_DAYS) {
      zones.detail.push(commit);
    } else if (daysAgo <= MAX_MEDIUM_DAYS) {
      const dayKey = commit.date.substring(0, 10);
      if (!zones.medium[dayKey]) {
        zones.medium[dayKey] = [];
      }
      zones.medium[dayKey].push(commit);
    } else {
      const monthKey = commit.date.substring(0, 7);
      if (!zones.history[monthKey]) {
        zones.history[monthKey] = { count: 0, items: [] };
      }
      zones.history[monthKey].count++;
      if (zones.history[monthKey].items.length < 5) {
        zones.history[monthKey].items.push(commit.subject.substring(0, 50));
      }
    }
  });

  return zones;
}

// Render ASCII box header
function renderHeader(now, totalCommits, stats) {
  const lines = [];
  const title = 'CHANGELOG - MAIS+ FRAMEWORK';
  const width = 120;

  lines.push('+' + '-'.repeat(width - 2));
  lines.push('|' + ' '.repeat(width - 2));
  lines.push('|' + ' '.repeat(Math.floor((width - title.length) / 2)) + title + ' '.repeat(Math.ceil((width - title.length) / 2)));
  lines.push('|' + ' '.repeat(width - 2));

  const genStr = `Generated: ${now.toISOString().substring(0, 16).replace('T', ' ')} UTC`;
  const totalStr = `Total Commits: ${totalCommits}`;
  const padLen = width - 4 - genStr.length - totalStr.length;
  lines.push('|  ' + genStr + ' '.repeat(padLen > 0 ? padLen : 0) + totalStr + '  ');

  lines.push('|' + ' '.repeat(width - 2));
  lines.push('+' + '-'.repeat(width - 2));

  // TL;DR Stats
  if (stats) {
    const statsLine = `[R] ${stats.total} commits | ${stats.byCategory.NEW || 0} features | ${stats.byCategory.FIX || 0} fixes${stats.breaking ? ` | ${stats.breaking} breaking` : ''} | Last: ${stats.lastDate ? formatDate(stats.lastDate) : 'N/A'}`;
    lines.push('');
    lines.push(statsLine);
  }

  lines.push('');
  return lines;
}

// Render velocity box
function renderVelocityBox(commits) {
  const lines = [];
  const now = new Date();
  const width = 120;

  // Count commits by period
  const counts = { d7: 0, d30: 0, d90: 0 };
  commits.forEach(c => {
    const days = Math.floor((now - new Date(c.date)) / (1000 * 60 * 60 * 24));
    if (days <= 7) counts.d7++;
    if (days <= 30) counts.d30++;
    if (days <= 90) counts.d90++;
  });

  const avg7 = (counts.d7 / 7).toFixed(1);
  const avg30 = (counts.d30 / 30).toFixed(1);
  const avg90 = (counts.d90 / 90).toFixed(1);

  lines.push('+' + '='.repeat(width - 2));
  lines.push('|');
  lines.push('|' + ' '.repeat(25) + '[LIGHTNING] VELOCITY & ACTIVITY METRICS' + ' '.repeat(width - 43));
  lines.push('|');
  lines.push('+' + '='.repeat(width - 2));
  lines.push('|');
  lines.push('|  [CHART] COMMITS BY PERIOD');
  lines.push('|');
  lines.push(`|     Last 7d:   ${String(counts.d7).padStart(3)} commits  (${avg7}/day)`);
  lines.push(`|     Last 30d:  ${String(counts.d30).padStart(3)} commits  (${avg30}/day)`);
  lines.push(`|     Last 90d:  ${String(counts.d90).padStart(3)} commits  (${avg90}/day)`);
  lines.push('|');
  lines.push('+' + '='.repeat(width - 2));
  lines.push('');

  return lines;
}

// Render breaking changes box
function renderBreakingBox(commits) {
  const breaking = commits.filter(isBreakingChange);
  if (breaking.length === 0) return [];

  const lines = [];
  const width = 120;

  lines.push('+' + '='.repeat(width - 2));
  lines.push('|');
  lines.push('|' + ' '.repeat(Math.floor((width - 28 - breaking.length.toString().length * 2) / 2)) + `[WARN] BREAKING CHANGES (${breaking.length}) [WARN]`);
  lines.push('|');
  lines.push('+' + '='.repeat(width - 2));
  lines.push('|');

  breaking.slice(0, 5).forEach(c => {
    lines.push(`|  [${c.hash}] ${c.date.substring(0, 10)}`);
    lines.push(`|    -> ${c.subject.substring(0, 70)}`);
    lines.push('|');
  });

  if (breaking.length > 5) {
    lines.push(`|  ... and ${breaking.length - 5} more`);
    lines.push('|');
  }

  lines.push('+' + '='.repeat(width - 2));
  lines.push('');

  return lines;
}

// Render section box
function renderSectionBox(title, icon = '') {
  const width = 120;
  const titleLine = icon ? `${icon} ${title}` : title;
  return [
    '+' + '-'.repeat(width - 2),
    '|   ' + titleLine,
    '+' + '-'.repeat(width - 2)
  ];
}

// Render detail zone (last 7 days)
function renderDetailZone(commits) {
  if (commits.length === 0) return [];

  const lines = [...renderSectionBox('LATEST CHANGES - Last 7 Days', '[CAL]')];

  // Group by category
  const byCategory = {};
  commits.forEach(c => {
    if (!byCategory[c.category]) byCategory[c.category] = [];
    byCategory[c.category].push(c);
  });

  const catOrder = ['NEW', 'FIX', 'REFACTOR', 'DOCS', 'TEST', 'PERF', 'STYLE', 'CHORE', 'OTHER'];

  catOrder.forEach(catName => {
    if (!byCategory[catName]) return;

    const catCommits = byCategory[catName];
    lines.push('|');
    lines.push(`|   [${catCommits[0].emoji}] ${catName} (${catCommits.length})`);
    lines.push('|   ' + '-'.repeat(72));

    catCommits.forEach(c => {
      const line = `|   [${c.hash}] ${formatDateShort(c.date)} - ${c.subject}`;
      lines.push(line.length > 115 ? line.substring(0, 112) + '...' : line);
    });
  });

  lines.push('+' + '-'.repeat(118));
  lines.push('');
  return lines;
}

// Render medium zone (last 30 days)
function renderMediumZone(zones) {
  const days = Object.keys(zones).sort().reverse();
  if (days.length === 0) return [];

  const lines = [...renderSectionBox('RECENT HISTORY - Last 30 Days', '[GRAPH]')];

  days.slice(0, 10).forEach(dayKey => {
    const commits = zones[dayKey];
    const date = new Date(dayKey);
    const dayStr = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

    lines.push(`|   [CAL] ${dayStr} - ${commits.length} commit(s)`);

    // Count by category
    const catCount = {};
    commits.forEach(c => {
      catCount[c.category] = (catCount[c.category] || 0) + 1;
    });

    Object.entries(catCount).forEach(([cat, count]) => {
      lines.push(`|       [${commits.find(x => x.category === cat)?.emoji}] ${cat}: ${count}`);
    });

    lines.push('|');
  });

  lines.push('+' + '-'.repeat(118));
  lines.push('');
  return lines;
}

// Render history zone
function renderHistoryZone(zones) {
  const months = Object.keys(zones).sort().reverse();
  if (months.length === 0) return [];

  const lines = [...renderSectionBox('HISTORICAL ARCHIVE', '[ARCHIVE]')];

  months.forEach(monthKey => {
    const data = zones[monthKey];
    const date = new Date(monthKey + '-01');
    const monthStr = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    lines.push(`|   [CAL] ${monthStr}: ${data.count} commits`);

    data.items.forEach(item => {
      lines.push(`|       - ${item}`);
    });

    lines.push('|');
  });

  lines.push('+' + '-'.repeat(118));
  return lines;
}

// Render footer
function renderFooter(lineCount) {
  const width = 120;
  const legend = '*=NEW !=FIX ?=REFACTOR #=DOCS ~=CHORE ==OTHER ^=PERF';
  const legendPad = Math.max(0, Math.floor((width - legend.length) / 2));

  return [
    '+' + '-'.repeat(width - 2),
    '|',
    '|' + ' '.repeat(Math.max(0, Math.floor((width - 50) / 2))) + `Auto-generated from git log | Lines: ${lineCount}/${MAX_LINES}`,
    '|',
    '|' + ' '.repeat(legendPad) + legend,
    '|',
    '+' + '-'.repeat(width - 2)
  ];
}

// Apply FIFO
function applyFifo(content) {
  const lines = content.split('\n');
  if (lines.length <= MAX_LINES) return content;

  // Find history section and reduce it
  const historyIdx = lines.findIndex(l => l.includes('HISTORICAL ARCHIVE'));
  if (historyIdx > 0) {
    // Keep header + detail + medium + partial history + footer
    const keepCount = Math.floor(lines.length * 0.7);
    return lines.slice(0, keepCount).concat(lines.slice(-20)).join('\n');
  }

  return lines.slice(-MAX_LINES).join('\n');
}

// Generate compact changelog
function generateCompact(commits, now) {
  const stats = calculateStats(commits);
  const lines = [];

  lines.push(`# CHANGELOG - Generated: ${now.toISOString().substring(0, 10)}`);
  lines.push(`# Total: ${stats.total} commits | ${stats.byCategory.NEW || 0} feat | ${stats.byCategory.FIX || 0} fix`);
  lines.push('');

  commits.forEach(c => {
    lines.push(`[${c.hash}] ${c.date.substring(0, 10)} - ${c.subject}`);
  });

  return lines.join('\n');
}

// Generate standard changelog
function generateChangelog(commits) {
  const now = new Date();
  const stats = calculateStats(commits);
  const zones = groupByZone(commits);

  const lines = [
    ...renderHeader(now, commits.length, stats),
    ...renderBreakingBox(commits),
    ...renderVelocityBox(commits),
    ...renderDetailZone(zones.detail),
    ...renderMediumZone(zones.medium),
    ...renderHistoryZone(zones.history),
    ...renderFooter(0)
  ];

  let content = lines.join('\n');
  content = applyFifo(content);

  // Update footer with actual line count
  return content.replace(/Lines: \d+/, `Lines: ${content.split('\n').length}`);
}

function printUsage() {
  console.log(`Git Activity Report Generator - MAIS+ Framework

Usage:
  node .claude/core/scripts/changelog/generate.js [options]

Options:
  --compact, -c        Compact format
  --output=<file>      Write the report to <file> (default: ${DEFAULT_REPORT_PATH})
  --scope=<type>       Filter by commit type
  --author=<name>      Filter by author
  --component=<name>   Filter by component
  --since=<date>       Only commits after <date>
  --until=<date>       Only commits before <date>
  --limit=<n>, -n=<n>  Limit number of commits
  --help, -h           Show this help (writes nothing)
`);
}

// Main
function main() {
  const options = parseArgs();

  if (options.help) {
    printUsage();
    return;
  }




  // Get commits
  let commits = getGitCommits();

  // Apply filters
  if (options.scope || options.author || options.component || options.since || options.until || options.limit) {
    const original = commits.length;
    commits = filterCommits(commits, options);

  } else {

  }

  // Generate content
  const now = new Date();
  const content = options.compact
    ? generateCompact(commits, now)
    : generateChangelog(commits);

  // The default path is gitignored: the hand-written CHANGELOG.md must never be overwritten.
  const frameworkRoot = getFrameworkRoot();
  const defaultOutputFile = path.join(frameworkRoot, DEFAULT_REPORT_PATH);
  const outputFile = options.output ? path.resolve(options.output) : defaultOutputFile;
  const outputDir = path.dirname(outputFile);

  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(outputFile, content, 'utf-8');



}

main();
