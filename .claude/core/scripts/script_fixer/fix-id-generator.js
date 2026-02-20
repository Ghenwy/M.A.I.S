#!/usr/bin/env node
/**
 * MAIS+ Framework - Fix ID Generator Script
 *
 * Deterministic FIX-ID generation for mais_fixer F0.
 * Generates FIX-{hash}-{seq} IDs with sequence management.
 *
 * @created 2026-02-20
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Project root detection
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..');
const SEQUENCE_FILE = path.join(PROJECT_ROOT, '.claude/Framework/commands/mais_fixer/.sequence');

/**
 * Generate hash from project path or string
 * @param {string} input - Input string to hash
 * @returns {string} 8-character hash
 */
function generateHash(input) {
  if (!input) {
    return 'default';
  }
  return crypto.createHash('md5').update(input).digest('hex').substring(0, 8);
}

/**
 * Read sequence file
 * @returns {Object} Sequence data
 */
function readSequence() {
  if (!fs.existsSync(SEQUENCE_FILE)) {
    return {
      last_sequence: 0,
      by_project: {},
      updated: null
    };
  }

  try {
    const content = fs.readFileSync(SEQUENCE_FILE, 'utf8');
    return JSON.parse(content);
  } catch (e) {
    return {
      last_sequence: 0,
      by_project: {},
      updated: null
    };
  }
}

/**
 * Write sequence file
 * @param {Object} data - Sequence data to write
 */
function writeSequence(data) {
  const dir = path.dirname(SEQUENCE_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(SEQUENCE_FILE, JSON.stringify(data, null, 2));
}

/**
 * Generate next FIX-ID
 * @param {Object} options - Generation options
 * @param {string} [options.projectPath] - Project path for hash
 * @param {string} [options.analysisId] - Analysis ID to link
 * @returns {Object} Generation result
 */
function generateFixId(options = {}) {
  const { projectPath, analysisId } = options;

  // Generate hash from project path or analysis ID
  const hashInput = projectPath || analysisId || 'default';
  const hash = generateHash(hashInput);

  // Read and increment sequence
  const sequence = readSequence();
  sequence.last_sequence = (sequence.last_sequence || 0) + 1;

  // Track by project hash
  if (!sequence.by_project) {
    sequence.by_project = {};
  }
  if (!sequence.by_project[hash]) {
    sequence.by_project[hash] = 0;
  }
  sequence.by_project[hash]++;

  sequence.updated = new Date().toISOString();

  // Generate ID with 4-digit padding
  const seq = String(sequence.last_sequence).padStart(4, '0');
  const fixId = `FIX-${hash}-${seq}`;

  // Write updated sequence
  writeSequence(sequence);

  return {
    success: true,
    fix_id: fixId,
    hash: hash,
    sequence: sequence.last_sequence,
    analysis_id: analysisId || null,
    generated_at: new Date().toISOString()
  };
}

/**
 * Get current sequence status
 * @returns {Object} Sequence status
 */
function getSequenceStatus() {
  const sequence = readSequence();

  return {
    success: true,
    last_sequence: sequence.last_sequence || 0,
    projects_count: Object.keys(sequence.by_project || {}).length,
    by_project: sequence.by_project || {},
    updated: sequence.updated || null
  };
}

/**
 * Initialize sequence file
 * @returns {Object} Initialization result
 */
function initSequence() {
  const dir = path.dirname(SEQUENCE_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const initialData = {
    last_sequence: 0,
    by_project: {},
    updated: new Date().toISOString()
  };

  fs.writeFileSync(SEQUENCE_FILE, JSON.stringify(initialData, null, 2));

  return {
    success: true,
    message: 'Sequence file initialized',
    path: path.relative(PROJECT_ROOT, SEQUENCE_FILE).replace(/\\/g, '/'),
    initialized_at: new Date().toISOString()
  };
}

// CLI Interface
function printUsage() {
  console.log(`
MAIS+ Fix ID Generator - Deterministic FIX-ID generation

Usage:
  node fix-id-generator.js --generate [--project-path <path>] [--analysis-id <id>]
  node fix-id-generator.js --status
  node fix-id-generator.js --init

Commands:
  --generate       Generate next FIX-ID
  --status         Get current sequence status
  --init           Initialize sequence file

Options for --generate:
  --project-path   Project path for hash generation
  --analysis-id    Analysis ID to link

Exit Codes:
  0 - Success
  1 - Error
`);
}

function parseArgs(args) {
  const result = {
    command: null,
    projectPath: null,
    analysisId: null,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '--generate':
        result.command = 'generate';
        break;
      case '--status':
        result.command = 'status';
        break;
      case '--init':
        result.command = 'init';
        break;
      case '--project-path':
        result.projectPath = args[++i];
        break;
      case '--analysis-id':
        result.analysisId = args[++i];
        break;
      case '--output':
        result.output = args[++i];
        break;
      case '--help':
      case '-h':
        result.command = 'help';
        break;
    }
  }

  return result;
}

// Main CLI
if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  let result;

  switch (args.command) {
    case 'help':
      printUsage();
      process.exit(0);

    case 'generate':
      result = generateFixId({
        projectPath: args.projectPath,
        analysisId: args.analysisId
      });
      break;

    case 'status':
      result = getSequenceStatus();
      break;

    case 'init':
      result = initSequence();
      break;

    default:
      // Default: generate
      result = generateFixId({
        projectPath: args.projectPath,
        analysisId: args.analysisId
      });
  }

  if (args.output === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    if (result.success === false) {
      console.log(`[ERROR] ${result.error || 'FAILED'}`);
      if (result.message) console.log(`  Message: ${result.message}`);
    } else if (args.command === 'status') {
      console.log(`[OK] Sequence status:`);
      console.log(`  Last sequence: ${result.last_sequence}`);
      console.log(`  Projects: ${result.projects_count}`);
    } else {
      console.log(`[OK] Generated: ${result.fix_id}`);
    }
  }

  process.exit(result.success === false ? 1 : 0);
}

module.exports = {
  generateFixId,
  getSequenceStatus,
  initSequence,
  generateHash
};
