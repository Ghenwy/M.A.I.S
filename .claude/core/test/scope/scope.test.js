#!/usr/bin/env node
/**
 * MAIS+ Framework - Scope Matrix v2.0 Test Suite
 *
 * Tests para scope-calculator.js, gate-runner.js y evidence-collector.js
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Resolve paths
const SCOPE_DIR = path.resolve(__dirname, '../../scripts/scope');
const VALIDATION_DIR = path.resolve(__dirname, '../../scripts/validation');
const LEARNING_DIR = path.resolve(__dirname, '../../scripts/learning');
const SCOPE_MATRIX_DIR = path.resolve(__dirname, '../../scopeMatrix');
const TEMPLATES_DIR = path.resolve(__dirname, '../../../templates/scope');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

let passed = 0;
let failed = 0;
let warnings = 0;

function pass(msg) { passed++; console.log(`${colors.green}[PASS]${colors.reset} ${msg}`); }
function fail(msg) { failed++; console.log(`${colors.red}[FAIL]${colors.reset} ${msg}`); }
function warn(msg) { warnings++; console.log(`${colors.yellow}[WARN]${colors.reset} ${msg}`); }
function info(msg) { console.log(`${colors.blue}[INFO]${colors.reset} ${msg}`); }
function section(msg) { console.log(`\n${colors.cyan}>>> ${msg}${colors.reset}`); }

console.log(colors.cyan + '\n========================================');
console.log('  SCOPE MATRIX v2.0 - Test Suite');
console.log('========================================' + colors.reset);

// ============================================
// TEST 1: Files Existence
// ============================================
section('TEST 1: Files Existence');

const requiredFiles = [
  { path: path.join(SCOPE_DIR, 'scope-calculator.js'), name: 'scope-calculator.js' },
  { path: path.join(VALIDATION_DIR, 'gate-runner.js'), name: 'gate-runner.js' },
  { path: path.join(LEARNING_DIR, 'evidence-collector.js'), name: 'evidence-collector.js' },
  { path: path.join(SCOPE_MATRIX_DIR, 'scope-matrix.md'), name: 'scope-matrix.md' },
  { path: path.join(SCOPE_MATRIX_DIR, 'QUICK_REFERENCE.md'), name: 'QUICK_REFERENCE.md' },
  { path: path.join(SCOPE_MATRIX_DIR, 'bootstrap-learning-data.json'), name: 'bootstrap-learning-data.json' },
  { path: path.join(TEMPLATES_DIR, 'success-criteria-poc.md'), name: 'success-criteria-poc.md' },
  { path: path.join(TEMPLATES_DIR, 'success-criteria-mvp.md'), name: 'success-criteria-mvp.md' },
  { path: path.join(TEMPLATES_DIR, 'success-criteria-mvp-plus.md'), name: 'success-criteria-mvp-plus.md' },
  { path: path.join(TEMPLATES_DIR, 'success-criteria-production.md'), name: 'success-criteria-production.md' },
  { path: path.join(TEMPLATES_DIR, 'success-criteria-enterprise.md'), name: 'success-criteria-enterprise.md' }
];

for (const file of requiredFiles) {
  if (fs.existsSync(file.path)) {
    pass(`File exists: ${file.name}`);
  } else {
    fail(`File missing: ${file.name}`);
  }
}

// ============================================
// TEST 2: Scope Calculator - Basic Calculations
// ============================================
section('TEST 2: Scope Calculator - Basic Calculations');

try {
  // Test MVP medio = 5h
  const mvpResult = execSync(`node "${path.join(SCOPE_DIR, 'scope-calculator.js')}" --scope mvp --output json`, {
    encoding: 'utf8',
    timeout: 10000
  });
  const mvp = JSON.parse(mvpResult);

  if (mvp.duration_hours === 5) {
    pass('MVP medio = 5h');
  } else {
    fail(`MVP medio expected 5h, got ${mvp.duration_hours}h`);
  }

  // Test MVP alto = 10h
  const mvpAltoJson = execSync(`node "${path.join(SCOPE_DIR, 'scope-calculator.js')}" --scope mvp --est_h alto --output json`, {
    encoding: 'utf8',
    timeout: 10000
  });
  const mvpAlto = JSON.parse(mvpAltoJson);

  if (mvpAlto.duration_hours === 10) {
    pass('MVP alto = 10h (5h x 2.0)');
  } else {
    fail(`MVP alto expected 10h, got ${mvpAlto.duration_hours}h`);
  }

  // Test Production bajo = 10h
  const prodBajoJson = execSync(`node "${path.join(SCOPE_DIR, 'scope-calculator.js')}" --scope production --est_h bajo --output json`, {
    encoding: 'utf8',
    timeout: 10000
  });
  const prodBajo = JSON.parse(prodBajoJson);

  if (prodBajo.duration_hours === 10) {
    pass('Production bajo = 10h (20h x 0.5)');
  } else {
    fail(`Production bajo expected 10h, got ${prodBajo.duration_hours}h`);
  }

  // Test PoC medio = 2.5h
  const pocJson = execSync(`node "${path.join(SCOPE_DIR, 'scope-calculator.js')}" --scope poc --output json`, {
    encoding: 'utf8',
    timeout: 10000
  });
  const poc = JSON.parse(pocJson);

  if (poc.duration_hours === 2.5) {
    pass('PoC medio = 2.5h');
  } else {
    fail(`PoC medio expected 2.5h, got ${poc.duration_hours}h`);
  }

  // Test Enterprise medio = 50h
  const entJson = execSync(`node "${path.join(SCOPE_DIR, 'scope-calculator.js')}" --scope enterprise --output json`, {
    encoding: 'utf8',
    timeout: 10000
  });
  const ent = JSON.parse(entJson);

  if (ent.duration_hours === 50) {
    pass('Enterprise medio = 50h');
  } else {
    fail(`Enterprise medio expected 50h, got ${ent.duration_hours}h`);
  }

  // Test MVP+ medio = 8.3h
  const mvpPlusJson = execSync(`node "${path.join(SCOPE_DIR, 'scope-calculator.js')}" --scope mvp_plus --output json`, {
    encoding: 'utf8',
    timeout: 10000
  });
  const mvpPlus = JSON.parse(mvpPlusJson);

  if (mvpPlus.duration_hours === 8.3) {
    pass('MVP+ medio = 8.3h');
  } else {
    fail(`MVP+ medio expected 8.3h, got ${mvpPlus.duration_hours}h`);
  }

} catch (e) {
  fail(`Calculator test error: ${e.message}`);
}

// ============================================
// TEST 3: Scope Calculator - Error Handling
// ============================================
section('TEST 3: Scope Calculator - Error Handling');

try {
  // Test invalid scope
  let exitCode = 0;
  try {
    execSync(`node "${path.join(SCOPE_DIR, 'scope-calculator.js')}" --scope invalid`, {
      encoding: 'utf8',
      timeout: 10000,
      stdio: 'pipe'
    });
  } catch (e) {
    exitCode = e.status || 1;
  }

  if (exitCode !== 0) {
    pass('Invalid scope returns non-zero exit code');
  } else {
    fail('Invalid scope should return non-zero exit code');
  }

  // Test missing scope
  exitCode = 0;
  try {
    execSync(`node "${path.join(SCOPE_DIR, 'scope-calculator.js')}"`, {
      encoding: 'utf8',
      timeout: 10000,
      stdio: 'pipe'
    });
  } catch (e) {
    exitCode = e.status || 1;
  }

  if (exitCode !== 0) {
    pass('Missing scope returns non-zero exit code');
  } else {
    fail('Missing scope should return non-zero exit code');
  }

} catch (e) {
  fail(`Error handling test error: ${e.message}`);
}

// ============================================
// TEST 4: Scope Calculator - QA Gates
// ============================================
section('TEST 4: Scope Calculator - QA Gates');

try {
  const mvpJson = execSync(`node "${path.join(SCOPE_DIR, 'scope-calculator.js')}" --scope mvp --output json`, {
    encoding: 'utf8',
    timeout: 10000
  });
  const mvp = JSON.parse(mvpJson);

  // Check QA minimal gates
  const expectedGates = ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'FUNC'];
  const hasAllGates = expectedGates.every(g => mvp.qa_minimal.includes(g));

  if (hasAllGates) {
    pass('MVP has all required QA gates');
  } else {
    fail(`MVP missing gates: ${expectedGates.filter(g => !mvp.qa_minimal.includes(g)).join(', ')}`);
  }

  // Check coverage object
  if (mvp.coverage && mvp.coverage.min === 40) {
    pass('Coverage minimum is 40%');
  } else {
    fail('Coverage minimum should be 40%');
  }

} catch (e) {
  fail(`QA gates test error: ${e.message}`);
}

// ============================================
// TEST 5: Gate Runner - Basic Execution
// ============================================
section('TEST 5: Gate Runner - Basic Execution');

// Create temp test plan
const tempDir = path.join(__dirname, '../../../Framework/temp');
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

const testPlan = {
  metadata: { project_id: 'scope-test' },
  phases: [{
    name: 'Test',
    tasks: [{
      id: 'T1',
      name: 'Echo Test',
      success_criteria: {
        GATE_TEST: {
          command: 'echo OK',
          expected: 'exit_code=0',
          timeout_sec: 10,
          retry: 0
        }
      }
    }]
  }]
};

const testPlanPath = path.join(tempDir, 'scope-test-plan.json');
fs.writeFileSync(testPlanPath, JSON.stringify(testPlan));

try {
  const result = execSync(`node "${path.join(VALIDATION_DIR, 'gate-runner.js')}" --plan "${testPlanPath}"`, {
    encoding: 'utf8',
    timeout: 15000
  });

  if (result.includes('[PASS]') && result.includes('Total: 1')) {
    pass('Gate runner executes test plan successfully');
  } else {
    fail('Gate runner did not report success');
  }

} catch (e) {
  fail(`Gate runner test error: ${e.message}`);
}

// ============================================
// TEST 6: Evidence Collector - Bootstrap
// ============================================
section('TEST 6: Evidence Collector - Bootstrap');

try {
  const result = execSync(`node "${path.join(LEARNING_DIR, 'evidence-collector.js')}"`, {
    encoding: 'utf8',
    timeout: 15000
  });

  if (result.includes('bootstrap projects')) {
    pass('Evidence collector loads bootstrap data');
  } else {
    warn('Evidence collector may not be loading bootstrap');
  }

  // Check learning-data.json was created
  const learningPath = path.join(SCOPE_MATRIX_DIR, 'learning-data.json');
  if (fs.existsSync(learningPath)) {
    pass('learning-data.json created');

    const learning = JSON.parse(fs.readFileSync(learningPath, 'utf8'));
    if (learning.adjustments && Object.keys(learning.adjustments).length > 0) {
      pass('Learning data has scope adjustments');
    } else {
      fail('Learning data missing adjustments');
    }
  } else {
    fail('learning-data.json not created');
  }

} catch (e) {
  fail(`Evidence collector test error: ${e.message}`);
}

// ============================================
// TEST 7: Templates Content
// ============================================
section('TEST 7: Templates Content');

const templates = [
  { file: 'success-criteria-poc.md', required: ['GATE_BUILD', 'GATE_LINT', 'GATE_SMOKE'] },
  { file: 'success-criteria-mvp.md', required: ['GATE_BUILD', 'GATE_UNIT'] },
  { file: 'success-criteria-mvp-plus.md', required: ['GATE_E2E', 'GATE_VISUAL'] },
  { file: 'success-criteria-production.md', required: ['GATE_A11Y', 'GATE_MANUAL', 'GATE_LOG'] },
  { file: 'success-criteria-enterprise.md', required: ['GATE_SEC', 'GATE_TYPES'] }
];

for (const template of templates) {
  const templatePath = path.join(TEMPLATES_DIR, template.file);
  if (fs.existsSync(templatePath)) {
    const content = fs.readFileSync(templatePath, 'utf8');
    const hasAll = template.required.every(g => content.includes(g));
    if (hasAll) {
      pass(`${template.file} has required gates`);
    } else {
      fail(`${template.file} missing gates: ${template.required.filter(g => !content.includes(g)).join(', ')}`);
    }
  } else {
    fail(`${template.file} not found`);
  }
}

// ============================================
// TEST 8: Scope Matrix Documentation
// ============================================
section('TEST 8: Scope Matrix Documentation');

const scopeMatrixPath = path.join(SCOPE_MATRIX_DIR, 'scope-matrix.md');
if (fs.existsSync(scopeMatrixPath)) {
  const content = fs.readFileSync(scopeMatrixPath, 'utf8');

  const requiredSections = [
    'version: 2.0.0',
    'Arbol de Decision',
    'Inline Function',
    'Scope Calculator CLI',
    'Gate Runner CLI',
    'SUCCESS_CRITERIA Templates',
    'Quick Reference'
  ];

  for (const section of requiredSections) {
    if (content.includes(section)) {
      pass(`Documentation has: ${section}`);
    } else {
      fail(`Documentation missing: ${section}`);
    }
  }
} else {
  fail('scope-matrix.md not found');
}

// Cleanup
try {
  if (fs.existsSync(testPlanPath)) {
    fs.unlinkSync(testPlanPath);
  }
} catch (e) {
  // Ignore cleanup errors
}

// ============================================
// SUMMARY
// ============================================
console.log(colors.cyan + '\n========================================');
console.log('  SUMMARY');
console.log('========================================' + colors.reset);
console.log(`${colors.green}Passed:${colors.reset} ${passed}`);
console.log(`${colors.red}Failed:${colors.reset} ${failed}`);
console.log(`${colors.yellow}Warnings:${colors.reset} ${warnings}`);
console.log('');

if (failed === 0) {
  console.log(colors.green + 'All tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + 'Some tests failed!' + colors.reset);
  process.exit(1);
}
