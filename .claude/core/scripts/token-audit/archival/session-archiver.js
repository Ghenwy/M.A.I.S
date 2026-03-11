'use strict';
/**
 * @owner mais_tech_excell
 * session-archiver.js - Main Session Archiver Orchestrator
 * v1.0.0
 *
 * Orchestrates session archival operations with policy-based selection.
 * Part of the Smart Session Archival System.
 *
 * Usage:
 *   archive('balanced')        - Archive sessions using balanced policy
 *   preview('conservative')    - Preview what would be archived
 *   getArchiveReport()         - Get archival statistics
 */

const fs = require('fs');
const path = require('path');
const { ensureDir, fileExists, readFile } = require('../../shared/file-utils');
const { getProjectRoot, getFrameworkRoot } = require('../../shared/project-root');
const { categorize, getCategoryColor, getCategoryAction } = require('./age-categorizer');
const { shouldArchive, getPolicyConfig, calculateArchiveStats } = require('./retention-policy');

/**
 * Get file age in days
 */
function getFileAge(filePath) {
  try {
    const stats = fs.statSync(filePath);
    const now = Date.now();
    const mtime = stats.mtimeMs;
    return Math.floor((now - mtime) / (1000 * 60 * 60 * 24));
  } catch (e) {
    return -1;
  }
}

const ARCHIVE_BASE_DIR = path.join('.claude', 'Framework', 'archive');
const SESSION_PATTERNS = [
  'Framework/agents/**/session-*.md',
  'Framework/commands/**/session-*.md',
  'Framework/reports/**/session-*.json'
];

/**
 * Scan for session files matching patterns
 *
 * @returns {Array} Array of file objects with path, age_days, category
 */
function scanSessionFiles() {
  const frameworkRoot = getFrameworkRoot();
  const sessionFiles = [];
  const scanDirs = ['agents', 'commands', 'reports'];

  for (const dir of scanDirs) {
    const dirPath = path.join(frameworkRoot, dir);
    if (!fs.existsSync(dirPath)) continue;

    try {
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        if (!entry.isDirectory()) continue;

        const subDir = path.join(dirPath, entry.name);
        const subEntries = fs.readdirSync(subDir);

        for (const file of subEntries) {
          if (file.startsWith('session-') && (file.endsWith('.md') || file.endsWith('.json'))) {
            const filePath = path.join(subDir, file);
            const age = getFileAge(filePath);
            const relativePath = path.relative(frameworkRoot, filePath);
            const stats = fs.statSync(filePath);

            if (age >= 0) {
              const category = categorize(age);
              sessionFiles.push({
                path: relativePath,
                absolutePath: filePath,
                age_days: age,
                category: category,
                color: getCategoryColor(category),
                action: getCategoryAction(category),
                sizeBytes: stats.size
              });
            }
          }
        }
      }
    } catch (e) {
      // Directory access error - skip
    }
  }

  return sessionFiles;
}

/**
 * Generate archive directory name with timestamp
 *
 * @returns {string} Archive directory name (sessions-YYYYMMDD-HHMMSS)
 */
function generateArchiveName() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  return `sessions-${year}${month}${day}-${hours}${minutes}${seconds}`;
}

/**
 * Archive a single session file
 *
 * @param {object} sessionFile - Session file object
 * @param {string} archiveDir - Archive directory path
 * @param {boolean} dryRun - If true, don't actually move files
 * @returns {object} Result object { success, message, archivedPath }
 */
function archiveSessionFile(sessionFile, archiveDir, dryRun = false) {
  if (!sessionFile.absolutePath || !sessionFile.path) {
    return {
      success: false,
      message: 'ARCHIVE-002: Invalid session file object',
      sessionFile
    };
  }

  const sourcePath = sessionFile.absolutePath;
  const filename = path.basename(sourcePath);
  const targetPath = path.join(archiveDir, filename);

  if (dryRun) {
    return {
      success: true,
      message: 'DRY RUN: Would archive file',
      originalPath: sessionFile.path,
      archivedPath: filename,
      sizeBytes: sessionFile.sizeBytes,
      dryRun: true
    };
  }

  try {
    // Move file to archive
    fs.renameSync(sourcePath, targetPath);

    return {
      success: true,
      message: 'File archived successfully',
      originalPath: sessionFile.path,
      archivedPath: filename,
      sizeBytes: sessionFile.sizeBytes
    };
  } catch (e) {
    return {
      success: false,
      message: `ARCHIVE-003: Failed to archive: ${e.message}`,
      error: e.message,
      sourcePath
    };
  }
}

/**
 * Write manifest file for archive
 *
 * @param {string} archiveDir - Archive directory path
 * @param {Array} archivedSessions - Array of archived session objects
 * @param {string} policy - Policy name used
 * @returns {boolean} True if manifest written successfully
 */
function writeManifest(archiveDir, archivedSessions, policy) {
  const manifestPath = path.join(archiveDir, 'manifest.json');

  const manifest = {
    archiveTimestamp: new Date().toISOString(),
    archiveName: path.basename(archiveDir),
    policy: policy,
    policyConfig: getPolicyConfig(policy),
    sessionsArchived: archivedSessions.length,
    totalSizeBytes: archivedSessions.reduce((sum, s) => sum + (s.sizeBytes || 0), 0),
    sessions: archivedSessions.map(s => ({
      sessionId: path.basename(s.originalPath || s.path),
      originalPath: s.originalPath || s.path,
      archivedPath: s.archivedPath,
      age_days: s.age_days,
      category: s.category,
      sizeBytes: s.sizeBytes
    }))
  };

  try {
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Preview archival operation without executing
 *
 * @param {string} policy - Policy name (conservative, balanced, aggressive)
 * @returns {object} Preview report with files to archive and statistics
 */
function preview(policy = 'balanced') {
  const allSessions = scanSessionFiles();
  const policyConfig = getPolicyConfig(policy);

  const toArchive = allSessions.filter(session => shouldArchive(session, policy));
  const toKeep = allSessions.filter(session => !shouldArchive(session, policy));

  const stats = calculateArchiveStats(allSessions, policy);

  const byCategory = {};
  for (const session of toArchive) {
    byCategory[session.category] = (byCategory[session.category] || 0) + 1;
  }

  return {
    policy: policy,
    policyConfig: policyConfig,
    preview: true,
    stats: stats,
    toArchive: toArchive.map(s => ({
      path: s.path,
      age_days: s.age_days,
      category: s.category,
      color: s.color,
      action: s.action,
      sizeBytes: s.sizeBytes
    })),
    toKeepCount: toKeep.length,
    byCategory: byCategory,
    estimatedSpaceSaved: `${Math.round((stats.toArchive * 50) / 1024)}KB (estimated)`
  };
}

/**
 * Execute archival operation
 *
 * @param {string} policy - Policy name (conservative, balanced, aggressive)
 * @param {boolean} dryRun - If true, preview only without executing
 * @returns {object} Archive result report
 */
function archive(policy = 'balanced', dryRun = false) {
  const projectRoot = getProjectRoot();
  const allSessions = scanSessionFiles();
  const policyConfig = getPolicyConfig(policy);

  const toArchive = allSessions.filter(session => shouldArchive(session, policy));
  const toKeep = allSessions.filter(session => !shouldArchive(session, policy));

  if (toArchive.length === 0) {
    return {
      success: true,
      message: 'No sessions to archive based on policy',
      policy: policy,
      policyConfig: policyConfig,
      archivedCount: 0,
      keptCount: allSessions.length,
      dryRun: dryRun
    };
  }

  const archiveName = generateArchiveName();
  const archiveDir = path.join(projectRoot, ARCHIVE_BASE_DIR, archiveName);

  if (!dryRun) {
    ensureDir(archiveDir);
  }

  const archivedSessions = [];
  const failedSessions = [];
  let totalSizeBytes = 0;

  for (const session of toArchive) {
    const result = archiveSessionFile(session, archiveDir, dryRun);

    if (result.success) {
      archivedSessions.push(result);
      totalSizeBytes += session.sizeBytes || 0;
    } else {
      failedSessions.push({
        session: session,
        error: result.message
      });
    }
  }

  // Write manifest (skip in dry run)
  let manifestWritten = false;
  if (!dryRun && archivedSessions.length > 0) {
    manifestWritten = writeManifest(archiveDir, archivedSessions, policy);
  }

  const byCategory = {};
  for (const session of archivedSessions) {
    const category = session.category || categorize(session.age_days);
    byCategory[category] = (byCategory[category] || 0) + 1;
  }

  return {
    success: failedSessions.length === 0,
    message: dryRun
      ? `DRY RUN: Would archive ${archivedSessions.length} sessions`
      : `Archived ${archivedSessions.length} sessions to ${archiveName}`,
    policy: policy,
    policyConfig: policyConfig,
    archiveDirectory: archiveName,
    archivePath: archiveDir,
    dryRun: dryRun,
    archivedCount: archivedSessions.length,
    keptCount: toKeep.length,
    failedCount: failedSessions.length,
    totalSizeBytes: totalSizeBytes,
    totalSizeKB: Math.round(totalSizeBytes / 1024),
    byCategory: byCategory,
    manifestWritten: manifestWritten,
    archivedSessions: archivedSessions.map(s => ({
      sessionId: path.basename(s.originalPath || s.path),
      originalPath: s.originalPath || s.path,
      archivedPath: s.archivedPath,
      age_days: s.age_days,
      category: s.category,
      sizeBytes: s.sizeBytes
    })),
    failedSessions: failedSessions
  };
}

/**
 * Get archival report summary
 *
 * @returns {object} Summary of archival system status
 */
function getArchiveReport() {
  const allSessions = scanSessionFiles();
  const byCategory = {};

  for (const session of allSessions) {
    byCategory[session.category] = (byCategory[session.category] || 0) + 1;
  }

  const conservativeStats = calculateArchiveStats(allSessions, 'conservative');
  const balancedStats = calculateArchiveStats(allSessions, 'balanced');
  const aggressiveStats = calculateArchiveStats(allSessions, 'aggressive');

  return {
    totalSessions: allSessions.length,
    byCategory: byCategory,
    recommendations: {
      conservative: {
        wouldArchive: conservativeStats.toArchive,
        percentage: conservativeStats.percentage
      },
      balanced: {
        wouldArchive: balancedStats.toArchive,
        percentage: balancedStats.percentage
      },
      aggressive: {
        wouldArchive: aggressiveStats.toArchive,
        percentage: aggressiveStats.percentage
      }
    },
    recommended: {
      policy: 'balanced',
      reason: 'Balanced policy archives sessions > 30 days old, preserving recent context'
    }
  };
}

module.exports = {
  scanSessionFiles,
  generateArchiveName,
  archiveSessionFile,
  writeManifest,
  preview,
  archive,
  getArchiveReport
};
