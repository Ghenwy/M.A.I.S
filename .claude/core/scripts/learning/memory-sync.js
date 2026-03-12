#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { readVersionedJsonFile, writeVersionedJsonFile } = require('../shared/versioned-persistence');
const { normalizeExecutorMemory, normalizeMaisMemory } = require('../shared/memory-normalizers');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const EXECUTOR_MEMORY_PATH = path.join(PROJECT_ROOT, '.claude/Framework/commands/mais_executor/executor_memory.json');
const MAIS_MEMORY_PATH = path.join(PROJECT_ROOT, '.claude/Memory/maisMemory.json');

function loadJson(filePath, fallback = null) {
  return readVersionedJsonFile(filePath, fallback);
}

function syncMemory(options = {}) {
  const dryRun = Boolean(options.dryRun);
  const verbose = Boolean(options.verbose);
  const auto = Boolean(options.auto);

  const executorMemory = normalizeExecutorMemory(loadJson(EXECUTOR_MEMORY_PATH, null));
  const maisMemory = normalizeMaisMemory(loadJson(MAIS_MEMORY_PATH, null));

  if (!maisMemory.learning) {
    maisMemory.learning = {};
  }

  const patterns = executorMemory.failure_patterns || [];
  const positivePatterns = patterns
    .filter((pattern) => Array.isArray(pattern.known_fixes) && pattern.known_fixes.length > 0)
    .map((pattern) => ({
      pattern: `error:${pattern.error_type || 'unknown'}:${pattern.subphase_type || 'unknown'}`,
      behavior: `apply_fix:${String(pattern.known_fixes[0]).slice(0, 60)}`,
      confidence: Math.min(0.95, pattern.success_rate || 0.7),
      occurrences: pattern.occurrences || 0,
      auto_recoverable: Boolean(pattern.auto_recoverable)
    }));

  maisMemory.learning.self_correction = {
    last_sync: new Date().toISOString(),
    sessions_analyzed: executorMemory.sessions_analyzed || 0,
    positive_patterns: positivePatterns,
    negative_patterns: Array.isArray(executorMemory.escalation_history) ? executorMemory.escalation_history : [],
    stats: {
      total_patterns: patterns.length,
      auto_recoverable: patterns.filter((pattern) => pattern.auto_recoverable).length,
      positive_learned: positivePatterns.length,
      escalation_learned: Array.isArray(executorMemory.escalation_history) ? executorMemory.escalation_history.length : 0
    }
  };

  const result = {
    dry_run: dryRun,
    executor_sessions: executorMemory.sessions_analyzed || 0,
    synced_patterns: positivePatterns.length,
    target: MAIS_MEMORY_PATH
  };

  if (!dryRun) {
    writeVersionedJsonFile(MAIS_MEMORY_PATH, normalizeMaisMemory(maisMemory), {
      schema: 'mais-memory.v1',
      producer: 'memory-sync'
    });
  }

  if (auto) {
    if (verbose) {
      process.stdout.write(`[memory-sync] synced_patterns=${positivePatterns.length}\n`);
    }
    return result;
  }

  process.stdout.write(`Memory Sync${dryRun ? ' DRY RUN' : ''}\n`);
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  return result;
}

function parseArgs(argv) {
  return {
    dryRun: argv.includes('--dry-run'),
    force: argv.includes('--force'),
    verbose: argv.includes('--verbose'),
    auto: argv.includes('--auto')
  };
}

if (require.main === module) {
  try {
    syncMemory(parseArgs(process.argv.slice(2)));
  } catch (error) {
    const message = `[memory-sync] ERROR: ${error.message}\n`;
    if (!process.argv.includes('--auto')) {
      process.stderr.write(message);
    }
    process.exit(1);
  }
}

module.exports = {
  loadJson,
  syncMemory
};
