'use strict';
/**
 * @owner mais_tech_excell
 * framework-version.js - Single reader of the framework version
 * MAIS+ Framework
 *
 * The version is stated once, in the header of .claude/CLAUDE.md. Scripts
 * that need it call getFrameworkVersion() instead of keeping their own copy.
 *
 * Usage:
 *   const { getFrameworkVersion } = require('../shared/framework-version');
 *   const version = getFrameworkVersion(); // '10.3.2'
 */

const fs = require('fs');
const path = require('path');

const UNKNOWN_VERSION = '0.0.0';
const VERSION_PATTERN = /v(\d+\.\d+\.\d+)/;
const DEFAULT_PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');

/**
 * Read the framework version from .claude/CLAUDE.md.
 * @param {string} [projectRoot] - Root that contains the .claude directory
 * @returns {string} Version without the leading "v", or '0.0.0' when the
 *   file is missing or states no version
 */
function getFrameworkVersion(projectRoot = DEFAULT_PROJECT_ROOT) {
  const claudeMdPath = path.join(projectRoot, '.claude', 'CLAUDE.md');
  let claudeMd;
  try {
    claudeMd = fs.readFileSync(claudeMdPath, 'utf8');
  } catch {
    return UNKNOWN_VERSION;
  }
  const versionMatch = claudeMd.match(VERSION_PATTERN);
  if (!versionMatch) {
    return UNKNOWN_VERSION;
  }
  return versionMatch[1];
}

module.exports = { getFrameworkVersion, UNKNOWN_VERSION };
