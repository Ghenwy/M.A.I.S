#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * MAIS+ Analysis ID Generator v1.0
 * P0: Generate ANALYST-{project}-{NNNN} IDs with stable project hash
 *
 * Usage:
 *   node analysis-id-generator.js --generate --project-path <path>
 *   node analysis-id-generator.js --status
 *
 * Output: JSON { success, analysis_id, project_hash, sequence, ... }
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Import shared utilities
const { readJson, writeJson, ensureDir } = require('../shared/file-utils');
const logger = require('../../utils/logger');

const DEFAULT_SEQUENCE_FILE = '.claude/Framework/commands/mais_analyst_debug/.sequence';
const DEFAULT_SEQUENCE = { last_sequence: 0, by_project: {}, updated: null };

function getSequenceFile() {
  return process.env.MAIS_ANALYST_SEQUENCE_FILE || DEFAULT_SEQUENCE_FILE;
}

/**
 * @owner mais_tech_one
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    mode: null,
    projectPath: null,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--generate') {
      result.mode = 'generate';
    } else if (arg === '--status') {
      result.mode = 'status';
    } else if (arg === '--project-path' && args[i + 1]) {
      result.projectPath = args[++i];
    } else if (arg === '--output' && args[i + 1]) {
      result.output = args[++i];
    }
  }

  if (!result.mode) {
    result.mode = 'generate';
  }

  return result;
}

/**
 * @owner mais_tech_one
 * Generate stable project hash from path
 */
function generateProjectHash(projectPath) {
  const normalized = path.resolve(projectPath).toLowerCase();
  return crypto.createHash('sha256').update(normalized).digest('hex').substring(0, 8).toUpperCase();
}

/**
 * @owner mais_tech_one
 * Generate project name slug from path
 */
function generateProjectSlug(projectPath) {
  const basename = path.basename(path.resolve(projectPath));
  // Remove special chars, keep alphanumeric and dashes
  return basename
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 20);
}

/**
 * @owner mais_tech_one
 * Load sequence file using shared utilities
 */
function loadSequence() {
  return readJson(getSequenceFile(), DEFAULT_SEQUENCE);
}

/**
 * @owner mais_tech_one
 * Save sequence file using shared utilities
 */
function saveSequence(sequence) {
  const sequenceFile = getSequenceFile();
  ensureDir(path.dirname(sequenceFile));
  sequence.updated = new Date().toISOString();
  writeJson(sequenceFile, sequence);
}

/**
 * @owner mais_tech_one
 * Generate analysis ID
 */
function generateId(projectPath) {
  const sequence = loadSequence();
  const projectHash = generateProjectHash(projectPath);
  const projectSlug = generateProjectSlug(projectPath);

  // Get or create project entry
  if (!sequence.by_project[projectHash]) {
    sequence.by_project[projectHash] = {
      slug: projectSlug,
      sequence: 0,
      first_seen: new Date().toISOString()
    };
  }

  // Increment sequences
  sequence.by_project[projectHash].sequence++;
  sequence.by_project[projectHash].last_seen = new Date().toISOString();
  sequence.last_sequence++;

  const seq = sequence.by_project[projectHash].sequence;
  const paddedSeq = String(seq).padStart(4, '0');

  const analysisId = `ANALYST-${projectSlug}-${paddedSeq}`;

  // Save updated sequence
  saveSequence(sequence);

  return {
    analysis_id: analysisId,
    project_hash: projectHash,
    project_slug: projectSlug,
    sequence: seq,
    global_sequence: sequence.last_sequence,
    generated_at: new Date().toISOString()
  };
}

/**
 * @owner mais_tech_one
 * Get status
 */
function getStatus() {
  const sequence = loadSequence();
  const projects = Object.keys(sequence.by_project);

  return {
    last_sequence: sequence.last_sequence,
    projects_count: projects.length,
    updated: sequence.updated,
    by_project: sequence.by_project
  };
}

/**
 * @owner mais_tech_one
 * Main execution
 */
function main() {
  const args = parseArgs();

  try {
    let output = { success: true };

    switch (args.mode) {
      case 'generate':
        if (!args.projectPath) {
          output = { success: false, error: 'MISSING-PATH', message: '--project-path argument required for generate mode' };
          break;
        }
        if (!fs.existsSync(args.projectPath)) {
          output = { success: false, error: 'PATH-NOT-FOUND', message: `Project path does not exist: ${args.projectPath}` };
          break;
        }
        output = { success: true, ...generateId(args.projectPath) };
        break;

      case 'status':
        output = { success: true, ...getStatus() };
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-MODE',
          message: 'Mode must be: generate or status'
        };
    }

    if (args.output === 'json') {
      console.log(JSON.stringify(output));
    } else {
      if (output.success === false) {
        logger.error(`[ERROR] ${output.error}: ${output.message || ''}`);
      } else {
        logger.info(`[OK] ${JSON.stringify(output)}`);
      }
    }

    process.exit(output.success ? 0 : 1);

  } catch (error) {
    const output = {
      success: false,
      error: 'EXECUTION-ERROR',
      message: error.message
    };

    process.exit(1);
  }
}

main();
