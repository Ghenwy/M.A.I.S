#!/usr/bin/env node
'use strict';
/**
 * @owner mais_dev_team
 * MAIS+ Pipeline Init Script v1.0
 * P0: Initialize pipeline, detect sequence numbers, orphans
 *
 * Usage:
 *   node pipeline-init.js --help
 *   node pipeline-init.js --sequence
 *   node pipeline-init.js --list
 *   node pipeline-init.js --detect-orphans
 *   node pipeline-init.js --init --project-name "ProjectName"
 *
 * Output: JSON { success, ... }
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readJson, writeJson, ensureDir } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');
const logger = require('../../utils/logger');

const PROJECT_ROOT = getProjectRoot();
const PIPELINES_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_dev_team');
const SEQUENCE_FILE = path.join(PIPELINES_DIR, '.sequence');
const DEFAULT_SEQUENCE = { last_sequence: 0, updated: null };

/**
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    mode: null,
    projectName: null,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--help') {
      result.mode = 'help';
    } else if (arg === '--sequence') {
      result.mode = 'sequence';
    } else if (arg === '--list') {
      result.mode = 'list';
    } else if (arg === '--detect-orphans') {
      result.mode = 'detect-orphans';
    } else if (arg === '--init') {
      result.mode = 'init';
    } else if (arg === '--project-name' && args[i + 1]) {
      result.projectName = args[++i];
    } else if (arg === '--output' && args[i + 1]) {
      result.output = args[++i];
    }
  }

  return result;
}

/**
 * Load sequence
 */
function loadSequence() {
  return readJson(SEQUENCE_FILE, DEFAULT_SEQUENCE);
}

/**
 * Save sequence
 */
function saveSequence(sequence) {
  ensureDir(path.dirname(SEQUENCE_FILE));
  sequence.updated = new Date().toISOString();
  writeJson(SEQUENCE_FILE, sequence);
}

/**
 * Generate pipeline ID with format PIPE-XXXX-NNNN
 */
function generatePipelineId(projectName) {
  const sequence = loadSequence();
  sequence.last_sequence++;

  const hash = crypto
    .createHash('sha256')
    .update(projectName)
    .digest('hex')
    .substring(0, 4)
    .toUpperCase();

  const paddedSeq = String(sequence.last_sequence).padStart(4, '0');
  const pipelineId = `PIPE-${hash}-${paddedSeq}`;

  saveSequence(sequence);

  return {
    pipeline_id: pipelineId,
    hash: hash,
    sequence: sequence.last_sequence,
    project_name: projectName,
    generated_at: new Date().toISOString()
  };
}

/**
 * List all pipelines in framework directory
 */
function listPipelines() {
  ensureDir(PIPELINES_DIR);

  if (!fs.existsSync(PIPELINES_DIR)) {
    return [];
  }

  const entries = fs.readdirSync(PIPELINES_DIR);
  const pipelines = entries
    .filter(e => /^PIPE-[A-Z0-9]{4}-\d{4}$/.test(e))
    .map(id => ({
      pipeline_id: id,
      path: path.join(PIPELINES_DIR, id),
      exists: fs.existsSync(path.join(PIPELINES_DIR, id))
    }));

  return pipelines;
}

/**
 * Detect orphaned pipeline directories
 */
function detectOrphans() {
  const pipelines = listPipelines();
  const orphans = [];

  for (const pipeline of pipelines) {
    const statePath = path.join(pipeline.path, 'state.json');
    const hasState = fs.existsSync(statePath);

    if (!hasState) {
      orphans.push({
        pipeline_id: pipeline.pipeline_id,
        path: pipeline.path,
        reason: 'No state.json found'
      });
    }
  }

  return {
    total: pipelines.length,
    orphans_count: orphans.length,
    has_orphans: orphans.length > 0,
    orphans: orphans
  };
}

/**
 * Show help
 */
function showHelp() {
  return {
    message: 'MAIS+ Pipeline Initialization',
    usage: 'Usage: node pipeline-init.js [command]',
    commands: {
      '--help': 'Show this help message',
      '--sequence': 'Get current sequence info',
      '--list': 'List all pipelines',
      '--detect-orphans': 'Detect orphaned pipelines',
      '--init --project-name NAME': 'Initialize new pipeline'
    },
    output: 'json'
  };
}

/**
 * Main execution
 */
function main() {
  const args = parseArgs();

  try {
    let output = { success: true };

    switch (args.mode) {
      case 'help':
        output = { success: true, ...showHelp() };
        if (args.output === 'json') {
          console.log(JSON.stringify(output));
        } else {
          console.log('Usage: node pipeline-init.js [command]');
          console.log('Commands:');
          console.log('  --help                      Show help');
          console.log('  --sequence                  Get sequence info');
          console.log('  --list                      List pipelines');
          console.log('  --detect-orphans            Detect orphans');
          console.log('  --init --project-name NAME  Init pipeline');
        }
        break;

      case 'sequence':
        const seq = loadSequence();
        output = {
          success: true,
          last_sequence: seq.last_sequence,
          updated: seq.updated
        };
        if (args.output === 'json') {
          console.log(JSON.stringify(output));
        } else {
          logger.info(`[OK] ${JSON.stringify(output)}`);
        }
        break;

      case 'list':
        const pipelines = listPipelines();
        output = {
          success: true,
          pipelines: pipelines,
          count: pipelines.length
        };
        if (args.output === 'json') {
          console.log(JSON.stringify(output));
        } else {
          logger.info(`[OK] ${JSON.stringify(output)}`);
        }
        break;

      case 'detect-orphans':
        const orphans = detectOrphans();
        output = {
          success: true,
          ...orphans
        };
        if (args.output === 'json') {
          console.log(JSON.stringify(output));
        } else {
          logger.info(`[OK] ${JSON.stringify(output)}`);
        }
        break;

      case 'init':
        if (!args.projectName) {
          output = {
            success: false,
            error: 'MISSING-PROJECT-NAME',
            message: '--project-name argument required'
          };
          if (args.output === 'json') {
            console.log(JSON.stringify(output));
          } else {
            logger.error(`[ERROR] MISSING-PROJECT-NAME: ${output.message}`);
          }
          process.exit(1);
        }

        const result = generatePipelineId(args.projectName);
        const pipelineDir = path.join(PIPELINES_DIR, result.pipeline_id);
        ensureDir(pipelineDir);

        output = {
          success: true,
          ...result,
          path: pipelineDir
        };
        if (args.output === 'json') {
          console.log(JSON.stringify(output));
        } else {
          logger.info(`[OK] ${JSON.stringify(output)}`);
        }
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-MODE',
          message: 'Specify --help, --sequence, --list, --detect-orphans, or --init'
        };
        if (args.output === 'json') {
          console.log(JSON.stringify(output));
        } else {
          logger.error(`[ERROR] INVALID-MODE: ${output.message}`);
        }
        process.exit(1);
    }

    process.exit(output.success ? 0 : 1);
  } catch (error) {
    const output = {
      success: false,
      error: 'EXECUTION-ERROR',
      message: error.message
    };
    logger.error(JSON.stringify(output));
    process.exit(1);
  }
}

main();
