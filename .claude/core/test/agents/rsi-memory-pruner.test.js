#!/usr/bin/env node
/**
 * MAIS+ RSI Memory Pruner Tests
 *
 * Exercises rsi-memory-pruner.js Bellman-gated adapter.
 *
 * Globals: pass / fail / warn / info / section (injected by test-helpers.js)
 *
 * @created 2026-03-10
 * @suite rsiMemoryPruner
 */

'use strict';

const fs   = require('fs');
const path = require('path');
const { createCounters } = require('../test-utils');

// --- Project root resolution ---
let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;

let failCount = 0;
const { pass, fail, warn, info, section } = createCounters();
function assertFail(msg) { failCount++; fail(msg); }
function assertPass(msg) { pass(msg); }

const prunerPath = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-memory-pruner');
let pruner;
try {
  pruner = require(prunerPath);
} catch (e) {
  assertFail('Cannot load rsi-memory-pruner.js: ' + e.message);
  process.exit(1);
}

const REPORTS_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'reports', 'agent-eval');
const HISTORY_PATH = path.join(REPORTS_DIR, 'rsi-history.json');

// Setup: ensure reports dir exists for CI (directory is gitignored)
var createdHistory = false;
if (!fs.existsSync(REPORTS_DIR)) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
}
if (!fs.existsSync(HISTORY_PATH)) {
  var stubHistory = { cycles: [], last_updated: new Date().toISOString() };
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(stubHistory, null, 2));
  createdHistory = true;
}

// ============================================================
section('Module Loading');

// Test 1: Module exports required functions
{
  if (typeof pruner.pruneHistory === 'function' && typeof pruner.ARCHIVE_THRESHOLD === 'number') {
    assertPass('Required exports present (pruneHistory + ARCHIVE_THRESHOLD)');
  } else {
    assertFail('Missing exports');
  }
}

// ============================================================
section('Empty History');

// Test 2: pruneHistory with no history file returns zeros
{
  // Backup existing file if any
  var backup = null;
  if (fs.existsSync(HISTORY_PATH)) {
    backup = fs.readFileSync(HISTORY_PATH, 'utf8');
    fs.unlinkSync(HISTORY_PATH);
  }

  var result = pruner.pruneHistory({ dryRun: true });
  if (result.pruned === 0 && result.remaining === 0) {
    assertPass('pruneHistory with empty history returns zeros');
  } else {
    assertFail('Expected zeros, got pruned=' + result.pruned + ' remaining=' + result.remaining);
  }

  // Restore backup
  if (backup) fs.writeFileSync(HISTORY_PATH, backup, 'utf8');
}

// ============================================================
section('Bellman Pruning Logic');

// Test 3: Entries with low utility and high uses get pruned
{
  var testHistory = {
    entries: [
      { agent: 'keep_agent', utility: 0.8, uses: 10, reward: 0.5 },
      { agent: 'prune_agent', utility: 0.1, uses: 6, reward: 0.0 }
    ]
  };

  // Write test history
  var backup = null;
  if (fs.existsSync(HISTORY_PATH)) backup = fs.readFileSync(HISTORY_PATH, 'utf8');
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(testHistory), 'utf8');

  var result = pruner.pruneHistory({ dryRun: true });
  if (result.pruned >= 1) {
    assertPass('Low utility + high uses entry flagged for pruning');
  } else {
    assertFail('Expected at least 1 prune, got ' + result.pruned);
  }

  // Restore
  if (backup) fs.writeFileSync(HISTORY_PATH, backup, 'utf8');
  else if (fs.existsSync(HISTORY_PATH)) fs.unlinkSync(HISTORY_PATH);
}

// Test 4: High utility entries are kept
{
  var testHistory = {
    entries: [
      { agent: 'good_agent', utility: 0.9, uses: 20, reward: 1.0 }
    ]
  };

  var backup = null;
  if (fs.existsSync(HISTORY_PATH)) backup = fs.readFileSync(HISTORY_PATH, 'utf8');
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(testHistory), 'utf8');

  var result = pruner.pruneHistory({ dryRun: true });
  if (result.pruned === 0 && result.remaining === 1) {
    assertPass('High utility entry is kept');
  } else {
    assertFail('Expected 0 pruned and 1 remaining');
  }

  if (backup) fs.writeFileSync(HISTORY_PATH, backup, 'utf8');
  else if (fs.existsSync(HISTORY_PATH)) fs.unlinkSync(HISTORY_PATH);
}

// Test 5: Entries with low uses are not pruned even if low utility
{
  var testHistory = {
    entries: [
      { agent: 'new_agent', utility: 0.1, uses: 2, reward: 0.0 }
    ]
  };

  var backup = null;
  if (fs.existsSync(HISTORY_PATH)) backup = fs.readFileSync(HISTORY_PATH, 'utf8');
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(testHistory), 'utf8');

  var result = pruner.pruneHistory({ dryRun: true });
  if (result.pruned === 0) {
    assertPass('Low-use entry not pruned (insufficient data)');
  } else {
    assertFail('Should not prune with uses < 5');
  }

  if (backup) fs.writeFileSync(HISTORY_PATH, backup, 'utf8');
  else if (fs.existsSync(HISTORY_PATH)) fs.unlinkSync(HISTORY_PATH);
}

// ============================================================
section('Dry Run Safety');

// Test 6: Dry run does not modify history file
{
  var testHistory = {
    entries: [
      { agent: 'prune_me', utility: 0.1, uses: 10, reward: 0.0 }
    ]
  };

  var backup = null;
  if (fs.existsSync(HISTORY_PATH)) backup = fs.readFileSync(HISTORY_PATH, 'utf8');
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(testHistory), 'utf8');

  var beforeContent = fs.readFileSync(HISTORY_PATH, 'utf8');
  pruner.pruneHistory({ dryRun: true });
  var afterContent = fs.readFileSync(HISTORY_PATH, 'utf8');

  if (beforeContent === afterContent) {
    assertPass('Dry run does not modify history file');
  } else {
    assertFail('Dry run modified the history file!');
  }

  if (backup) fs.writeFileSync(HISTORY_PATH, backup, 'utf8');
  else if (fs.existsSync(HISTORY_PATH)) fs.unlinkSync(HISTORY_PATH);
}

// Test 7: Archive threshold constant is 500
{
  if (pruner.ARCHIVE_THRESHOLD === 500) {
    assertPass('Archive threshold is 500');
  } else {
    assertFail('Expected threshold 500, got ' + pruner.ARCHIVE_THRESHOLD);
  }
}

// Cleanup: remove stub history if we created it
if (createdHistory && fs.existsSync(HISTORY_PATH)) {
  try { fs.unlinkSync(HISTORY_PATH); } catch (e) { /* best-effort test cleanup */ }
}

// --- Final ---
if (failCount > 0) process.exit(1);
