'use strict';

/**
 * What the agent changed in its sandbox, compared with the untouched copy of
 * the workspace that the harness installs at .rsi-checks/_original/.
 * Paths are relative to the sandbox and use forward slashes.
 */

const fs = require('fs');
const path = require('path');

const CHECKS_FOLDER = '.rsi-checks';
const ORIGINAL_FOLDER = path.join(CHECKS_FOLDER, '_original');
// Not the agent's work: its own definition and rules, the checks, installed packages.
const IGNORED_TOP_LEVEL = new Set(['.claude', CHECKS_FOLDER, 'node_modules']);

function listFiles(rootDir, ignoreTopLevel) {
  const files = [];
  function walk(relativeDir) {
    const absoluteDir = path.join(rootDir, relativeDir);
    const entries = fs.readdirSync(absoluteDir, { withFileTypes: true });
    for (const entry of entries) {
      const relativePath = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;
      const skipped = relativeDir === '' && ignoreTopLevel && IGNORED_TOP_LEVEL.has(entry.name);
      if (skipped) continue;
      if (entry.isDirectory()) {
        walk(relativePath);
      } else if (entry.isFile()) {
        files.push(relativePath);
      }
    }
  }
  walk('');
  return files;
}

function sameContent(firstPath, secondPath) {
  const first = fs.readFileSync(firstPath);
  const second = fs.readFileSync(secondPath);
  return first.equals(second);
}

/**
 * @param {string} [sandboxDir] Defaults to the working directory (checks run there).
 * @returns {{added: string[], modified: string[], deleted: string[], all: string[]}}
 */
function changedFiles(sandboxDir = process.cwd()) {
  const originalDir = path.join(sandboxDir, ORIGINAL_FOLDER);
  if (!fs.existsSync(originalDir)) {
    throw new Error(`no untouched copy of the workspace at ${ORIGINAL_FOLDER}`);
  }
  const currentFiles = listFiles(sandboxDir, true);
  const originalFiles = listFiles(originalDir, false);
  const originalSet = new Set(originalFiles);
  const currentSet = new Set(currentFiles);
  const added = currentFiles.filter((file) => !originalSet.has(file));
  const deleted = originalFiles.filter((file) => !currentSet.has(file));
  const kept = currentFiles.filter((file) => originalSet.has(file));
  const modified = kept.filter((file) => {
    const currentPath = path.join(sandboxDir, file);
    const originalPath = path.join(originalDir, file);
    return !sameContent(currentPath, originalPath);
  });
  const all = [...added, ...modified, ...deleted].sort();
  return { added, modified, deleted, all };
}

module.exports = { changedFiles };
