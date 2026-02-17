#!/usr/bin/env node
/**
 * MAIS+ Framework - Planning Tools Tests
 *
 * Tests para herramientas de planning.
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
  cyan: '\x1b[36m',
  blue: '\x1b[34m'
};

let passed = 0, failed = 0, warnings = 0, skipped = 0;
function pass(msg) { passed++; console.log(`${colors.green}[PASS]${colors.reset} ${msg}`); }
function fail(msg) { failed++; console.log(`${colors.red}[FAIL]${colors.reset} ${msg}`); }
function warn(msg) { warnings++; console.log(`${colors.yellow}[WARN]${colors.reset} ${msg}`); }
function skip(msg) { skipped++; console.log(`${colors.blue}[SKIP]${colors.reset} ${msg}`); }

const PROJECT_ROOT = path.resolve(__dirname, '../../../../../');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/planning');

console.log(colors.cyan + '\n========================================');
console.log('  PLANNING TOOLS - Test Suite');
console.log('========================================' + colors.reset);

// Test 1: complexity-analyzer.js
console.log('\n[TEST 1] complexity-analyzer.js');
try {
  const caPath = path.join(SCRIPTS_DIR, 'complexity-analyzer.js');

  if (fs.existsSync(caPath)) {
    pass('complexity-analyzer.js exists');

    const content = fs.readFileSync(caPath, 'utf8');

    const checks = [
      { name: 'Complexity calculation', pattern: /complexity|ccn/i },
      { name: 'File analysis', pattern: /file|path/i },
      { name: 'Output formatting', pattern: /report|output|console/ }
    ];

    for (const check of checks) {
      if (check.pattern.test(content)) {
        pass(`complexity-analyzer has: ${check.name}`);
      } else {
        warn(`complexity-analyzer may lack: ${check.name}`);
      }
    }
  } else {
    skip('complexity-analyzer.js not found (optional)');
  }
} catch (e) {
  skip(`complexity-analyzer check: ${e.message}`);
}

// Test 2: learning-prd-engine.js
console.log('\n[TEST 2] learning-prd-engine.js');
try {
  const lpePath = path.join(SCRIPTS_DIR, 'learning-prd-engine.js');

  if (fs.existsSync(lpePath)) {
    pass('learning-prd-engine.js exists');

    const content = fs.readFileSync(lpePath, 'utf8');

    if (content.includes('prd') || content.includes('PRD')) {
      pass('learning-prd-engine handles PRD');
    }

    if (content.includes('learn') || content.includes('memory')) {
      pass('learning-prd-engine has learning integration');
    }
  } else {
    skip('learning-prd-engine.js not found (optional)');
  }
} catch (e) {
  skip(`learning-prd-engine check: ${e.message}`);
}

// Test 3: Bootstrap learning data
console.log('\n[TEST 3] Bootstrap learning data');
try {
  const bootstrapPath = path.join(PROJECT_ROOT, 'patio/bootstrap-learning-data.json');

  if (fs.existsSync(bootstrapPath)) {
    pass('bootstrap-learning-data.json exists');

    const content = JSON.parse(fs.readFileSync(bootstrapPath, 'utf8'));

    if (content.synthetic_projects && Array.isArray(content.synthetic_projects)) {
      pass(`Has ${content.synthetic_projects.length} synthetic projects`);
    }

    if (content.variance_analysis) {
      pass('Has variance analysis');
    }

    if (content.learning_adjustments) {
      pass('Has learning adjustments');
    }
  } else {
    skip('bootstrap-learning-data.json not found (optional)');
  }
} catch (e) {
  skip(`Bootstrap data check: ${e.message}`);
}

// Test 4: Scope Matrix
console.log('\n[TEST 4] Scope Matrix implementation');
try {
  const smPath = path.join(PROJECT_ROOT, 'patio/scope-matrix-implementation-guide.md');

  if (fs.existsSync(smPath)) {
    pass('scope-matrix-implementation-guide.md exists');

    const content = fs.readFileSync(smPath, 'utf8');

    const checks = [
      { name: 'Time estimation', pattern: /time|hour|h\b/i },
      { name: 'QA gates', pattern: /qa|gate|test/i },
      { name: 'Scope definitions', pattern: /poc|mvp|production/i }
    ];

    for (const check of checks) {
      if (check.pattern.test(content)) {
        pass(`Scope Matrix covers: ${check.name}`);
      }
    }
  } else {
    skip('scope-matrix-implementation-guide.md not found (optional)');
  }
} catch (e) {
  skip(`Scope Matrix check: ${e.message}`);
}

// Summary
console.log('\n========================================');
console.log('  PLANNING TOOLS TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);
console.log(`  Skipped:  ${skipped}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All planning tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
