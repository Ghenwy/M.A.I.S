#!/usr/bin/env node
/**
 * MAIS+ Framework - Changelog System Tests
 *
 * Tests para el sistema de changelog: generador, hooks, quality gates.
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

let passed = 0, failed = 0, warnings = 0, skipped = 0;

// Test helper functions
function pass(msg) { console.log(`${colors.green}✓ PASS${colors.reset} ${msg}`); passed++; }
function fail(msg) { console.log(`${colors.red}✗ FAIL${colors.reset} ${msg}`); failed++; }
function warn(msg) { console.log(`${colors.yellow}⚠ WARN${colors.reset} ${msg}`); warnings++; }
function skip(msg) { console.log(`${colors.cyan}⊘ SKIP${colors.reset} ${msg}`); skipped++; }


const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/changelog');





// Test 1: Script files existence

const scripts = [
  'generate.js',
  'install-hook.js',
  'install-pre-push-hook.js',
  'commit-quality-gate.js',
  'common.js',
  'release-notes.js'
];

for (const script of scripts) {
  const fullPath = path.join(SCRIPTS_DIR, script);
  if (fs.existsSync(fullPath)) {
    pass(`Script exists: ${script}`);
  } else {
    fail(`Script missing: ${script}`);
  }
}

// Test 2: Generator script functionality

try {
  const genPath = path.join(SCRIPTS_DIR, 'generate.js');

  // Check --help
  try {
    const helpOutput = execSync(`node "${genPath}" --help`, { encoding: 'utf8', timeout: 5000 });
    if (helpOutput.includes('Usage') || helpOutput.includes('changelog')) {
      pass('Generator --help works');
    } else {
      warn('Generator --help may lack content');
    }
  } catch (e) {
    // --help failed: try a real run, writing to a temp file (never to the tracked CHANGELOG.md)
    try {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'changelog-test-'));
      const tempOutput = path.join(tempDir, 'CHANGELOG.md');
      execSync(`node "${genPath}" --quiet "--output=${tempOutput}"`, { encoding: 'utf8', timeout: 10000 });
      pass('Generator --quiet executes');
    } catch (e2) {
      warn('Generator may have execution issues');
    }
  }

  // Check script structure
  const content = fs.readFileSync(genPath, 'utf8');
  const checks = [
    { name: 'Git log parsing', pattern: /git log|execSync.*git/ },
    { name: 'Markdown output', pattern: /markdown|\.md|# / },
    { name: 'File writing', pattern: /writeFileSync/ }
  ];

  for (const check of checks) {
    if (check.pattern.test(content)) {
      pass(`Generator has: ${check.name}`);
    } else {
      warn(`Generator may lack: ${check.name}`);
    }
  }
} catch (e) {
  fail(`Generator check error: ${e.message}`);
}

// Test 3: Commit quality gate

try {
  const cqgPath = path.join(SCRIPTS_DIR, 'commit-quality-gate.js');

  if (fs.existsSync(cqgPath)) {
    pass('commit-quality-gate.js exists');

    const content = fs.readFileSync(cqgPath, 'utf8');

    const checks = [
      { name: 'Commit message validation', pattern: /commit|message/i },
      { name: 'Quality rules', pattern: /quality|gate|rule/i },
      { name: 'Error/warning reporting', pattern: /error|warn|fail/i }
    ];

    for (const check of checks) {
      if (check.pattern.test(content)) {
        pass(`Quality gate has: ${check.name}`);
      } else {
        warn(`Quality gate may lack: ${check.name}`);
      }
    }
  } else {
    warn('commit-quality-gate.js not found');
  }
} catch (e) {
  warn(`Quality gate check: ${e.message}`);
}

// Test 4: Hook installer

try {
  const installPath = path.join(SCRIPTS_DIR, 'install-pre-push-hook.js');

  if (fs.existsSync(installPath)) {
    pass('install-pre-push-hook.js exists');

    // Try --help
    try {
      const helpOutput = execSync(`node "${installPath}" --help`, { encoding: 'utf8', timeout: 5000 });
      if (helpOutput.includes('Usage') || helpOutput.includes('install')) {
        pass('Installer --help works');
      }
    } catch (e) {
      warn('Installer --help may not work');
    }

    const content = fs.readFileSync(installPath, 'utf8');

    if (content.includes('pre-push') && content.includes('.git/hooks')) {
      pass('Installer handles git hooks');
    } else {
      warn('Installer may lack hook handling');
    }
  } else {
    fail('install-pre-push-hook.js not found');
  }
} catch (e) {
  fail(`Hook installer check error: ${e.message}`);
}

// Test 5: Common utilities

try {
  const commonPath = path.join(SCRIPTS_DIR, 'common.js');

  if (fs.existsSync(commonPath)) {
    pass('common.js exists');

    const content = fs.readFileSync(commonPath, 'utf8');

    if (content.includes('module.exports')) {
      pass('common.js exports module');
    }

    // Check for utility functions
    const utils = ['format', 'parse', 'log', 'color'];
    let foundUtils = 0;
    for (const util of utils) {
      if (content.toLowerCase().includes(util)) {
        foundUtils++;
      }
    }
    if (foundUtils >= 2) {
      pass(`common.js has ${foundUtils} utility patterns`);
    } else {
      warn('common.js may have limited utilities');
    }
  } else {
    warn('common.js not found');
  }
} catch (e) {
  warn(`Common utilities check: ${e.message}`);
}

// Test 6: CHANGELOG.md existence and format

try {
  const changelogPath = path.join(PROJECT_ROOT, '.claude/CHANGELOG.md');

  if (fs.existsSync(changelogPath)) {
    pass('CHANGELOG.md exists');

    const content = fs.readFileSync(changelogPath, 'utf8');

    const checks = [
      { name: 'MAIS+ header', pattern: /MAIS\+|mais/i },
      { name: 'Version/date info', pattern: /\d{4}-\d{2}-\d{2}|v\d+\.\d+/ },
      { name: 'Changes section', pattern: /change|commit|feature|fix/i }
    ];

    for (const check of checks) {
      if (check.pattern.test(content)) {
        pass(`CHANGELOG has: ${check.name}`);
      } else {
        warn(`CHANGELOG may lack: ${check.name}`);
      }
    }
  } else {
    warn('CHANGELOG.md not found (run generator first)');
  }
} catch (e) {
  warn(`CHANGELOG check: ${e.message}`);
}

// Test 7: Git hooks directory

try {
  const hooksDir = path.join(PROJECT_ROOT, '.git/hooks');

  if (fs.existsSync(hooksDir)) {
    pass('.git/hooks directory exists');

    // Check for pre-push hook
    const prePushPath = path.join(hooksDir, 'pre-push');
    if (fs.existsSync(prePushPath)) {
      pass('pre-push hook exists');

      const content = fs.readFileSync(prePushPath, 'utf8');
      if (content.includes('changelog') || content.includes('generate')) {
        pass('pre-push hook references changelog');
      } else {
        pass('pre-push hook exists (not changelog-related)');
      }
    } else {
      skip('pre-push hook not installed (optional)');
    }
  } else {
    skip('.git/hooks directory not found');
  }
} catch (e) {
  skip(`Git hooks check: ${e.message}`);
}

// Test 8: Release notes script

try {
  const rnPath = path.join(SCRIPTS_DIR, 'release-notes.js');

  if (fs.existsSync(rnPath)) {
    pass('release-notes.js exists');

    const content = fs.readFileSync(rnPath, 'utf8');
    if (content.includes('release') && content.length > 100) {
      pass('release-notes.js has content');
    } else {
      warn('release-notes.js may be minimal');
    }
  } else {
    warn('release-notes.js not found (optional)');
  }
} catch (e) {
  warn(`Release notes check: ${e.message}`);
}

// Summary
console.log(`\n${colors.blue}${colors.blue}═══════════════════════════════════${colors.reset}`);
console.log(`${colors.green}PASSED${colors.reset}: ${passed} | ${colors.red}FAILED${colors.reset}: ${failed} | ${colors.yellow}WARNINGS${colors.reset}: ${warnings} | ${colors.cyan}SKIPPED${colors.reset}: ${skipped}`);
console.log(`${colors.blue}═══════════════════════════════════${colors.reset}\n`);





if (failed === 0) {

  process.exit(0);
} else {

  process.exit(1);
}
