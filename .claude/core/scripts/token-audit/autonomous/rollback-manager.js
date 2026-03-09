#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * rollback-manager.js - Rollback Protection Manager
 * MAIS+ Framework v10.3.2
 *
 * Checkpoint creation, restoration, and cleanup
 * for autonomous audit operations.
 *
 * @version 1.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');
const { readJson, writeJson, ensureDir, fileExists } = require('../../shared/file-utils');
const { getProjectRoot, getClaudeRoot } = require('../../shared/project-root');

/**
 * @owner mais_tech_excell
 * Checkpoint directory configuration
 */
const CHECKPOINT_CONFIG = {
  dir: '.claude/Framework/checkpoints',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
  maxCheckpoints: 10
};

/**
 * @owner mais_tech_excell
 * Critical files to backup before actions
 */
const CRITICAL_FILES = [
  '.claude/CLAUDE.md',
  '.claude/Memory/agentMemory.json',
  '.claude/Memory/frameworkMemory.json',
  '.claude/Memory/maisMemory.json',
  '.claudeignore'
];

/**
 * @owner mais_tech_excell
 * Create checkpoint with backup of critical files
 *
 * @param {string} label - Checkpoint label/description
 * @param {Object} metadata - Additional metadata
 * @returns {Promise<Object>} Checkpoint info
 */
async function createCheckpoint(label = 'auto-checkpoint', metadata = {}) {
  const projectRoot = getProjectRoot();
  const checkpointDir = path.join(projectRoot, CHECKPOINT_CONFIG.dir);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const checkpointId = `checkpoint-${timestamp}`;
  const checkpointPath = path.join(checkpointDir, checkpointId);

  ensureDir(checkpointPath);

  console.log(`[ROLLBACK] Creating checkpoint: ${checkpointId}`);
  console.log(`[ROLLBACK] Label: ${label}`);

  const checkpoint = {
    id: checkpointId,
    label,
    created_at: new Date().toISOString(),
    metadata,
    files: {}
  };

  // Backup critical files
  for (const file of CRITICAL_FILES) {
    const filePath = path.join(projectRoot, file);
    if (fileExists(filePath)) {
      try {
        const content = fs.readFileSync(filePath, 'utf8');
        const backupPath = path.join(checkpointPath, file.replace(/\//g, '_'));

        ensureDir(path.dirname(backupPath));
        fs.writeFileSync(backupPath, content, 'utf8');

        checkpoint.files[file] = {
          backup_path: backupPath,
          size_bytes: Buffer.byteLength(content, 'utf8'),
          hash: simpleHash(content)
        };

        console.log(`[ROLLBACK] Backed up: ${file}`);
      } catch (e) {
        console.error(`[ROLLBACK] Failed to backup ${file}: ${e.message}`);
        checkpoint.files[file] = { error: e.message };
      }
    } else {
      checkpoint.files[file] = { status: 'not_found' };
    }
  }

  // Save checkpoint metadata
  const metaPath = path.join(checkpointPath, 'metadata.json');
  writeJson(metaPath, checkpoint);

  // Update checkpoint index
  await updateCheckpointIndex(checkpoint);

  console.log(`[ROLLBACK] Checkpoint created successfully`);
  return checkpoint;
}

/**
 * @owner mais_tech_excell
 * Restore checkpoint from backup
 *
 * @param {string} checkpointId - Checkpoint ID to restore
 * @param {Object} options - Restore options
 * @returns {Promise<Object>} Restore result
 */
async function restoreCheckpoint(checkpointId, options = {}) {
  const projectRoot = getProjectRoot();
  const checkpointPath = path.join(projectRoot, CHECKPOINT_CONFIG.dir, checkpointId);
  const metaPath = path.join(checkpointPath, 'metadata.json');

  if (!fileExists(metaPath)) {
    throw new Error(`CHECKPOINT-NOT-FOUND: ${checkpointId}`);
  }

  const checkpoint = readJson(metaPath);
  const dryRun = options.dryRun || false;

  console.log(`[ROLLBACK] Restoring checkpoint: ${checkpointId}`);
  console.log(`[ROLLBACK] Created: ${checkpoint.created_at}`);
  console.log(`[ROLLBACK] Mode: ${dryRun ? 'DRY-RUN' : 'LIVE'}`);

  const result = {
    checkpoint_id: checkpointId,
    restored_files: [],
    failed_files: [],
    dry_run: dryRun
  };

  // Restore each file
  for (const [file, fileInfo] of Object.entries(checkpoint.files)) {
    if (fileInfo.error || fileInfo.status === 'not_found') {
      console.log(`[ROLLBACK] Skipping ${file}: ${fileInfo.status || fileInfo.error}`);
      continue;
    }

    const backupPath = fileInfo.backup_path;
    if (!fileExists(backupPath)) {
      console.error(`[ROLLBACK] Backup missing: ${backupPath}`);
      result.failed_files.push({ file, reason: 'backup_missing' });
      continue;
    }

    try {
      const content = fs.readFileSync(backupPath, 'utf8');
      const filePath = path.join(projectRoot, file);

      if (dryRun) {
        console.log(`[ROLLBACK] [DRY-RUN] Would restore: ${file}`);
        result.restored_files.push({ file, size: fileInfo.size_bytes });
      } else {
        ensureDir(path.dirname(filePath));
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`[ROLLBACK] Restored: ${file}`);
        result.restored_files.push({ file, size: fileInfo.size_bytes });
      }
    } catch (e) {
      console.error(`[ROLLBACK] Failed to restore ${file}: ${e.message}`);
      result.failed_files.push({ file, reason: e.message });
    }
  }

  console.log(`[ROLLBACK] Restore complete: ${result.restored_files.length} files`);
  return result;
}

/**
 * @owner mais_tech_excell
 * List all available checkpoints
 *
 * @param {Object} options - List options
 * @returns {Promise<Array>} Array of checkpoints
 */
async function listCheckpoints(options = {}) {
  const projectRoot = getProjectRoot();
  const checkpointDir = path.join(projectRoot, CHECKPOINT_CONFIG.dir);

  if (!fileExists(checkpointDir)) {
    return [];
  }

  const indexPath = path.join(checkpointDir, 'index.json');
  const index = fileExists(indexPath) ? readJson(indexPath) : { checkpoints: [] };

  // Sort by creation date (newest first)
  const sorted = index.checkpoints.sort((a, b) =>
    new Date(b.created_at) - new Date(a.created_at)
  );

  // Apply filters
  let filtered = sorted;
  if (options.limit) {
    filtered = filtered.slice(0, options.limit);
  }

  return filtered;
}

/**
 * @owner mais_tech_excell
 * Delete checkpoint
 *
 * @param {string} checkpointId - Checkpoint ID to delete
 * @returns {Promise<boolean>} True if deleted
 */
async function deleteCheckpoint(checkpointId) {
  const projectRoot = getProjectRoot();
  const checkpointPath = path.join(projectRoot, CHECKPOINT_CONFIG.dir, checkpointId);

  if (!fileExists(checkpointPath)) {
    return false;
  }

  try {
    fs.rmSync(checkpointPath, { recursive: true, force: true });

    // Update index
    await updateCheckpointIndex({ id: checkpointId, deleted: true });

    console.log(`[ROLLBACK] Deleted checkpoint: ${checkpointId}`);
    return true;
  } catch (e) {
    console.error(`[ROLLBACK] Failed to delete checkpoint: ${e.message}`);
    return false;
  }
}

/**
 * @owner mais_tech_excell
 * Cleanup old checkpoints
 *
 * @param {Object} options - Cleanup options
 * @returns {Promise<Object>} Cleanup result
 */
async function cleanupCheckpoints(options = {}) {
  const maxAge = options.maxAge || CHECKPOINT_CONFIG.maxAge;
  const maxCheckpoints = options.maxCheckpoints || CHECKPOINT_CONFIG.maxCheckpoints;
  const dryRun = options.dryRun || false;

  console.log(`[ROLLBACK] Cleanup: maxAge=${maxAge}ms, maxCheckpoints=${maxCheckpoints}`);
  console.log(`[ROLLBACK] Mode: ${dryRun ? 'DRY-RUN' : 'LIVE'}`);

  const checkpoints = await listCheckpoints();
  const now = Date.now();
  const toDelete = [];

  // Mark checkpoints for deletion
  for (const checkpoint of checkpoints) {
    const age = now - new Date(checkpoint.created_at).getTime();

    // Delete if too old
    if (age > maxAge) {
      toDelete.push({ id: checkpoint.id, reason: 'old', age_days: Math.round(age / (24 * 60 * 60 * 1000)) });
      continue;
    }

    // Delete if over limit (keep newest)
    if (toDelete.length < (checkpoints.length - maxCheckpoints)) {
      toDelete.push({ id: checkpoint.id, reason: 'excess', age_days: Math.round(age / (24 * 60 * 60 * 1000)) });
    }
  }

  console.log(`[ROLLBACK] Found ${toDelete.length} checkpoints to delete`);

  const result = {
    deleted: [],
    failed: [],
    dry_run: dryRun
  };

  for (const { id, reason, age_days } of toDelete) {
    if (dryRun) {
      console.log(`[ROLLBACK] [DRY-RUN] Would delete: ${id} (${reason}, ${age_days}d old)`);
      result.deleted.push({ id, reason, age_days });
    } else {
      const success = await deleteCheckpoint(id);
      if (success) {
        result.deleted.push({ id, reason, age_days });
      } else {
        result.failed.push({ id, reason });
      }
    }
  }

  console.log(`[ROLLBACK] Cleanup complete: ${result.deleted.length} deleted, ${result.failed.length} failed`);
  return result;
}

/**
 * @owner mais_tech_excell
 * Update checkpoint index
 *
 * @param {Object} checkpoint - Checkpoint to add or remove
 * @returns {Promise<void>}
 */
async function updateCheckpointIndex(checkpoint) {
  const projectRoot = getProjectRoot();
  const checkpointDir = path.join(projectRoot, CHECKPOINT_CONFIG.dir);
  const indexPath = path.join(checkpointDir, 'index.json');

  ensureDir(checkpointDir);

  let index = { checkpoints: [], last_updated: null };
  if (fileExists(indexPath)) {
    index = readJson(indexPath);
  }

  if (checkpoint.deleted) {
    // Remove from index
    index.checkpoints = index.checkpoints.filter(c => c.id !== checkpoint.id);
  } else {
    // Add to index
    const summary = {
      id: checkpoint.id,
      label: checkpoint.label,
      created_at: checkpoint.created_at,
      files_count: Object.keys(checkpoint.files).length
    };
    index.checkpoints.push(summary);
  }

  // Keep only latest maxCheckpoints
  index.checkpoints = index.checkpoints
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, CHECKPOINT_CONFIG.maxCheckpoints + 10); // Allow some overflow

  index.last_updated = new Date().toISOString();
  writeJson(indexPath, index);
}

/**
 * @owner mais_tech_excell
 * Simple hash function for file verification
 *
 * @param {string} content - File content
 * @returns {string} Hash string
 */
function simpleHash(content) {
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(16);
}

/**
 * @owner mais_tech_excell
 * CLI entry point
 */
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || args.includes('--help') || args.includes('-h')) {
    console.log(`
MAIS+ Rollback Manager v1.0.0

Usage:
  node rollback-manager.js <command> [OPTIONS]

Commands:
  create [label]       Create checkpoint
  restore <id>         Restore checkpoint
  list                 List all checkpoints
  cleanup              Cleanup old checkpoints
  delete <id>          Delete checkpoint

Options:
  --dry-run            Simulate without changes
  --max-age <MS>       Max age for cleanup (default: 604800000 = 7 days)
  --max <N>            Max checkpoints to keep (default: 10)
  --limit <N>          Limit list output (default: all)
  --help, -h           Show this help

Examples:
  node rollback-manager.js create "Before cleanup"
  node rollback-manager.js list
  node rollback-manager.js restore checkpoint-2026-03-09T12-00-00-000Z
  node rollback-manager.js cleanup --dry-run
`);
    process.exit(0);
  }

  try {
    switch (command) {
      case 'create': {
        const label = args[1] || 'auto-checkpoint';
        const checkpoint = await createCheckpoint(label);
        console.log(JSON.stringify(checkpoint, null, 2));
        break;
      }

      case 'restore': {
        const checkpointId = args[1];
        if (!checkpointId) {
          throw new Error('checkpoint ID required');
        }
        const dryRun = args.includes('--dry-run');
        const result = await restoreCheckpoint(checkpointId, { dryRun });
        console.log(JSON.stringify(result, null, 2));
        break;
      }

      case 'list': {
        const limit = (() => {
          const idx = args.indexOf('--limit');
          return idx >= 0 ? parseInt(args[idx + 1], 10) : null;
        })();
        const checkpoints = await listCheckpoints({ limit });
        console.log(JSON.stringify(checkpoints, null, 2));
        break;
      }

      case 'cleanup': {
        const dryRun = args.includes('--dry-run');
        const maxAge = (() => {
          const idx = args.indexOf('--max-age');
          return idx >= 0 ? parseInt(args[idx + 1], 10) : CHECKPOINT_CONFIG.maxAge;
        })();
        const max = (() => {
          const idx = args.indexOf('--max');
          return idx >= 0 ? parseInt(args[idx + 1], 10) : CHECKPOINT_CONFIG.maxCheckpoints;
        })();
        const result = await cleanupCheckpoints({ maxAge, maxCheckpoints: max, dryRun });
        console.log(JSON.stringify(result, null, 2));
        break;
      }

      case 'delete': {
        const checkpointId = args[1];
        if (!checkpointId) {
          throw new Error('checkpoint ID required');
        }
        const success = await deleteCheckpoint(checkpointId);
        console.log(success ? 'Deleted' : 'Not found');
        break;
      }

      default:
        throw new Error(`Unknown command: ${command}`);
    }

    process.exit(0);

  } catch (e) {
    console.error(`Error: ${e.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  createCheckpoint,
  restoreCheckpoint,
  listCheckpoints,
  deleteCheckpoint,
  cleanupCheckpoints,
  CHECKPOINT_CONFIG,
  CRITICAL_FILES
};
