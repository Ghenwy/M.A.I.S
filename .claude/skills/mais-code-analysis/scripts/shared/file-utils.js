'use strict';

const fs = require('fs');
const path = require('path');

const LANGUAGE_BY_EXT = {
  '.ts': 'typescript', '.tsx': 'typescript', '.mts': 'typescript', '.cts': 'typescript',
  '.js': 'javascript', '.jsx': 'javascript', '.mjs': 'javascript', '.cjs': 'javascript',
  '.py': 'python',
  '.java': 'java',
  '.go': 'go'
};

const IGNORE_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'coverage',
  '.next', '.nuxt', '.svelte-kit', '.turbo', '.vite', '.cache', '__pycache__'
]);

function detectLanguage(filePath) {
  return LANGUAGE_BY_EXT[path.extname(filePath)] || 'unknown';
}

function readFile(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (_) {
    return null;
  }
}

function getLineNumber(content, index) {
  return content.slice(0, index).split('\n').length;
}

function walkDir(dirPath) {
  const results = [];
  let entries;
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch (_) {
    return results;
  }
  for (const entry of entries) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkDir(fullPath));
    } else if (entry.isFile() && LANGUAGE_BY_EXT[path.extname(entry.name)]) {
      results.push(fullPath);
    }
  }
  return results;
}

function collectFiles(targetPath) {
  if (!fs.existsSync(targetPath)) return [];
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    return LANGUAGE_BY_EXT[path.extname(targetPath)] ? [targetPath] : [];
  }
  return walkDir(targetPath);
}

function toRelPath(filePath) {
  return path.relative(process.cwd(), filePath).replaceAll(path.sep, '/');
}

module.exports = { detectLanguage, readFile, getLineNumber, collectFiles, toRelPath, LANGUAGE_BY_EXT };
