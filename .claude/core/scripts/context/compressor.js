#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * Context Compressor - MAIS+ Framework
 * Compresses memory entries using sliding window + summarization
 *
 * C1 from RESEARCH-04 Corrected Implementation Plan
 *
 * Usage:
 *   node compressor.js                    # Compress agentMemory.json
 *   node compressor.js --dry-run          # Preview without writing
 *   node compressor.js --stats            # Show compression stats
 *   node compressor.js --all              # Compress all memory files
 */

const fs = require('fs');
const path = require('path');
const logger = require('../../utils/logger');

const PROJECT_ROOT = process.cwd();
const MEMORY_DIR = path.join(PROJECT_ROOT, '.claude', 'Memory');
const CACHE_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'cache');

// Compression configuration
const COMPRESSION_CONFIG = {
  agentMemory: {
    keep_full_count: 7,
    preserve_fields: ['id', 'timestamp', 'agent', 'scope'],
    preserve_nested: { 'metrics': ['status'] },
    summarize_fields: ['notes'],
    drop_fields: ['entry_hash', 'content_hash'],
    max_summary_length: 200
  },
  frameworkMemory: {
    keep_full_count: 10,
    preserve_fields: ['id', 'timestamp', 'trigger'],
    preserve_nested: {},
    summarize_fields: ['details', 'decision_rule'],
    drop_fields: [],
    max_summary_length: 300
  },
  maisMemory: {
    // Keep all - this file is small and contains behavioral patterns
    keep_full_count: 100,
    preserve_fields: ['id', 'pattern', 'result', 'timestamp', 'category'],
    preserve_nested: {},
    summarize_fields: [],
    drop_fields: [],
    max_summary_length: 0
  }
};

/**
 * @owner mais_tech_excell
 * Summarize text to max length, preserving key sentences
 */
function summarizeText(text, maxLength) {
  if (!text || typeof text !== 'string') return text;
  if (text.length <= maxLength) return text;

  // Split into sentences
  const sentences = text.split(/(?<=[.!?])\s+/);

  // Take first 2 key sentences
  const key = sentences.slice(0, 2).join(' ');

  if (key.length <= maxLength) {
    return key + (sentences.length > 2 ? '...' : '');
  }

  // Truncate with ellipsis
  return key.substring(0, maxLength - 3) + '...';
}

/**
 * @owner mais_tech_excell
 * Extract nested field value using path
 */
function getNestedValue(obj, path) {
  if (!path || !obj) return undefined;
  return path.split('.').reduce((acc, part) => acc && acc[part], obj);
}

/**
 * @owner mais_tech_excell
 * Set nested field value using path
 */
function setNestedValue(obj, path, value) {
  if (!path) return;
  const parts = path.split('.');
  const last = parts.pop();
  const target = parts.reduce((acc, part) => {
    if (!acc[part]) acc[part] = {};
    return acc[part];
  }, obj);
  target[last] = value;
}

/**
 * @owner mais_tech_excell
 * Compress a single entry based on schema
 */
function compressEntry(entry, config) {
  const compressed = {};

  // Preserve direct fields
  for (const field of config.preserve_fields) {
    if (entry[field] !== undefined) {
      compressed[field] = entry[field];
    }
  }

  // Preserve nested fields
  for (const [parent, fields] of Object.entries(config.preserve_nested)) {
    if (entry[parent]) {
      compressed[parent] = {};
      for (const field of fields) {
        if (entry[parent][field] !== undefined) {
          compressed[parent][field] = entry[parent][field];
        }
      }
    }
  }

  // Summarize fields
  for (const field of config.summarize_fields) {
    if (entry[field] !== undefined) {
      const original = typeof entry[field] === 'string'
        ? entry[field]
        : JSON.stringify(entry[field]);
      compressed[field] = summarizeText(original, config.max_summary_length);
      compressed[`${field}_compressed`] = true;
    }
  }

  // Add compression metadata
  compressed._compressed = true;
  compressed._compressed_at = new Date().toISOString();

  return compressed;
}

/**
 * @owner mais_tech_excell
 * Compress memory entries using sliding window
 */
function compressEntries(entries, config) {
  if (!entries || entries.length <= config.keep_full_count) {
    return { entries: entries || [], stats: { total: 0, compressed: 0, kept_full: 0 } };
  }

  const total = entries.length;
  const keepFullCount = config.keep_full_count;

  // Split into recent (keep full) and older (compress)
  const older = entries.slice(0, total - keepFullCount);
  const recent = entries.slice(total - keepFullCount);

  // Compress older entries
  const compressed = older.map(entry => compressEntry(entry, config));

  // Combine: compressed older + full recent
  const result = [...compressed, ...recent];

  return {
    entries: result,
    stats: {
      total,
      compressed: older.length,
      kept_full: recent.length,
      compression_ratio: older.length > 0
        ? ((1 - (result.length / total)) * 100).toFixed(1)
        : 0
    }
  };
}

/**
 * @owner mais_tech_excell
 * Process agentMemory.json
 */
function processAgentMemory(dryRun = false) {
  const filePath = path.join(MEMORY_DIR, 'agentMemory.json');

  if (!fs.existsSync(filePath)) {
    return { error: 'agentMemory.json not found', file: filePath };
  }

  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(raw);

    // Get entries from memory_bank.entries
    const entries = data.memory_bank?.entries || [];
    const config = COMPRESSION_CONFIG.agentMemory;

    const { entries: compressed, stats } = compressEntries(entries, config);

    const result = {
      file: 'agentMemory.json',
      before: entries.length,
      after: compressed.length,
      stats,
      timestamp: new Date().toISOString()
    };

    if (!dryRun && stats.compressed > 0) {
      // Update data structure
      data.memory_bank.entries = compressed;
      data.memory_bank.last_compressed = result.timestamp;
      data.memory_bank.compression_stats = stats;

      // Write back
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
      result.written = true;
    }

    return result;
  } catch (error) {
    return { error: error.message, file: filePath };
  }
}

/**
 * @owner mais_tech_excell
 * Process frameworkMemory.json
 */
function processFrameworkMemory(dryRun = false) {
  const filePath = path.join(MEMORY_DIR, 'frameworkMemory.json');

  if (!fs.existsSync(filePath)) {
    return { error: 'frameworkMemory.json not found', file: filePath };
  }

  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(raw);

    // Get entries from knowledge_base.entries
    const entries = data.knowledge_base?.entries || [];
    const config = COMPRESSION_CONFIG.frameworkMemory;

    const { entries: compressed, stats } = compressEntries(entries, config);

    const result = {
      file: 'frameworkMemory.json',
      before: entries.length,
      after: compressed.length,
      stats,
      timestamp: new Date().toISOString()
    };

    if (!dryRun && stats.compressed > 0) {
      data.knowledge_base.entries = compressed;
      data.knowledge_base.last_compressed = result.timestamp;
      data.knowledge_base.compression_stats = stats;

      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
      result.written = true;
    }

    return result;
  } catch (error) {
    return { error: error.message, file: filePath };
  }
}

/**
 * @owner mais_tech_excell
 * Get compression statistics without modifying
 */
function getStats() {
  const results = [];

  for (const memFile of ['agentMemory.json', 'frameworkMemory.json']) {
    const filePath = path.join(MEMORY_DIR, memFile);

    if (!fs.existsSync(filePath)) {
      results.push({ file: memFile, error: 'not found' });
      continue;
    }

    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const data = JSON.parse(raw);

      // Get entries count
      let entries = [];
      if (memFile === 'agentMemory.json') {
        entries = data.memory_bank?.entries || [];
      } else if (memFile === 'frameworkMemory.json') {
        entries = data.knowledge_base?.entries || [];
      }

      // Calculate sizes
      const originalSize = raw.length;
      const compressedEntries = entries.filter(e => e._compressed);

      results.push({
        file: memFile,
        entries: entries.length,
        compressed_entries: compressedEntries.length,
        full_entries: entries.length - compressedEntries.length,
        size_bytes: originalSize,
        size_kb: (originalSize / 1024).toFixed(2),
        last_compressed: data.memory_bank?.last_compressed ||
                         data.knowledge_base?.last_compressed || 'never'
      });
    } catch (error) {
      results.push({ file: memFile, error: error.message });
    }
  }

  return results;
}

/**
 * @owner mais_tech_excell
 * Format output
 */
function formatOutput(results, format) {
  if (format === 'stats') {
    const stats = getStats();
    const lines = ['=== CONTEXT COMPRESSION STATS ===', ''];

    for (const s of stats) {
      if (s.error) {
        lines.push(`${s.file}: ERROR - ${s.error}`);
      } else {
        lines.push(`${s.file}:`);
        lines.push(`  Entries: ${s.entries} (${s.compressed_entries} compressed, ${s.full_entries} full)`);
        lines.push(`  Size: ${s.size_kb} KB`);
        lines.push(`  Last compressed: ${s.last_compressed}`);
        lines.push('');
      }
    }

    return lines.join('\n');
  }

  // Default: JSON
  return JSON.stringify(results, null, 2);
}

/**
 * @owner mais_tech_excell
 * Main
 */
function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const showStats = args.includes('--stats');
  const compressAll = args.includes('--all');

  if (showStats) {
    console.log(formatOutput(getStats(), 'stats'));
    return;
  }

  const results = {
    timestamp: new Date().toISOString(),
    dry_run: dryRun,
    files_processed: []
  };

  // Process agentMemory (always)
  results.files_processed.push(processAgentMemory(dryRun));

  // Process frameworkMemory if --all
  if (compressAll) {
    results.files_processed.push(processFrameworkMemory(dryRun));
  }

  console.log(JSON.stringify(results, null, 2));

  // Exit code
  const hasErrors = results.files_processed.some(f => f.error);
  process.exit(hasErrors ? 1 : 0);
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    logger.error('[ERROR]', error.message);
    process.exit(1);
  }
}
