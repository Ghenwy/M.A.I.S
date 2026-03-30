'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const PROJECT_ROOT = path.join(__dirname, '..');
const JS_DIRS = ['src', 'test'];
const JSON_DIRS = ['schemas'];

function collectFiles(rootDir, extension) {
  const targetDir = path.join(PROJECT_ROOT, rootDir);
  const entries = fs.readdirSync(targetDir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const entryPath = path.join(targetDir, entry.name);
    if (entry.isDirectory()) {
      const nested = collectFiles(path.join(rootDir, entry.name), extension);
      for (const file of nested) {
        files.push(file);
      }
      continue;
    }

    if (entry.isFile() && entry.name.endsWith(extension)) {
      files.push(entryPath);
    }
  }

  return files;
}

function runNodeCheck(filePath) {
  const result = spawnSync(process.execPath, ['--check', filePath], {
    encoding: 'utf8',
  });

  if (result.status !== 0) {
    throw new Error(result.stderr.trim() || `Syntax check failed for ${filePath}`);
  }
}

function validateJson(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  JSON.parse(raw);
}

function main() {
  const jsFiles = [];
  const jsonFiles = [];

  for (const dir of JS_DIRS) {
    const files = collectFiles(dir, '.js');
    for (const file of files) {
      jsFiles.push(file);
    }
  }

  for (const dir of JSON_DIRS) {
    const files = collectFiles(dir, '.json');
    for (const file of files) {
      jsonFiles.push(file);
    }
  }

  for (const file of jsFiles) {
    runNodeCheck(file);
  }

  for (const file of jsonFiles) {
    validateJson(file);
  }

  console.log(`[build] syntax OK for ${jsFiles.length} JS files`);
  console.log(`[build] JSON OK for ${jsonFiles.length} schema files`);
}

main();
