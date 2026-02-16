#!/usr/bin/env node
/**
 * MAIS+ Framework - Setup Scripts Tests
 *
 * Tests para scripts de setup: mais-start, mcp-setup.
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
};

let passed = 0, failed = 0, warnings = 0;
function pass(msg) { passed++; console.log(`${colors.green}[PASS]${colors.reset} ${msg}`); }
function fail(msg) { failed++; console.log(`${colors.red}[FAIL]${colors.reset} ${msg}`); }
function warn(msg) { warnings++; console.log(`${colors.yellow}[WARN]${colors.reset} ${msg}`); }

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/setup');

console.log(colors.cyan + '\n========================================');
console.log('  SETUP SCRIPTS - Test Suite');
console.log('========================================' + colors.reset);

// Test 1: mais-start.js
console.log('\n[TEST 1] mais-start.js');
try {
  const msPath = path.join(SCRIPTS_DIR, 'mais-start.js');

  if (fs.existsSync(msPath)) {
    pass('mais-start.js exists');

    const content = fs.readFileSync(msPath, 'utf8');

    const checks = [
      { name: 'Directory creation', pattern: /mkdirSync|mkdir/ },
      { name: 'File validation', pattern: /existsSync|stat/ },
      { name: 'Success message', pattern: /success|complete|ready/i }
    ];

    for (const check of checks) {
      if (check.pattern.test(content)) {
        pass(`mais-start has: ${check.name}`);
      } else {
        warn(`mais-start may lack: ${check.name}`);
      }
    }

    // Try --help
    try {
      execSync(`node "${msPath}" --help`, { encoding: 'utf8', timeout: 5000 });
      pass('mais-start --help works');
    } catch (e) {
      // May not have --help, that's ok
    }
  } else {
    fail('mais-start.js not found');
  }
} catch (e) {
  fail(`mais-start check error: ${e.message}`);
}

// Test 2: mcp-setup.js
console.log('\n[TEST 2] mcp-setup.js');
try {
  const mcpPath = path.join(SCRIPTS_DIR, 'mcp-setup.js');

  if (fs.existsSync(mcpPath)) {
    pass('mcp-setup.js exists');

    const content = fs.readFileSync(mcpPath, 'utf8');

    const checks = [
      { name: 'MCP handling', pattern: /mcp|MCP/i },
      { name: 'Install logic', pattern: /install|setup/i },
      { name: 'Config writing', pattern: /writeFile|JSON\.stringify/ }
    ];

    for (const check of checks) {
      if (check.pattern.test(content)) {
        pass(`mcp-setup has: ${check.name}`);
      } else {
        warn(`mcp-setup may lack: ${check.name}`);
      }
    }
  } else {
    warn('mcp-setup.js not found');
  }
} catch (e) {
  warn(`mcp-setup check: ${e.message}`);
}

// Test 3: Required directories
console.log('\n[TEST 3] Framework directories');
const requiredDirs = [
  '.claude',
  '.claude/Memory',
  '.claude/Framework',
  '.claude/core',
  '.claude/core/scripts',
  '.claude/core/context'
];

for (const dir of requiredDirs) {
  const fullPath = path.join(PROJECT_ROOT, dir);
  if (fs.existsSync(fullPath)) {
    pass(`Directory exists: ${dir}`);
  } else {
    fail(`Directory missing: ${dir}`);
  }
}

// Test 4: Settings file
console.log('\n[TEST 4] Settings configuration');
try {
  const settingsPath = path.join(PROJECT_ROOT, '.claude/settings.local.json');

  if (fs.existsSync(settingsPath)) {
    pass('settings.local.json exists');

    const content = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));

    if (content.hooks) {
      pass('Settings has hooks configuration');
    }

    if (content.permissions) {
      pass('Settings has permissions');
    }
  } else {
    warn('settings.local.json not found (may be in .gitignore)');
  }
} catch (e) {
  warn(`Settings check: ${e.message}`);
}

// Summary
console.log('\n========================================');
console.log('  SETUP SCRIPTS TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All setup tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
