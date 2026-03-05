#!/usr/bin/env node
/**
 * MAIS+ Framework - mais-start.js Test Suite
 * Regression tests for GH-020 + feature validation for 20-feature upgrade.
 *
 * @created 2026-03-04
 * @updated 2026-03-05
 * @version 2.0.0
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const MAIS_START_PATH = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'setup', 'mais-start.js');

let passed = 0;
let failed = 0;

function pass(msg) { passed++; console.log(`  [OK] ${msg}`); }
function fail(msg) { failed++; console.log(`  [FAIL] ${msg}`); }

console.log('=== mais-start.js Test Suite v2.0 ===\n');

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

  if (!block.includes('cwd: PROJECT_ROOT')) {
    pass('ensureNpmDependencies does NOT use cwd: PROJECT_ROOT');
  } else {
    fail('ensureNpmDependencies still uses cwd: PROJECT_ROOT -- GH-020 not fixed');
  }

  if (block.includes('cwd: FRAMEWORK_DEPS_DIR')) {
    pass('ensureNpmDependencies uses cwd: FRAMEWORK_DEPS_DIR');
  } else {
    fail('ensureNpmDependencies does not use FRAMEWORK_DEPS_DIR as cwd');
  }

  const bareInstallPattern = /execSync\(\s*['"]npm install['"]\s*,/;
  if (!bareInstallPattern.test(block)) {
    pass('ensureNpmDependencies installs specific packages (no bare npm install)');
  } else {
    fail('ensureNpmDependencies runs bare npm install -- should install specific packages only');
  }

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
// TEST 5: REQUIRED_DIRS count >= 11
// -------------------------------------------------------
console.log('\ndescribe: 20-feature upgrade -- structure');

const dirsMatch = source.match(/const REQUIRED_DIRS\s*=\s*\[([\s\S]*?)\];/);
if (dirsMatch) {
  const dirEntries = dirsMatch[1].match(/'/g);
  const count = dirEntries ? dirEntries.length / 2 : 0;
  if (count >= 11) {
    pass(`REQUIRED_DIRS has ${count} entries (>= 11)`);
  } else {
    fail(`REQUIRED_DIRS has only ${count} entries (expected >= 11)`);
  }
} else {
  fail('Could not parse REQUIRED_DIRS array');
}

// -------------------------------------------------------
// TEST 6: No hardcoded v9.9.1 in source
// -------------------------------------------------------
if (!source.includes("'9.9.1'") && !source.includes('"9.9.1"')) {
  pass('No hardcoded v9.9.1 version string');
} else {
  fail('Hardcoded v9.9.1 still present -- should use VERSION constant');
}

// -------------------------------------------------------
// TEST 7: getFrameworkVersion method exists
// -------------------------------------------------------
if (source.includes('getFrameworkVersion()')) {
  pass('getFrameworkVersion() method exists');
} else {
  fail('getFrameworkVersion() method missing');
}

// -------------------------------------------------------
// TEST 8: calculateHealthScore method exists
// -------------------------------------------------------
console.log('\ndescribe: 20-feature upgrade -- health score');
if (source.includes('calculateHealthScore()')) {
  pass('calculateHealthScore() method exists');
} else {
  fail('calculateHealthScore() method missing');
}

// -------------------------------------------------------
// TEST 9: DIAGNOSE_PATTERNS array exists with >= 5 patterns
// -------------------------------------------------------
console.log('\ndescribe: 20-feature upgrade -- diagnostics');
const diagnoseMatch = source.match(/const DIAGNOSE_PATTERNS\s*=\s*\[([\s\S]*?)\];/);
if (diagnoseMatch) {
  const patternCount = (diagnoseMatch[1].match(/pattern:/g) || []).length;
  if (patternCount >= 5) {
    pass(`DIAGNOSE_PATTERNS has ${patternCount} patterns (>= 5)`);
  } else {
    fail(`DIAGNOSE_PATTERNS has only ${patternCount} patterns (expected >= 5)`);
  }
} else {
  fail('DIAGNOSE_PATTERNS array not found');
}

// -------------------------------------------------------
// TEST 10: COLORS static property exists (colored output)
// -------------------------------------------------------
console.log('\ndescribe: 20-feature upgrade -- UX');
if (source.includes('static COLORS')) {
  pass('COLORS static property exists for colored output');
} else {
  fail('COLORS static property missing');
}

// -------------------------------------------------------
// TEST 11: --repair flag handled in main()
// -------------------------------------------------------
if (source.includes("'--repair'")) {
  pass('--repair flag is handled');
} else {
  fail('--repair flag not found in source');
}

// -------------------------------------------------------
// TEST 12: --wizard flag handled in main()
// -------------------------------------------------------
if (source.includes("'--wizard'")) {
  pass('--wizard flag is handled');
} else {
  fail('--wizard flag not found in source');
}

// -------------------------------------------------------
// TEST 13: .gitignore guard in ensureSettingsFile
// -------------------------------------------------------
console.log('\ndescribe: 20-feature upgrade -- security');
if (source.includes('settings.local.json') && source.includes('.gitignore')) {
  pass('.gitignore guard for settings.local.json present');
} else {
  fail('.gitignore guard for settings.local.json missing');
}

// -------------------------------------------------------
// TEST 14: VERSION constant defined (not hardcoded in templates)
// -------------------------------------------------------
const versionMatch = source.match(/const VERSION\s*=\s*'([\d.]+)'/);
if (versionMatch) {
  pass(`VERSION constant defined: ${versionMatch[1]}`);
} else {
  fail('VERSION constant not defined');
}

// -------------------------------------------------------
// TEST 15: healIssues method exists (self-healing)
// -------------------------------------------------------
console.log('\ndescribe: 20-feature upgrade -- self-healing');
if (source.includes('healIssues()')) {
  pass('healIssues() method exists');
} else {
  fail('healIssues() method missing');
}

// -------------------------------------------------------
// TEST 16: showProgress method exists (progress bar)
// -------------------------------------------------------
if (source.includes('showProgress(')) {
  pass('showProgress() method exists for progress indicator');
} else {
  fail('showProgress() method missing');
}

// -------------------------------------------------------
// TEST 17: Telegram notification method exists
// -------------------------------------------------------
if (source.includes('_notifyTelegram(')) {
  pass('_notifyTelegram() method exists');
} else {
  fail('_notifyTelegram() method missing');
}

// -------------------------------------------------------
// TEST 18: Exit code taxonomy (0-3)
// -------------------------------------------------------
console.log('\ndescribe: 20-feature upgrade -- exit codes');
if (source.includes('READY') && source.includes('DEGRADED') &&
    source.includes('BLOCKED') && source.includes('FAILED')) {
  pass('Exit code taxonomy: READY/DEGRADED/BLOCKED/FAILED present');
} else {
  fail('Exit code taxonomy incomplete');
}

// -------------------------------------------------------
// SUMMARY
// -------------------------------------------------------
console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);
process.exit(failed > 0 ? 1 : 0);
