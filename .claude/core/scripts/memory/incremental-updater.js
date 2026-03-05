#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * Incremental Memory Updater - MAIS+ Framework
 * JSONL delta-based memory updates with periodic compaction
 *
 * C2 from RESEARCH-04 Corrected Implementation Plan
 *
 * Usage:
 *   node incremental-updater.js append <memory_type> <entry_json>
 *   node incremental-updater.js compact [--force]
 *   node incremental-updater.js status
 *   node incremental-updater.js pending
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = process.cwd();
const MEMORY_DIR = path.join(PROJECT_ROOT, '.claude', 'Memory');
const CACHE_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'cache');

// Configuration
const CONFIG = {
  delta_file: path.join(CACHE_DIR, 'memory-deltas.jsonl'),
  compact_threshold: 50,        // Compact after N entries
  compact_age_days: 7,          // Or after N days
  memory_files: {
    agent: 'agentMemory.json',
    framework: 'frameworkMemory.json',
    mais: 'maisMemory.json'
  }
};

/**
 * @owner mais_tech_excell
 * Ensure delta file exists
 */
function ensureDeltaFile() {
  if (!fs.existsSync(CONFIG.delta_file)) {
    fs.writeFileSync(CONFIG.delta_file, '', 'utf8');
  }
}

/**
 * @owner mais_tech_excell
 * Ensure cache directory exists
 */
function ensureCacheDir() {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
}

/**
 * @owner mais_tech_excell
 * Append a delta entry
 */
function appendDelta(memoryType, entry) {
  ensureCacheDir();
  ensureDeltaFile();

  const delta = {
    op: 'append',
    type: memoryType,
    timestamp: new Date().toISOString(),
    entry: entry
  };

  fs.appendFileSync(CONFIG.delta_file, JSON.stringify(delta) + '\n', 'utf8');

  // Check if compaction needed
  const stats = getStats();
  if (stats.pending_count >= CONFIG.compact_threshold) {
    return {
      success: true,
      delta_written: true,
      auto_compact_triggered: true,
      pending: stats.pending_count
    };
  }

  return {
    success: true,
    delta_written: true,
    pending: stats.pending_count
  };
}

/**
 * @owner mais_tech_excell
 * Load all pending deltas
 */
function loadDeltas() {
  if (!fs.existsSync(CONFIG.delta_file)) {
    return [];
  }

  const content = fs.readFileSync(CONFIG.delta_file, 'utf8').trim();
  if (!content) {
    return [];
  }

  return content.split('\n')
    .filter(line => line.trim())
    .map(line => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(d => d !== null);
}

/**
 * @owner mais_tech_excell
 * Load memory file
 */
function loadMemoryFile(type) {
  const filename = CONFIG.memory_files[type];
  if (!filename) {
    throw new Error(`Unknown memory type: ${type}`);
  }

  const filePath = path.join(MEMORY_DIR, filename);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Memory file not found: ${filePath}`);
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw);
}

/**
 * @owner mais_tech_excell
 * Save memory file
 */
function saveMemoryFile(type, data) {
  const filename = CONFIG.memory_files[type];
  const filePath = path.join(MEMORY_DIR, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * @owner mais_tech_excell
 * Get entry array path for memory type
 */
function getEntriesPath(type) {
  const paths = {
    agent: 'memory_bank.entries',
    framework: 'knowledge_base.entries',
    mais: null  // maisMemory has different structure
  };
  return paths[type];
}

/**
 * @owner mais_tech_excell
 * Merge delta into memory data
 */
function mergeEntry(data, type, entry) {
  if (type === 'agent') {
    if (!data.memory_bank) data.memory_bank = { entries: [] };
    if (!data.memory_bank.entries) data.memory_bank.entries = [];
    data.memory_bank.entries.push(entry);
  } else if (type === 'framework') {
    if (!data.knowledge_base) data.knowledge_base = { entries: [] };
    if (!data.knowledge_base.entries) data.knowledge_base.entries = [];
    data.knowledge_base.entries.push(entry);
  } else if (type === 'mais') {
    // maisMemory has behaviors.positive and behaviors.negative
    if (!data.behaviors) data.behaviors = { positive: [], negative: [] };
    if (entry.category === 'positive') {
      if (!data.behaviors.positive) data.behaviors.positive = [];
      data.behaviors.positive.push(entry);
    } else if (entry.category === 'negative') {
      if (!data.behaviors.negative) data.behaviors.negative = [];
      data.behaviors.negative.push(entry);
    }
  }

  return data;
}

/**
 * @owner mais_tech_excell
 * Compact deltas into main memory files
 */
function compact(force = false) {
  const deltas = loadDeltas();

  if (deltas.length === 0) {
    return {
      success: true,
      message: 'No pending deltas to compact',
      compacted: 0
    };
  }

  // Check if compaction needed (unless forced)
  if (!force) {
    const stats = getStats();
    if (stats.pending_count < CONFIG.compact_threshold &&
        stats.oldest_delta_age_hours < CONFIG.compact_age_days * 24) {
      return {
        success: true,
        message: 'Compaction threshold not reached',
        pending: deltas.length,
        threshold: CONFIG.compact_threshold
      };
    }
  }

  // Group deltas by type
  const byType = {};
  for (const delta of deltas) {
    const type = delta.type;
    if (!byType[type]) byType[type] = [];
    byType[type].push(delta);
  }

  const results = {
    success: true,
    compacted: 0,
    by_type: {}
  };

  // Process each type
  for (const [type, typeDeltas] of Object.entries(byType)) {
    try {
      const data = loadMemoryFile(type);

      for (const delta of typeDeltas) {
        if (delta.op === 'append') {
          mergeEntry(data, type, delta.entry);
          results.compacted++;
        }
      }

      // Update last_modified
      if (type === 'agent' && data.memory_bank) {
        data.memory_bank.last_modified = new Date().toISOString();
      } else if (type === 'framework' && data.knowledge_base) {
        data.knowledge_base.last_modified = new Date().toISOString();
      }

      saveMemoryFile(type, data);

      results.by_type[type] = {
        count: typeDeltas.length,
        status: 'ok'
      };
    } catch (error) {
      results.by_type[type] = {
        count: typeDeltas.length,
        status: 'error',
        error: error.message
      };
      results.success = false;
    }
  }

  // Clear delta file on success
  if (results.success) {
    fs.writeFileSync(CONFIG.delta_file, '', 'utf8');
  }

  return results;
}

/**
 * @owner mais_tech_excell
 * Get pending deltas stats
 */
function getStats() {
  const deltas = loadDeltas();

  if (deltas.length === 0) {
    return {
      pending_count: 0,
      oldest_delta: null,
      oldest_delta_age_hours: 0,
      by_type: {},
      threshold: CONFIG.compact_threshold,
      compact_needed: false
    };
  }

  // Group by type
  const byType = {};
  let oldestTimestamp = null;

  for (const delta of deltas) {
    const type = delta.type || 'unknown';
    if (!byType[type]) byType[type] = 0;
    byType[type]++;

    if (delta.timestamp) {
      const ts = new Date(delta.timestamp);
      if (!oldestTimestamp || ts < oldestTimestamp) {
        oldestTimestamp = ts;
      }
    }
  }

  const ageHours = oldestTimestamp
    ? (Date.now() - oldestTimestamp.getTime()) / (1000 * 60 * 60)
    : 0;

  return {
    pending_count: deltas.length,
    oldest_delta: oldestTimestamp ? oldestTimestamp.toISOString() : null,
    oldest_delta_age_hours: oldestTimestamp ? Math.round(ageHours * 10) / 10 : 0,
    by_type: byType,
    threshold: CONFIG.compact_threshold,
    compact_needed: deltas.length >= CONFIG.compact_threshold || ageHours >= CONFIG.compact_age_days * 24
  };
}

/**
 * @owner mais_tech_excell
 * Format output
 */
function formatOutput(data, format) {
  if (format === 'status') {
    const stats = getStats();
    const lines = [
      '=== INCREMENTAL MEMORY STATUS ===',
      '',
      `Pending deltas: ${stats.pending_count}`,
      `Threshold: ${stats.threshold}`,
      `Compact needed: ${stats.compact_needed ? 'YES' : 'no'}`,
      ''
    ];

    if (stats.oldest_delta) {
      lines.push(`Oldest delta: ${stats.oldest_delta}`);
      lines.push(`Age: ${stats.oldest_delta_age_hours} hours`);
      lines.push('');
    }

    if (Object.keys(stats.by_type).length > 0) {
      lines.push('By type:');
      for (const [type, count] of Object.entries(stats.by_type)) {
        lines.push(`  ${type}: ${count}`);
      }
    }

    return lines.join('\n');
  }

  if (format === 'pending') {
    const deltas = loadDeltas();
    return JSON.stringify(deltas, null, 2);
  }

  return JSON.stringify(data, null, 2);
}

/**
 * @owner mais_tech_excell
 * Main
 */
function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command) {
    console.log('Usage:');
    console.log('  node incremental-updater.js status           Show pending deltas');
    console.log('  node incremental-updater.js pending          List all pending deltas');
    console.log('  node incremental-updater.js append <type> <json>  Append entry');
    console.log('  node incremental-updater.js compact [--force]     Compact deltas');
    process.exit(1);
  }

  if (command === 'status') {
    console.log(formatOutput(null, 'status'));
    return;
  }

  if (command === 'pending') {
    console.log(formatOutput(null, 'pending'));
    return;
  }

  if (command === 'append') {
    const type = args[1];
    const entryJson = args[2];

    if (!type || !entryJson) {
      console.error('Error: Missing type or entry JSON');
      process.exit(1);
    }

    try {
      const entry = JSON.parse(entryJson);
      const result = appendDelta(type, entry);
      console.log(formatOutput(result));

      // Auto-compact if triggered
      if (result.auto_compact_triggered) {
        console.log('\nAuto-compacting...');
        const compactResult = compact(true);
        console.log(formatOutput(compactResult));
      }
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
    return;
  }

  if (command === 'compact') {
    const force = args.includes('--force');
    const result = compact(force);
    console.log(formatOutput(result));
    process.exit(result.success ? 0 : 1);
    return;
  }

  console.error('Unknown command:', command);
  process.exit(1);
}

main();
