'use strict';

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.join(__dirname, '..');
const SOURCE_DIRS = ['src'];
const BANNED_PATTERNS = [
  { pattern: /\beval\s*\(/, message: 'eval() is not allowed' },
  { pattern: /\bnew Function\s*\(/, message: 'new Function() is not allowed' },
];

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

function lintFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');

  if (!raw.startsWith("'use strict';")) {
    throw new Error(`${filePath}: missing 'use strict' preamble`);
  }

  for (const rule of BANNED_PATTERNS) {
    if (rule.pattern.test(raw)) {
      throw new Error(`${filePath}: ${rule.message}`);
    }
  }
}

function main() {
  const files = [];
  for (const dir of SOURCE_DIRS) {
    const dirFiles = collectFiles(dir, '.js');
    for (const file of dirFiles) {
      files.push(file);
    }
  }

  for (const file of files) {
    lintFile(file);
  }

  console.log(`[lint] checked ${files.length} source files`);
}

main();
