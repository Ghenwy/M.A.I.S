'use strict';
/**
 * @owner mais_tech_excell
 * project-root.js - Canonical Project Root Resolver
 * MAIS+ Framework v10.3.2
 *
 * Purpose: Provides a single source of truth for project root resolution.
 * Prevents writes outside repository boundaries.
 *
 * Usage:
 *   const { getProjectRoot, getFrameworkRoot } = require('./project-root');
 *   const root = getProjectRoot(); // C:\Proyectos\Mais+Framework
 *   const framework = getFrameworkRoot(); // .claude/Framework
 *
 * Created: 2026-02-24
 * Fixes: S-001 - Project Root Resolution Drift
 */

const fs = require('fs');
const path = require('path');

// Cache to avoid repeated filesystem lookups
let cachedRoot = null;
let cachedFramework = null;

/**
 * @owner mais_tech_excell
 * Marker files/directories that identify the repository root.
 * Order matters: first match wins.
 */
const ROOT_MARKERS = ['.claude/CLAUDE.md', '.git', '.gitignore'];

/**
 * @owner mais_tech_excell
 * Search upward from startDir to find repository root.
 * @param {string} startDir - Directory to start search from (default: process.cwd())
 * @returns {string} Absolute path to repository root
 * @throws {Error} If root cannot be found
 */
function findRoot(startDir) {
  let current = startDir || process.cwd();
  const root = path.parse(current).root;

  while (current !== root) {
    for (const marker of ROOT_MARKERS) {
      const markerPath = path.join(current, marker);
      if (fs.existsSync(markerPath)) {
        return current;
      }
    }
    current = path.dirname(current);
  }

  throw new Error(
    'PROJECT_ROOT_NOT_FOUND: Could not locate repository root. ' +
    'Ensure you are running from within the MAIS+ Framework repository.'
  );
}

/**
 * @owner mais_tech_excell
 * Get the cached project root, or find it if not cached.
 * Uses __dirname as starting point for reliable resolution.
 * @returns {string} Absolute path to repository root
 */
function getProjectRoot() {
  if (!cachedRoot) {
    // Start from this script's location and search upward
    cachedRoot = findRoot(__dirname);
  }
  return cachedRoot;
}

/**
 * @owner mais_tech_excell
 * Get the Framework root directory (.claude/Framework).
 * @returns {string} Absolute path to .claude/Framework
 */
function getFrameworkRoot() {
  if (!cachedFramework) {
    cachedFramework = path.join(getProjectRoot(), '.claude', 'Framework');
  }
  return cachedFramework;
}

/**
 * @owner mais_tech_excell
 * Get the .claude root directory.
 * @returns {string} Absolute path to .claude
 */
function getClaudeRoot() {
  return path.join(getProjectRoot(), '.claude');
}

/**
 * @owner mais_tech_excell
 * Clear the cache (useful for testing).
 */
function clearCache() {
  cachedRoot = null;
  cachedFramework = null;
}

/**
 * @owner mais_tech_excell
 * Verify a path is inside the repository.
 * @param {string} targetPath - Path to verify
 * @returns {boolean} True if path is inside repo
 */
function isInsideRepo(targetPath) {
  const root = getProjectRoot();
  const resolved = path.resolve(targetPath);
  return resolved.startsWith(root);
}

/**
 * @owner mais_tech_excell
 * Safely join a path to project root.
 * Throws if resulting path would be outside repo.
 * @param {string} relativePath - Path relative to project root
 * @returns {string} Absolute path inside repo
 * @throws {Error} If path would escape repo
 */
function safeJoin(relativePath) {
  const root = getProjectRoot();
  const resolved = path.resolve(root, relativePath);

  if (!resolved.startsWith(root)) {
    throw new Error(
      `PATH_ESCAPE_ATTEMPT: Path "${relativePath}" would resolve outside repository. ` +
      `Resolved to: ${resolved}, Root: ${root}`
    );
  }

  return resolved;
}

module.exports = {
  findRoot,
  getProjectRoot,
  getFrameworkRoot,
  getClaudeRoot,
  clearCache,
  isInsideRepo,
  safeJoin
};
