'use strict';
/**
 * @owner mais_tech_excell
 * restore-manager.js - Session Restore Manager
 * v1.0.0
 *
 * Manages restoration of archived sessions.
 * Archive location: .claude/Framework/archive/sessions-{timestamp}/
 *
 * Usage:
 *   restore(sessionId)      - Restore session from archive
 *   listArchived()          - List all archived sessions
 *   getArchivePath()        - Get archive directory path
 */

const fs = require('fs');
const path = require('path');
const { ensureDir, fileExists, readJson } = require('../../shared/file-utils');
const { getProjectRoot } = require('../../shared/project-root');

const ARCHIVE_BASE_DIR = 'archive';
const ARCHIVE_PATTERN = /^sessions-(\d{8}-\d{6})$/;
const MANIFEST_FILE = 'manifest.json';

/**
 * Get archive base directory path
 *
 * @returns {string} Absolute path to archive base directory
 */
function getArchiveBasePath() {
  const frameworkRoot = path.join(getProjectRoot(), '.claude', 'Framework');
  return path.join(frameworkRoot, ARCHIVE_BASE_DIR);
}

/**
 * Get all archive directories
 *
 * @returns {Array} Array of archive directory objects { name, path, timestamp }
 */
function getArchiveDirectories() {
  const basePath = getArchiveBasePath();
  const archives = [];

  if (!fs.existsSync(basePath)) {
    return archives;
  }

  const entries = fs.readdirSync(basePath, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const match = entry.name.match(ARCHIVE_PATTERN);
    if (match) {
      archives.push({
        name: entry.name,
        path: path.join(basePath, entry.name),
        timestamp: match[1]
      });
    }
  }

  // Sort by timestamp descending (newest first)
  archives.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  return archives;
}

/**
 * Get manifest from an archive directory
 *
 * @param {string} archivePath - Path to archive directory
 * @returns {object|null} Manifest object or null if not found
 */
function getArchiveManifest(archivePath) {
  const manifestPath = path.join(archivePath, MANIFEST_FILE);

  if (!fileExists(manifestPath)) {
    return null;
  }

  try {
    return readJson(manifestPath);
  } catch (e) {
    return null;
  }
}

/**
 * List all archived sessions across all archives
 *
 * @returns {Array} Array of archived session objects
 */
function listArchived() {
  const archives = getArchiveDirectories();
  const sessions = [];

  for (const archive of archives) {
    const manifest = getArchiveManifest(archive.path);

    if (manifest && manifest.sessions) {
      for (const session of manifest.sessions) {
        sessions.push({
          ...session,
          archiveName: archive.name,
          archivePath: archive.path,
          archiveTimestamp: archive.timestamp
        });
      }
    }
  }

  // Sort by original path
  sessions.sort((a, b) => (a.originalPath || '').localeCompare(b.originalPath || ''));

  return sessions;
}

/**
 * Find a session in archives by ID
 *
 * @param {string} sessionId - Session ID (filename without extension)
 * @returns {object|null} Session object with archive info or null
 */
function findSession(sessionId) {
  const sessions = listArchived();

  for (const session of sessions) {
    if (session.sessionId === sessionId || session.originalPath?.includes(sessionId)) {
      return session;
    }
  }

  return null;
}

/**
 * Restore a session from archive
 *
 * @param {string} sessionId - Session ID to restore
 * @param {boolean} dryRun - If true, don't actually restore, just validate
 * @returns {object} Result object { success, message, restoredPath, archivePath }
 */
function restore(sessionId, dryRun = false) {
  const session = findSession(sessionId);

  if (!session) {
    return {
      success: false,
      message: `ARCHIVE-RESTORE-001: Session '${sessionId}' not found in any archive`,
      sessionId
    };
  }

  if (!session.archivePath || !session.originalPath || !session.archivedPath) {
    return {
      success: false,
      message: 'ARCHIVE-RESTORE-002: Session has incomplete archive information',
      session
    };
  }

  const sourcePath = path.join(session.archivePath, session.archivedPath);
  const targetPath = path.join(getProjectRoot(), '.claude', 'Framework', session.originalPath);

  if (!fileExists(sourcePath)) {
    return {
      success: false,
      message: `ARCHIVE-RESTORE-003: Archived file not found at ${sourcePath}`,
      sourcePath
    };
  }

  if (fileExists(targetPath)) {
    return {
      success: false,
      message: `ARCHIVE-RESTORE-004: Target file already exists at ${targetPath}`,
      targetPath
    };
  }

  if (dryRun) {
    return {
      success: true,
      message: 'DRY RUN: Would restore session',
      sessionId,
      sourcePath,
      targetPath,
      dryRun: true
    };
  }

  try {
    // Ensure target directory exists
    ensureDir(path.dirname(targetPath));

    // Copy file from archive to original location
    fs.copyFileSync(sourcePath, targetPath);

    return {
      success: true,
      message: 'Session restored successfully',
      sessionId,
      restoredPath: targetPath,
      archivePath: sourcePath
    };
  } catch (e) {
    return {
      success: false,
      message: `ARCHIVE-RESTORE-005: Failed to restore: ${e.message}`,
      error: e.message
    };
  }
}

/**
 * Get archive statistics
 *
 * @returns {object} Statistics about archives
 */
function getArchiveStats() {
  const archives = getArchiveDirectories();
  const sessions = listArchived();

  let totalSize = 0;
  const byExtension = {};

  for (const session of sessions) {
    if (session.sizeBytes) {
      totalSize += session.sizeBytes;
    }

    const ext = path.extname(session.originalPath || '').toLowerCase() || 'unknown';
    byExtension[ext] = (byExtension[ext] || 0) + 1;
  }

  return {
    archiveCount: archives.length,
    sessionCount: sessions.length,
    totalSizeBytes: totalSize,
    totalSizeKB: Math.round(totalSize / 1024),
    byExtension,
    oldestArchive: archives.length > 0 ? archives[archives.length - 1].timestamp : null,
    newestArchive: archives.length > 0 ? archives[0].timestamp : null
  };
}

module.exports = {
  getArchiveBasePath,
  getArchiveDirectories,
  getArchiveManifest,
  listArchived,
  findSession,
  restore,
  getArchiveStats
};
