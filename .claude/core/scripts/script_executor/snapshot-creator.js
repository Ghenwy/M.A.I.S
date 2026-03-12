#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Framework - Snapshot Creator Script
 *
 * Deterministic snapshot creation for mais_executor E4.
 * Creates atomic snapshot files after each subphase completion.
 *
 * @created 2026-02-20
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const { readJson, writeJson } = require('../shared/file-utils');
const { writeVersionedJsonFile } = require('../shared/versioned-persistence');

// Import shared utilities
const { getProjectRoot } = require('../shared/project-root');

// Project root detection (using centralized resolver)
const PROJECT_ROOT = getProjectRoot();

/**
 * @owner mais_ops_docs_one
 * Extract phase from subphase ID
 * @param {string} subphaseId - Subphase ID (e.g., SP-CORE-01)
 * @returns {string} Phase name
 */
function extractPhase(subphaseId) {
  const match = subphaseId.match(/^SP-([A-Z]+)-\d+$/);
  return match ? match[1].toLowerCase() : 'unknown';
}

/**
 * @owner mais_ops_docs_one
 * Create snapshot for completed subphase
 * @param {Object} options - Snapshot options
 * @param {string} options.projectId - Project identifier
 * @param {string} options.subphaseId - Subphase ID (SP-PHASE-NN)
 * @param {string} options.agent - Agent that executed subphase
 * @param {number} options.durationSeconds - Execution duration in seconds
 * @param {string} options.result - Execution result (SUCCESS/FAILED)
 * @param {Array<string>} [options.dodVerified] - List of verified DoD items
 * @param {Array<string>} [options.dodMissing] - List of missing DoD items
 * @param {Array<string>} [options.evidencePaths] - Paths to evidence files
 * @param {Array<string>} [options.filesModified] - List of modified files
 * @param {Array<string>} [options.testsAffected] - List of affected tests
 * @param {string} [options.notes] - Additional notes
 * @returns {Object} Creation result
 */
function createSnapshot(options) {
  const {
    projectId,
    subphaseId,
    agent,
    durationSeconds,
    result,
    dodVerified = [],
    dodMissing = [],
    evidencePaths = [],
    filesModified = [],
    testsAffected = [],
    notes = ''
  } = options;

  // Validate required fields
  if (!projectId) {
    return { success: false, error: 'MISSING_PROJECT_ID', message: 'projectId is required' };
  }
  if (!subphaseId) {
    return { success: false, error: 'MISSING_SUBPHASE_ID', message: 'subphaseId is required' };
  }
  if (!agent) {
    return { success: false, error: 'MISSING_AGENT', message: 'agent is required' };
  }

  // Validate subphase ID format
  if (!/^SP-[A-Z]+-\d{2}$/.test(subphaseId)) {
    return {
      success: false,
      error: 'INVALID_SUBPHASE_ID',
      message: `Invalid subphase ID format: ${subphaseId}. Expected: SP-PHASE-NN`
    };
  }

  // Determine snapshot directory
  const snapshotsDir = path.join(
    PROJECT_ROOT,
    '.claude/Framework/commands/mais_executor/snapshots',
    projectId
  );

  // Ensure directory exists
  if (!fs.existsSync(snapshotsDir)) {
    fs.mkdirSync(snapshotsDir, { recursive: true });
  }

  // Build snapshot object
  const timestamp = new Date().toISOString();
  const snapshot = {
    subphase_id: subphaseId,
    timestamp: timestamp,
    phase: extractPhase(subphaseId),
    agent: agent,
    duration_seconds: durationSeconds || 0,
    result: result || 'SUCCESS',
    dod_verified: dodVerified,
    dod_missing: dodMissing,
    evidence_paths: evidencePaths.map(p => p.replace(/\\/g, '/')),
    files_modified: filesModified.map(p => p.replace(/\\/g, '/')),
    tests_affected: testsAffected,
    notes: notes,
    dod_complete: dodMissing.length === 0
  };

  // Write snapshot file
  const snapshotPath = path.join(snapshotsDir, `${subphaseId}.json`);

  try {
    writeVersionedJsonFile(snapshotPath, snapshot, {
      schema: 'executor-snapshot.v1',
      producer: 'snapshot-creator'
    });
  } catch (e) {
    return {
      success: false,
      error: 'SNAPSHOT-WRITE-FAILED',
      message: `Cannot write snapshot file: ${e.message}`
    };
  }

  // Update progress file with snapshot reference
  const progressPath = path.join(
    PROJECT_ROOT,
    '.claude/Framework/commands/mais_executor/progress_executor.json'
  );

  if (fs.existsSync(progressPath)) {
    try {
      const progress = readJson(progressPath);

      // Add snapshot reference
      if (!progress.snapshots) {
        progress.snapshots = [];
      }

      // Check for existing snapshot entry
      const existingIndex = progress.snapshots.findIndex(s => s.subphase_id === subphaseId);
      const snapshotRef = {
        schema: 'progress-snapshot-ref.v1',
        version: 'v1',
        subphase_id: subphaseId,
        timestamp: timestamp,
        snapshot_path: path.relative(PROJECT_ROOT, snapshotPath).replace(/\\/g, '/')
      };

      if (existingIndex >= 0) {
        progress.snapshots[existingIndex] = snapshotRef;
      } else {
        progress.snapshots.push(snapshotRef);
      }
      writeJson(progressPath, progress, true);
    } catch (e) {
      // Non-fatal: snapshot created but progress not updated
      console.error(`Warning: Could not update progress file: ${e.message}`);
    }
  }

  return {
    success: true,
    snapshot_path: path.relative(PROJECT_ROOT, snapshotPath).replace(/\\/g, '/'),
    subphase_id: subphaseId,
    timestamp: timestamp,
    dod_complete: snapshot.dod_complete
  };
}

/**
 * @owner mais_ops_docs_one
 * Read existing snapshot
 * @param {string} projectId - Project identifier
 * @param {string} subphaseId - Subphase ID
 * @returns {Object} Snapshot content or error
 */
function readSnapshot(projectId, subphaseId) {
  const snapshotPath = path.join(
    PROJECT_ROOT,
    '.claude/Framework/commands/mais_executor/snapshots',
    projectId,
    `${subphaseId}.json`
  );

  if (!fs.existsSync(snapshotPath)) {
    return {
      success: false,
      error: 'SNAPSHOT-NOT-FOUND',
      message: `Snapshot not found: ${subphaseId}`
    };
  }

  try {
    const snapshot = readJson(snapshotPath);
    return {
      success: true,
      snapshot: snapshot,
      snapshot_path: path.relative(PROJECT_ROOT, snapshotPath).replace(/\\/g, '/')
    };
  } catch (e) {
    return {
      success: false,
      error: 'SNAPSHOT-CORRUPT',
      message: `Cannot parse snapshot: ${e.message}`
    };
  }
}

/**
 * @owner mais_ops_docs_one
 * List all snapshots for a project
 * @param {string} projectId - Project identifier
 * @returns {Object} List of snapshots
 */
function listSnapshots(projectId) {
  const snapshotsDir = path.join(
    PROJECT_ROOT,
    '.claude/Framework/commands/mais_executor/snapshots',
    projectId
  );

  if (!fs.existsSync(snapshotsDir)) {
    return {
      success: true,
      project_id: projectId,
      snapshots: [],
      count: 0
    };
  }

  const files = fs.readdirSync(snapshotsDir)
    .filter(f => f.endsWith('.json') && f.startsWith('SP-'));

  const snapshots = files.map(file => {
    try {
      const content = readJson(path.join(snapshotsDir, file));
      return {
        subphase_id: content.subphase_id,
        timestamp: content.timestamp,
        result: content.result,
        agent: content.agent,
        duration_seconds: content.duration_seconds
      };
    } catch (e) {
      return {
        subphase_id: file.replace('.json', ''),
        error: 'CORRUPT'
      };
    }
  });

  return {
    success: true,
    project_id: projectId,
    snapshots: snapshots,
    count: snapshots.length
  };
}

// CLI Interface
function printUsage() {
  console.log(`
MAIS+ Snapshot Creator - Create and manage execution snapshots

Usage:
  node snapshot-creator.js --create --project-id <id> --subphase-id <id> --agent <agent> [options]
  node snapshot-creator.js --read --project-id <id> --subphase-id <id>
  node snapshot-creator.js --list --project-id <id>

Commands:
  --create        Create new snapshot
  --read          Read existing snapshot
  --list          List all snapshots for project

Options for --create:
  --project-id        Project identifier (required)
  --subphase-id       Subphase ID SP-PHASE-NN (required)
  --agent             Executing agent name (required)
  --duration          Duration in seconds
  --result            SUCCESS or FAILED (default: SUCCESS)
  --dod-verified      Comma-separated list of verified DoD items
  --dod-missing       Comma-separated list of missing DoD items
  --evidence          Comma-separated list of evidence paths
  --files             Comma-separated list of modified files
  --tests             Comma-separated list of affected tests
  --notes             Additional notes

Exit Codes:
  0 - Success
  1 - Error (see error code in output)
`);
}

function parseArgs(args) {
  const { parseCliArgs } = require('../shared/arg-parser');

  const ARG_DEFS = [
    { flag: '--create', type: 'boolean', default: false },
    { flag: '--read', type: 'boolean', default: false },
    { flag: '--list', type: 'boolean', default: false },
    { flag: '--help', aliases: ['-h'], type: 'boolean', default: false },
    { flag: '--project-id', type: 'string', default: null },
    { flag: '--subphase-id', type: 'string', default: null },
    { flag: '--agent', type: 'string', default: null },
    { flag: '--duration', type: 'number', default: 0 },
    { flag: '--result', type: 'string', default: 'SUCCESS' },
    { flag: '--dod-verified', type: 'string', default: '' },
    { flag: '--dod-missing', type: 'string', default: '' },
    { flag: '--evidence', type: 'string', default: '' },
    { flag: '--files', type: 'string', default: '' },
    { flag: '--tests', type: 'string', default: '' },
    { flag: '--notes', type: 'string', default: '' },
    { flag: '--output', type: 'string', default: 'json' }
  ];

  const parsed = parseCliArgs(ARG_DEFS, args);

  let command = null;
  if (parsed.create) command = 'create';
  else if (parsed.read) command = 'read';
  else if (parsed.list) command = 'list';
  else if (parsed.help) command = 'help';

  return {
    command,
    projectId: parsed['project-id'],
    subphaseId: parsed['subphase-id'],
    agent: parsed.agent,
    durationSeconds: parsed.duration,
    result: parsed.result,
    dodVerified: (parsed['dod-verified'] || '').split(',').filter(Boolean),
    dodMissing: (parsed['dod-missing'] || '').split(',').filter(Boolean),
    evidencePaths: (parsed.evidence || '').split(',').filter(Boolean),
    filesModified: (parsed.files || '').split(',').filter(Boolean),
    testsAffected: (parsed.tests || '').split(',').filter(Boolean),
    notes: parsed.notes,
    output: parsed.output
  };
}

// Main CLI
if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  let result;

  switch (args.command) {
    case 'help':
      printUsage();
      process.exit(0);

    case 'create':
      result = createSnapshot({
        projectId: args.projectId,
        subphaseId: args.subphaseId,
        agent: args.agent,
        durationSeconds: args.durationSeconds,
        result: args.result,
        dodVerified: args.dodVerified,
        dodMissing: args.dodMissing,
        evidencePaths: args.evidencePaths,
        filesModified: args.filesModified,
        testsAffected: args.testsAffected,
        notes: args.notes
      });
      break;

    case 'read':
      result = readSnapshot(args.projectId, args.subphaseId);
      break;

    case 'list':
      result = listSnapshots(args.projectId);
      break;

    default:
      result = { success: false, error: 'NO_COMMAND', message: 'Specify --create, --read, or --list' };
  }

  if (args.output === 'json') {
    console.log(JSON.stringify(result));
  } else {
    if (result.success === false) {
      console.error(`[ERROR] ${result.error}: ${result.message || ''}`);
    } else if (args.command === 'list') {
      console.log(`[OK] Snapshots for ${args.projectId}: ${result.count} total`);
      result.snapshots.forEach(s => {
        console.log(`  ${s.subphase_id}: ${s.result} (${s.duration_seconds}s)`);
      });
    } else {
      console.log(`[OK] Snapshot created: ${result.snapshot_path}`);
    }
  }

  process.exit(result.success === false ? 1 : 0);
}

module.exports = {
  createSnapshot,
  readSnapshot,
  listSnapshots,
  extractPhase
};
