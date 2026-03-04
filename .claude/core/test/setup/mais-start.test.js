#!/usr/bin/env node
/**
 * MAIS+ Framework - mais-start.js Test Suite
 * Regression tests for GH-020: npm install must never touch PROJECT_ROOT.
 *
 * @created 2026-03-04
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const MAIS_START_PATH = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'setup', 'mais-start.js');

let passed = 0;
let failed = 0;

function pass(msg) { passed++; console.log(`  [OK] ${msg}`); }
function fail(msg) { failed++; console.log(`  [FAIL] ${msg}`); }

console.log('=== mais-start.js Test Suite ===\n');

// -------------------------------------------------------
// TEST 1: mais-start.js exists
// -------------------------------------------------------
console.log('describe: mais-start.js file');
if (fs.existsSync(MAIS_START_PATH)) {
  pass('mais-start.js exists at expected path');
} else {
  fail(`mais-start.js not found at ${MAIS_START_PATH}`);
}

// -------------------------------------------------------
// TEST 2: Source code reads -- GH-020 regression
// -------------------------------------------------------
console.log('\ndescribe: GH-020 regression -- npm install cwd');
const source = fs.readFileSync(MAIS_START_PATH, 'utf8');

// 2a: FRAMEWORK_DEPS_DIR must be defined
if (source.includes('FRAMEWORK_DEPS_DIR')) {
  pass('FRAMEWORK_DEPS_DIR constant is defined');
} else {
  fail('FRAMEWORK_DEPS_DIR constant missing -- framework deps directory not isolated');
}

// 2b: ensureNpmDependencies must NOT use cwd: PROJECT_ROOT
const ensureNpmBlock = source.match(/ensureNpmDependencies\(\)\s*\{[\s\S]*?^\s{2}\}/m);
if (ensureNpmBlock) {
  const block = ensureNpmBlock[0];

  // Must not contain cwd: PROJECT_ROOT for npm operations
  if (!block.includes('cwd: PROJECT_ROOT')) {
    pass('ensureNpmDependencies does NOT use cwd: PROJECT_ROOT');
  } else {
    fail('ensureNpmDependencies still uses cwd: PROJECT_ROOT -- GH-020 not fixed');
  }

  // Must use FRAMEWORK_DEPS_DIR for cwd
  if (block.includes('cwd: FRAMEWORK_DEPS_DIR')) {
    pass('ensureNpmDependencies uses cwd: FRAMEWORK_DEPS_DIR');
  } else {
    fail('ensureNpmDependencies does not use FRAMEWORK_DEPS_DIR as cwd');
  }

  // Must install specific packages, not bare 'npm install'
  // Pattern: execSync('npm install', ...) with no package names = bare install
  const bareInstallPattern = /execSync\(\s*['"]npm install['"]\s*,/;
  if (!bareInstallPattern.test(block)) {
    pass('ensureNpmDependencies installs specific packages (no bare npm install)');
  } else {
    fail('ensureNpmDependencies runs bare npm install -- should install specific packages only');
  }

  // Must create package.json if missing
  if (block.includes('mais-framework-deps') || block.includes('package.json')) {
    pass('ensureNpmDependencies handles missing package.json');
  } else {
    fail('ensureNpmDependencies does not handle missing package.json');
  }
} else {
  fail('Could not extract ensureNpmDependencies method body');
}

// 2c: REQUIRED_PACKAGES must include framework deps
if (source.includes("'@toon-format/toon'") && source.includes("'glob'")) {
  pass('REQUIRED_PACKAGES includes @toon-format/toon and glob');
} else {
  fail('REQUIRED_PACKAGES missing expected framework dependencies');
}

// -------------------------------------------------------
// TEST 3: FRAMEWORK_DEPS_DIR points to .claude/core/
// -------------------------------------------------------
console.log('\ndescribe: FRAMEWORK_DEPS_DIR target');

const depsDirMatch = source.match(/FRAMEWORK_DEPS_DIR\s*=\s*path\.join\(([^)]+)\)/);
if (depsDirMatch) {
  const args = depsDirMatch[1];
  // Should resolve to .claude/core/ (CLAUDE_DIR + 'core')
  if (args.includes('CLAUDE_DIR') && args.includes("'core'")) {
    pass('FRAMEWORK_DEPS_DIR resolves to .claude/core/');
  } else {
    fail(`FRAMEWORK_DEPS_DIR target unexpected: ${args}`);
  }
} else {
  fail('Could not parse FRAMEWORK_DEPS_DIR path.join definition');
}

// -------------------------------------------------------
// TEST 4: .gitignore includes framework deps artifacts
// -------------------------------------------------------
console.log('\ndescribe: .gitignore coverage');
const gitignorePath = path.join(PROJECT_ROOT, '.gitignore');
if (fs.existsSync(gitignorePath)) {
  const gitignore = fs.readFileSync(gitignorePath, 'utf8');

  if (gitignore.includes('.claude/core/package.json')) {
    pass('.gitignore excludes .claude/core/package.json');
  } else {
    fail('.gitignore missing .claude/core/package.json exclusion');
  }

  if (gitignore.includes('.claude/core/package-lock.json')) {
    pass('.gitignore excludes .claude/core/package-lock.json');
  } else {
    fail('.gitignore missing .claude/core/package-lock.json exclusion');
  }
} else {
  fail('.gitignore not found');
}

// -------------------------------------------------------
// SUMMARY
// -------------------------------------------------------
console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);
process.exit(failed > 0 ? 1 : 0);
