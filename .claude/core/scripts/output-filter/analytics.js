'use strict';
// analytics.js -- JSONL token counter. Append-only. Rolling max 1000 entries.
// File: .claude/Framework/temp/filter-stats.jsonl
// Entry shape: { ts, cmd, orig_lines, filt_lines, pct, short_circuited }

var fs = require('fs');
var path = require('path');

var STATS_FILE = path.resolve(__dirname, '../../../Framework/temp/filter-stats.jsonl');
var MAX_ENTRIES = 1000;

/**
 * Ensure the parent directory exists.
 */
function ensureDir() {
  var dir = path.dirname(STATS_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/**
 * Read all entries from the JSONL file.
 * Returns an empty array on any read/parse error.
 * @returns {Object[]}
 */
function readAll() {
  try {
    if (!fs.existsSync(STATS_FILE)) return [];
    var raw = fs.readFileSync(STATS_FILE, 'utf8');
    var lines = raw.split('\n').filter(function (l) { return l.trim().length > 0; });
    return lines.map(function (l) {
      try { return JSON.parse(l); } catch (_e) { return null; }
    }).filter(Boolean);
  } catch (_e) {
    return [];
  }
}

/**
 * Write entries array back as JSONL (full rewrite).
 * @param {Object[]} entries
 */
function writeAll(entries) {
  ensureDir();
  var content = entries.map(function (e) { return JSON.stringify(e); }).join('\n') + '\n';
  fs.writeFileSync(STATS_FILE, content, 'utf8');
}

/**
 * Append a single entry. If count exceeds MAX_ENTRIES, trim to last MAX_ENTRIES.
 * Fire-and-forget: wrapped in try-catch, never throws.
 * @param {{ ts: string, cmd: string, orig_lines: number, filt_lines: number, pct: number, short_circuited: boolean }} entry
 */
function append(entry) {
  try {
    ensureDir();
    var line = JSON.stringify(entry) + '\n';
    fs.appendFileSync(STATS_FILE, line, 'utf8');

    // Check count and trim if needed
    var entries = readAll();
    if (entries.length > MAX_ENTRIES) {
      var trimmed = entries.slice(entries.length - MAX_ENTRIES);
      writeAll(trimmed);
    }
  } catch (_e) {
    // Fire-and-forget: never propagate analytics errors
  }
}

/**
 * Compute gain statistics from all recorded entries.
 * @returns {{ count: number, avg_pct: number, top_commands: Array<{cmd: string, avg_pct: number, count: number}> }}
 */
function gain() {
  var entries = readAll();
  if (entries.length === 0) {
    return { count: 0, avg_pct: 0, top_commands: [] };
  }

  var totalPct = entries.reduce(function (sum, e) { return sum + (e.pct || 0); }, 0);
  var avgPct = Math.round((totalPct / entries.length) * 100) / 100;

  // Group by cmd
  var cmdMap = {};
  entries.forEach(function (e) {
    var key = e.cmd || 'unknown';
    if (!cmdMap[key]) cmdMap[key] = { sum: 0, count: 0 };
    cmdMap[key].sum += (e.pct || 0);
    cmdMap[key].count += 1;
  });

  var topCommands = Object.keys(cmdMap).map(function (cmd) {
    var g = cmdMap[cmd];
    return { cmd: cmd, avg_pct: Math.round((g.sum / g.count) * 100) / 100, count: g.count };
  }).sort(function (a, b) { return b.avg_pct - a.avg_pct; });

  return { count: entries.length, avg_pct: avgPct, top_commands: topCommands };
}

module.exports = { append: append, gain: gain };
