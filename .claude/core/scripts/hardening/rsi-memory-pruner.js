#!/usr/bin/env node
/**
 * RSI Memory Pruner - Bellman-Gated Infrastructure Adapter
 *
 * Reads rsi-history.json, applies Bellman utility scoring,
 * prunes entries with utility < 0.3 after 5+ uses.
 * Archives when entries > 500.
 *
 * CLI: [--dry-run]
 *
 * @version 1.0.0
 * @created 2026-03-10
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { readVersionedJsonFile, writeVersionedJsonFile } = require('../shared/versioned-persistence');

// --- Project root ---
let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;

const domain = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-domain'));

const REPORTS_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'reports', 'agent-eval');
const HISTORY_PATH = path.join(REPORTS_DIR, 'rsi-history.json');
const ARCHIVE_THRESHOLD = 500;

// --- Helpers ---

function readJson(filePath, fallback) {
  try {
    return readVersionedJsonFile(filePath, fallback);
  } catch (e) {
    return fallback !== undefined ? fallback : null;
  }
}

function writeJson(filePath, data) {
  writeVersionedJsonFile(filePath, data, {
    schema: filePath === HISTORY_PATH ? 'rsi-history.v1' : 'rsi-history.v1',
    producer: 'rsi-memory-pruner'
  });
}

function nowIso() {
  return new Date().toISOString();
}

// --- Core logic ---

function pruneHistory(options) {
  var dryRun = (options && options.dryRun) || false;

  var history = readJson(HISTORY_PATH, { entries: [] });
  var entries = history.entries || [];

  if (entries.length === 0) {
    return { pruned: 0, archived: 0, remaining: 0, dryRun: dryRun };
  }

  // Apply Bellman utility scoring
  var toPrune = [];
  var toKeep = [];

  for (var i = 0; i < entries.length; i++) {
    var entry = entries[i];
    var utility = typeof entry.utility === 'number' ? entry.utility : 0.5;
    var uses = typeof entry.uses === 'number' ? entry.uses : 0;
    var reward = typeof entry.reward === 'number' ? entry.reward : 0;

    // Update utility using Bellman equation
    var newUtility = domain.bellmanUpdate(utility, reward, 0.1);
    entry.utility = Math.round(newUtility * 1000) / 1000;

    if (domain.shouldPrune(newUtility, uses)) {
      toPrune.push(entry);
    } else {
      toKeep.push(entry);
    }
  }

  // Archive if too many entries
  var archived = 0;
  if (toKeep.length > ARCHIVE_THRESHOLD) {
    var year = new Date().getFullYear();
    var archivePath = path.join(REPORTS_DIR, 'rsi-history-' + year + '.json');
    var oldEntries = toKeep.splice(0, toKeep.length - ARCHIVE_THRESHOLD);

    if (!dryRun) {
      var existingArchive = readJson(archivePath, { entries: [] });
      existingArchive.entries = (existingArchive.entries || []).concat(oldEntries);
      writeJson(archivePath, existingArchive);
    }
    archived = oldEntries.length;
  }

  var result = {
    timestamp: nowIso(),
    dryRun: dryRun,
    pruned: toPrune.length,
    archived: archived,
    remaining: toKeep.length,
    prunedAgents: toPrune.map(function(e) { return e.agent || 'unknown'; })
  };

  if (!dryRun) {
    history.entries = toKeep;
    history.lastPruned = nowIso();
    writeJson(HISTORY_PATH, history);
  }

  return result;
}

// --- CLI ---

if (require.main === module) {
  var args = process.argv.slice(2);
  var dryRun = args.indexOf('--dry-run') >= 0;

  var result = pruneHistory({ dryRun: dryRun });
  console.log(JSON.stringify(result, null, 2));
}

module.exports = { pruneHistory, ARCHIVE_THRESHOLD };
