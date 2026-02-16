#!/usr/bin/env node
/**
 * Memory Warmup Service (MWS) - MAIS+ Framework
 * Validates and warms up Memory system before agent execution
 *
 * GC3 from 10x Analysis session-1
 *
 * Usage:
 *   node mws.js                    # Validate all memory files
 *   node mws.js --status           # Show memory status
 *   node mws.js --deps             # Show dependency order
 */

const fs = require('fs');
const path = require('path');
const ToonManager = require('../toon/toon-manager.js');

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
    entryFields: ['id', 'timestamp', 'details', 'trigger', 'decision_rule']
  },
  maisMemory: {
    required: ['behaviors'],
    entryPath: 'behaviors.positive',
    entryFields: ['id', 'pattern', 'result', 'timestamp']
  },
  agentMemory: {
    required: ['memory_bank'],
    entryPath: 'memory_bank.entries',
    entryFields: ['id', 'timestamp', 'agent', 'scope', 'metrics']
  }
};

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
  let entries = [];
  if (schema.entryPath) {
    const entriesData = getNestedValue(data, schema.entryPath);
    if (entriesData && Array.isArray(entriesData)) {
      entries = entriesData;
    } else if (entriesData && typeof entriesData === 'object') {
      entries = Object.values(entriesData);
    }
  }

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

function main() {
  const args = process.argv.slice(2);
  const format = args.includes('--status') ? 'status' :
                 args.includes('--deps') ? 'deps' : 'json';

  const results = warmup();
  console.log(formatOutput(results, format));

  // Exit code based on status
  process.exit(results.status === 'ok' ? 0 : results.status === 'degraded' ? 1 : 2);
}

main();
