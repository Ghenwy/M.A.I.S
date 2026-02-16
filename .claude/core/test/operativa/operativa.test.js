#!/usr/bin/env node
/**
 * MAIS+ Framework - Operativa Scripts Tests
 *
 * Tests para scripts operativos.
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');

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
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/operativa');

console.log(colors.cyan + '\n========================================');
console.log('  OPERATIVA SCRIPTS - Test Suite');
console.log('========================================' + colors.reset);

// Test 1: memory-bank-writer.js
console.log('\n[TEST 1] memory-bank-writer.js');
try {
  const mbwPath = path.join(SCRIPTS_DIR, 'memory-bank-writer.js');

  if (fs.existsSync(mbwPath)) {
    pass('memory-bank-writer.js exists');

    const content = fs.readFileSync(mbwPath, 'utf8');

    const checks = [
      { name: 'CLI arguments', pattern: /process\.argv/ },
      { name: 'Memory writing', pattern: /Memory|memory/ },
      { name: 'JSON handling', pattern: /JSON\.stringify|JSON\.parse/ }
    ];

    for (const check of checks) {
      if (check.pattern.test(content)) {
        pass(`memory-bank-writer has: ${check.name}`);
      }
    }
  } else {
    fail('memory-bank-writer.js not found');
  }
} catch (e) {
  fail(`memory-bank-writer check error: ${e.message}`);
}

// Test 2: session-analyzer.js
console.log('\n[TEST 2] session-analyzer.js');
try {
  const saPath = path.join(SCRIPTS_DIR, 'session-analyzer.js');

  if (fs.existsSync(saPath)) {
    pass('session-analyzer.js exists');

    const content = fs.readFileSync(saPath, 'utf8');

    if (content.includes('session') && content.includes('analyze')) {
      pass('session-analyzer has analysis logic');
    }
  } else {
    warn('session-analyzer.js not found');
  }
} catch (e) {
  warn(`session-analyzer check: ${e.message}`);
}

// Test 3: status-line.js
console.log('\n[TEST 3] status-line.js');
try {
  const slPath = path.join(SCRIPTS_DIR, 'status-line.js');

  if (fs.existsSync(slPath)) {
    pass('status-line.js exists');

    const content = fs.readFileSync(slPath, 'utf8');

    if (content.includes('status') || content.includes('line')) {
      pass('status-line has content');
    }
  } else {
    warn('status-line.js not found');
  }
} catch (e) {
  warn(`status-line check: ${e.message}`);
}

// Test 4: auto-memory-save.js
console.log('\n[TEST 4] auto-memory-save.js');
try {
  const amsPath = path.join(SCRIPTS_DIR, 'auto-memory-save.js');

  if (fs.existsSync(amsPath)) {
    pass('auto-memory-save.js exists');
  } else {
    warn('auto-memory-save.js not found');
  }
} catch (e) {
  warn(`auto-memory-save check: ${e.message}`);
}

// Test 5: contract-evolution-tracker.js
console.log('\n[TEST 5] contract-evolution-tracker.js');
try {
  const cetPath = path.join(SCRIPTS_DIR, 'contract-evolution-tracker.js');

  if (fs.existsSync(cetPath)) {
    pass('contract-evolution-tracker.js exists');

    const content = fs.readFileSync(cetPath, 'utf8');

    if (content.includes('contract') && content.includes('evolution')) {
      pass('contract-evolution-tracker has tracking logic');
    }
  } else {
    warn('contract-evolution-tracker.js not found');
  }
} catch (e) {
  warn(`contract-evolution-tracker check: ${e.message}`);
}

// Summary
console.log('\n========================================');
console.log('  OPERATIVA SCRIPTS TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All operativa tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
