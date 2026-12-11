#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * Memory Warmup Service (MWS) - MAIS+ Framework
 * Validates and warms up Memory system before agent execution
 *
 * GC3 from 10x Analysis session-1
 * C1/C2/C3 integration from RESEARCH-04 (2026-02-17)
 *
 * Usage:
 *   node mws.js                    # Validate all memory files
 *   node mws.js --status           # Show memory status (includes compression + search)
 *   node mws.js --deps             # Show dependency order
 *   node mws.js --compress         # Compress before loading
 *   node mws.js --compact          # Compact pending deltas
 *   node mws.js --index            # Build TF-IDF search index
 *   node mws.js --search=<query>   # Search memory entries
 *   node mws.js --search=<query> --type=agent  # Search specific type
 */

const fs = require('fs');
const path = require('path');
const ToonManager = require(path.join(__dirname, '../toon/toon-manager.js'));
const { readJson } = require(path.join(__dirname, '../shared/file-utils'));
const {
  listAgentMemoryEntries,
  listFrameworkMemoryEntries,
  listMaisPatterns
} = require(path.join(__dirname, '../shared/memory-normalizers'));

const PROJECT_ROOT = process.cwd();
const MEMORY_DIR = path.join(PROJECT_ROOT, '.claude', 'Memory');

const MEMORY_FILES = [
  { name: 'frameworkMemory.json', priority: 1, description: 'Framework knowledge' },
  { name: 'maisMemory.json', priority: 2, description: 'Behavioral patterns' },
  { name: 'agentMemory.json', priority: 3, description: 'Agent execution logs' }
];

const SCHEMAS = {
  frameworkMemory: {
    required: ['knowledge_base'],
    entryPath: 'knowledge_base.entries',
    // timestamp can be at root or in evidence.timestamp
    entryFields: ['id', 'details', 'trigger', 'decision_rule'],
    optionalFields: ['timestamp', 'evidence']
  },
  maisMemory: {
    required: ['behaviors'],
    // Entries live in behaviors.sections.<name>.{positive,negative}; they are
    // listed through the normalizer, which also accepts the legacy flat shape.
    // Legacy entries carry "pattern" instead of "details", so only id is required.
    entryFields: ['id'],
    optionalFields: ['details', 'trigger', 'decision_rule', 'pattern', 'result', 'timestamp']
  },
  agentMemory: {
    required: ['memory_bank'],
    entryPath: 'memory_bank.entries',
    entryFields: ['id', 'timestamp', 'agent', 'scope'],
    optionalFields: ['metrics', 'notes', 'refs']
  }
};

function listMemoryEntries(baseName, data) {
  if (baseName === 'agentMemory') {
    return listAgentMemoryEntries(data);
  }
  if (baseName === 'frameworkMemory') {
    return listFrameworkMemoryEntries(data);
  }
  if (baseName === 'maisMemory') {
    const patterns = listMaisPatterns(data);
    return [...patterns.positive, ...patterns.negative];
  }
  return [];
}

function getNestedValue(obj, path) {
  return path.split('.').reduce((acc, part) => acc && acc[part], obj);
}

let cache = {
  loaded: false,
  timestamp: null,
  memory: {},
  validation: {}
};

function loadMemoryFile(filename) {
  const filePath = path.join(MEMORY_DIR, filename);

  if (!fs.existsSync(filePath)) {
    return { valid: false, error: 'File not found', path: filePath };
  }

  try {
    // Use ToonManager for TOON-preferred reading with JSON fallback
    const data = ToonManager.read(filePath);
    const rawInfo = ToonManager.readRaw(filePath);

    return {
      valid: true,
      data,
      size: rawInfo.content.length,
      format: rawInfo.format,
      cached: rawInfo.cached,
      path: filePath
    };
  } catch (error) {
    return { valid: false, error: error.message, path: filePath };
  }
}

function validateSchema(filename, data) {
  const baseName = filename.replace('.json', '');
  const schema = SCHEMAS[baseName];

  if (!schema) {
    return { valid: true, warning: 'No schema defined' };
  }

  const errors = [];

  // Check required fields
  for (const field of schema.required) {
    if (!data[field]) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  // Get entries using nested path
  const entries = listMemoryEntries(baseName, data);

  // Check entry structure
  if (entries.length > 0) {
    for (const entry of entries.slice(0, 5)) { // Check first 5 entries
      for (const field of schema.entryFields) {
        if (entry[field] === undefined) {
          errors.push(`Entry missing field: ${field}`);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined,
    entriesCount: entries.length
  };
}

function warmup() {
  const results = {
    timestamp: new Date().toISOString(),
    status: 'ok',
    files: {},
    summary: { total: 0, valid: 0, invalid: 0, warnings: 0 }
  };

  // Load in dependency order
  const sorted = [...MEMORY_FILES].sort((a, b) => a.priority - b.priority);

  for (const mem of sorted) {
    const loaded = loadMemoryFile(mem.name);
    const result = {
      ...mem,
      exists: loaded.valid || false,
      error: loaded.error || null,
      size: loaded.size || 0,
      entries: 0,
      validation: null
    };

    if (loaded.valid) {
      const validation = validateSchema(mem.name, loaded.data);
      result.validation = validation;
      result.entries = validation.entriesCount || 0;

      if (!validation.valid) {
        result.error = validation.errors?.join('; ');
        results.status = 'degraded';
        results.summary.invalid++;
      } else {
        results.summary.valid++;
      }

      if (validation.warning) {
        results.summary.warnings++;
      }

      // Store in cache
      cache.memory[mem.name] = loaded.data;
    } else {
      results.summary.invalid++;
    }

    results.files[mem.name] = result;
    results.summary.total++;
  }

  cache.loaded = true;
  cache.timestamp = results.timestamp;
  cache.validation = results;

  return results;
}

function formatOutput(results, format) {
  if (format === 'status') {
    const lines = [
      '=== MEMORY WARMUP STATUS ===',
      `Status: ${results.status.toUpperCase()}`,
      `Timestamp: ${results.timestamp}`,
      '',
      'Files:'
    ];

    for (const [name, file] of Object.entries(results.files)) {
      const status = file.exists ? 'OK' : 'MISSING';
      const entries = file.entries ? ` (${file.entries} entries)` : '';
      lines.push(`  [${status}] ${name}${entries}`);
      if (file.error) {
        lines.push(`        Error: ${file.error}`);
      }
    }

    lines.push('');
    lines.push(`Summary: ${results.summary.valid}/${results.summary.total} valid`);

    // Add compression stats if available
    if (results.compression_stats) {
      lines.push('');
      lines.push('Compression Stats:');
      for (const stat of results.compression_stats) {
        if (stat.error) {
          lines.push(`  ${stat.file}: ERROR - ${stat.error}`);
        } else {
          const compPct = stat.total > 0 ? Math.round((stat.compressed / stat.total) * 100) : 0;
          lines.push(`  ${stat.file}: ${stat.compressed}/${stat.total} compressed (${compPct}%)`);
          lines.push(`    Last compressed: ${stat.last_compressed}`);
        }
      }
    }

    // Add search index status if available
    if (results.search_index) {
      lines.push('');
      lines.push('Search Index (TF-IDF):');
      if (results.search_index.exists) {
        lines.push(`  Status: Indexed (${results.search_index.documents} docs, ${results.search_index.terms} terms)`);
        lines.push(`  Created: ${results.search_index.created}`);
      } else {
        lines.push(`  Status: ${results.search_index.message || results.search_index.error || 'Not built'}`);
      }
    }

    return lines.join('\n');
  }

  if (format === 'deps') {
    const lines = ['=== MEMORY DEPENDENCY ORDER ==='];
    const sorted = [...MEMORY_FILES].sort((a, b) => a.priority - b.priority);

    for (const mem of sorted) {
      lines.push(`${mem.priority}. ${mem.name} - ${mem.description}`);
    }

    return lines.join('\n');
  }

  // JSON default
  return JSON.stringify(results, null, 2);
}

/**
 * @owner mais_tech_excell
 * Run compression on memory files
 * C1 from RESEARCH-04
 */
function runCompression() {
  const compressorPath = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'context', 'compressor.js');

  if (!fs.existsSync(compressorPath)) {
    return { success: false, error: 'Compressor script not found' };
  }

  try {
    // Import compressor module
    const compressor = require(compressorPath);

    // Run compression (using exec to avoid module issues)
    const { execSync } = require('child_process');
    const output = execSync(`node "${compressorPath}" --all`, {
      encoding: 'utf8',
      cwd: PROJECT_ROOT
    });

    return {
      success: true,
      output: JSON.parse(output)
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * @owner mais_tech_excell
 * Run compaction on pending deltas
 * C2 from RESEARCH-04
 */
function runCompaction() {
  const incrementalPath = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'memory', 'incremental-updater.js');

  if (!fs.existsSync(incrementalPath)) {
    return { success: false, error: 'Incremental updater script not found' };
  }

  try {
    const { execSync } = require('child_process');
    const output = execSync(`node "${incrementalPath}" compact --force`, {
      encoding: 'utf8',
      cwd: PROJECT_ROOT
    });

    return {
      success: true,
      output: JSON.parse(output)
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * @owner mais_tech_excell
 * Get compression stats
 */
function getCompressionStats() {
  const stats = [];

  for (const mem of MEMORY_FILES) {
    const filePath = path.join(MEMORY_DIR, mem.name);

    if (!fs.existsSync(filePath)) continue;

    try {
      const data = readJson(filePath);
      const baseName = mem.name.replace('.json', '');
      const entries = listMemoryEntries(baseName, data);
      let lastCompressed = null;

      if (mem.name === 'agentMemory.json') {
        lastCompressed = data.memory_bank?.last_compressed;
      } else if (mem.name === 'frameworkMemory.json') {
        lastCompressed = data.knowledge_base?.last_compressed;
      }

      const compressed = entries.filter(e => e._compressed).length;

      stats.push({
        file: mem.name,
        total: entries.length,
        compressed,
        full: entries.length - compressed,
        last_compressed: lastCompressed || 'never'
      });
    } catch (error) {
      stats.push({
        file: mem.name,
        error: error.message
      });
    }
  }

  return stats;
}

/**
 * @owner mais_tech_excell
 * Get TF-IDF search index status
 * C3 from RESEARCH-04
 */
function getSearchIndexStatus() {
  const indexPath = path.join(PROJECT_ROOT, '.claude', 'Framework', 'cache', 'tfidf-index.json');

  if (!fs.existsSync(indexPath)) {
    return { exists: false, message: 'Index not built' };
  }

  try {
    const index = readJson(indexPath);
    return {
      exists: true,
      version: index.version,
      created: index.created,
      documents: index.stats?.documents || 0,
      terms: index.stats?.terms || 0
    };
  } catch (error) {
    return { exists: false, error: error.message };
  }
}

/**
 * @owner mais_tech_excell
 * Run TF-IDF search
 */
function runSearch(query, type = null) {
  const tfidfPath = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'context', 'tfidf-search.js');

  if (!fs.existsSync(tfidfPath)) {
    return { success: false, error: 'TF-IDF search script not found' };
  }

  try {
    const { execSync } = require('child_process');
    const args = type ? `${query} --type=${type}` : query;
    const output = execSync(`node "${tfidfPath}" ${args}`, {
      encoding: 'utf8',
      cwd: PROJECT_ROOT,
      timeout: 10000
    });

    return {
      success: true,
      output
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * @owner mais_tech_excell
 * Build TF-IDF search index
 */
function buildSearchIndex() {
  const tfidfPath = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'context', 'tfidf-search.js');

  if (!fs.existsSync(tfidfPath)) {
    return { success: false, error: 'TF-IDF search script not found' };
  }

  try {
    const { execSync } = require('child_process');
    const output = execSync(`node "${tfidfPath}" --index`, {
      encoding: 'utf8',
      cwd: PROJECT_ROOT,
      timeout: 30000
    });

    return {
      success: true,
      output
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

function main() {
  const args = process.argv.slice(2);
  const format = args.includes('--status') ? 'status' :
                 args.includes('--deps') ? 'deps' : 'json';
  const doCompress = args.includes('--compress');
  const doCompact = args.includes('--compact');
  const doIndex = args.includes('--index');

  // Check for search query
  const searchArg = args.find(a => a.startsWith('--search='));
  if (searchArg) {
    const query = searchArg.split('=')[1];
    const typeArg = args.find(a => a.startsWith('--type='));
    const type = typeArg ? typeArg.split('=')[1] : null;
    const result = runSearch(query, type);
    if (result.success) {
      process.stdout.write(result.output);
      if (!String(result.output).endsWith('\n')) {
        process.stdout.write('\n');
      }
    } else {
      console.error(result.error);
    }

    process.exit(result.success ? 0 : 1);
    return;
  }

  // Build search index if requested
  if (doIndex) {
    const result = buildSearchIndex();
    if (result.success) {
      process.stdout.write(result.output);
      if (!String(result.output).endsWith('\n')) {
        process.stdout.write('\n');
      }
    } else {
      console.error(result.error);
    }

    process.exit(result.success ? 0 : 1);
    return;
  }

  // Run compaction if requested (before compression)
  let compactionResult = null;
  if (doCompact) {
    compactionResult = runCompaction();
  }

  // Run compression if requested
  let compressionResult = null;
  if (doCompress) {
    compressionResult = runCompression();
  }

  const results = warmup();

  // Add compression/compaction results if performed
  if (compactionResult) {
    results.compaction = compactionResult;
  }
  if (compressionResult) {
    results.compression = compressionResult;
  }

  // Add compression stats to status output
  if (format === 'status') {
    const compStats = getCompressionStats();
    results.compression_stats = compStats;

    // Add search index status
    const searchStatus = getSearchIndexStatus();
    results.search_index = searchStatus;
  }

  console.log(formatOutput(results, format));

  // Exit code based on status
  process.exit(results.status === 'ok' ? 0 : results.status === 'degraded' ? 1 : 2);
}

main();
