#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Framework - Memory Sync
 *
 * Syncs executor_memory patterns to maisMemory behavioral patterns.
 *
 * Usage:
 *   node memory-sync.js
 *   node memory-sync.js --dry-run
 *   node memory-sync.js --force
 *
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const { parseCliArgs } = require('../shared/arg-parser');
const { readJson } = require('../shared/file-utils');

const PROJECT_ROOT = path.resolve(__dirname, '../../../..');
const EXECUTOR_MEMORY_PATH = path.join(PROJECT_ROOT, '.claude/Framework/commands/mais_executor/executor_memory.json');
const MAIS_MEMORY_PATH = path.join(PROJECT_ROOT, '.claude/Memory/maisMemory.json');

// Parse CLI arguments
const ARG_DEFS = [
  { flag: '--dry-run', type: 'boolean', default: false },
  { flag: '--force', type: 'boolean', default: false },
  { flag: '--verbose', type: 'boolean', default: false },
  { flag: '--auto', type: 'boolean', default: false }
];

const parsed = parseCliArgs(ARG_DEFS, process.argv.slice(2));
const dryRun = parsed.dryRun;
const force = parsed.force;
const verbose = parsed.verbose;
const autoMode = parsed.auto;

/**
 * @owner mais_tech_one
 * Load JSON file safely
 */
function loadJson(filePath, defaultContent = {}) {
  const result = readJson(filePath, defaultContent);
  if (result === defaultContent) {
    if (verbose) console.log(`[CREATE] ${path.basename(filePath)}`);
  }
  return result;
}

/**
 * @owner mais_tech_one
 * Extract positive patterns from executor memory
 */
function extractPositivePatterns(failurePatterns) {
  return failurePatterns
    .filter(p => p.known_fixes && p.known_fixes.length > 0 && p.occurrences >= 3)
    .map(p => ({
      pattern: `error:${p.error_type}:${p.subphase_type}`,
      behavior: `apply_fix:${p.known_fixes[0].substring(0, 50)}`,
      confidence: Math.min(0.9, p.success_rate || (p.known_fixes.length * 0.3)),
      occurrences: p.occurrences,
      auto_recoverable: p.auto_recoverable
    }));
}

/**
 * @owner mais_tech_one
 * Extract escalation patterns from executor memory
 */
function extractEscalationPatterns(escalationHistory) {
  return (escalationHistory || [])
    .filter(e => e.occurrences >= 2)
    .map(e => ({
      pattern: `escalate:${e.reason}`,
      behavior: `require_manual:${e.context ? e.context.join(',') : 'any'}`,
      confidence: 0.8,
      occurrences: e.occurrences
    }));
}

/**
 * @owner mais_tech_one
 * Sync patterns from executor_memory to maisMemory
 */
function syncMemory() {
  if (!autoMode) console.log('=== MAIS+ Memory Sync ===\n');

  // Load memories
  const executorMemory = loadJson(EXECUTOR_MEMORY_PATH, { failure_patterns: [], learning_stats: {} });
  const maisMemory = loadJson(MAIS_MEMORY_PATH, {});

  // Ensure structure
  if (!maisMemory.learning) {
    maisMemory.learning = {};
  }

  const previousSync = maisMemory.learning.self_correction?.last_sync;
  const sessionsSinceSync = executorMemory.sessions_since_sync || executorMemory.sessions_analyzed || 0;

  // Check if sync needed
  if (!force && sessionsSinceSync < 10 && previousSync) {
    if (!autoMode) {
      console.log(`Skipping sync: only ${sessionsSinceSync} sessions since last sync.`);
      console.log('Use --force to override.');
    }
    return;
  }

  if (!autoMode) console.log(`Syncing ${executorMemory.failure_patterns.length} patterns...`);

  // Extract patterns
  const positivePatterns = extractPositivePatterns(executorMemory.failure_patterns);
  const escalationPatterns = extractEscalationPatterns(executorMemory.escalation_history);

  // Update maisMemory
  maisMemory.learning.self_correction = {
    last_sync: new Date().toISOString(),
    sessions_analyzed: executorMemory.sessions_analyzed || 0,
    positive_patterns: positivePatterns,
    negative_patterns: escalationPatterns,
    stats: {
      total_patterns: executorMemory.failure_patterns.length,
      auto_recoverable: executorMemory.failure_patterns.filter(p => p.auto_recoverable).length,
      positive_learned: positivePatterns.length,
      escalation_learned: escalationPatterns.length
    }
  };

  // Update executor memory sync stats
  if (!dryRun) {
    executorMemory.last_sync_to_mais_memory = new Date().toISOString();
    executorMemory.sessions_since_sync = 0;
    if (!executorMemory.learning_stats) {
      executorMemory.learning_stats = {};
    }
    executorMemory.learning_stats.syncs_to_mais_memory =
      (executorMemory.learning_stats.syncs_to_mais_memory || 0) + 1;

    fs.writeFileSync(EXECUTOR_MEMORY_PATH, JSON.stringify(executorMemory, null, 2));
    fs.writeFileSync(MAIS_MEMORY_PATH, JSON.stringify(maisMemory, null, 2));
  }

  // Summary
  if (!autoMode) {
    console.log('\n--- Sync Summary ---');
    console.log(`Positive patterns: ${positivePatterns.length}`);
    console.log(`Escalation patterns: ${escalationPatterns.length}`);
    console.log(`Total patterns: ${executorMemory.failure_patterns.length}`);
    console.log(`Auto-recoverable: ${maisMemory.learning.self_correction.stats.auto_recoverable}`);
  }

  if (verbose && positivePatterns.length > 0) {
    console.log('\nPositive patterns:');
    positivePatterns.slice(0, 5).forEach(p => {
      console.log(`  - ${p.pattern} -> ${p.behavior} (${(p.confidence * 100).toFixed(0)}%)`);
    });
  }

  if (dryRun) {
    if (!autoMode) console.log('\n[DRY RUN] No changes written.');
  } else {
    if (!autoMode) console.log('\nMemory synced successfully.');
  }
}

// Run
syncMemory();
