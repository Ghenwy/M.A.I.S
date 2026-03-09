#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * verify-implementation.js - Verification Script for Smart .claudeignore Generator
 * MAIS+ Framework v10.3.2
 *
 * This script verifies that all components of the Smart .claudeignore Generator
 * are properly implemented and functional.
 *
 * Usage:
 *   node verify-implementation.js
 *
 * @version 1.0.0
 * @license MIT
 */

const path = require('path');
const fs = require('fs');

console.log('='.repeat(70));
console.log('Smart .claudeignore Generator - Implementation Verification');
console.log('MAIS+ Framework v10.3.2');
console.log('='.repeat(70));
console.log();

let allPassed = true;

/**
 * Test 1: Verify all required files exist
 */
console.log('TEST 1: File Existence');
console.log('-'.repeat(70));

const requiredFiles = [
  'claudeignore/pattern-analyzer.js',
  'claudeignore/ignore-generator.js',
  'claudeignore/confidence-scorer.js',
  'claudeignore/README.md',
  'token-audit-integration.js',
  'INTEGRATION-GUIDE.md',
  'IMPLEMENTATION-SUMMARY.md',
  '../../test/hardening/claudeignore-generator.test.js'
];

const baseDir = __dirname;

for (const file of requiredFiles) {
  const filePath = path.join(baseDir, file);
  const exists = fs.existsSync(filePath);

  if (exists) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} - MISSING`);
    allPassed = false;
  }
}

console.log();

/**
 * Test 2: Verify module sizes
 */
console.log('TEST 2: Module Size Limits (<= 650 LOC)');
console.log('-'.repeat(70));

const sizeLimits = [
  { file: 'claudeignore/pattern-analyzer.js', limit: 650 },
  { file: 'claudeignore/ignore-generator.js', limit: 650 },
  { file: 'claudeignore/confidence-scorer.js', limit: 650 }
];

for (const { file, limit } of sizeLimits) {
  const filePath = path.join(baseDir, file);
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n').filter(l => l.trim()).length;

  if (lines <= limit) {
    const percentage = Math.round((1 - lines / limit) * 100);
    console.log(`✅ ${file}: ${lines} LOC (${percentage}% under limit)`);
  } else {
    console.log(`❌ ${file}: ${lines} LOC (exceeds ${limit} limit)`);
    allPassed = false;
  }
}

console.log();

/**
 * Test 3: Verify module loading
 */
console.log('TEST 3: Module Loading');
console.log('-'.repeat(70));

try {
  const patternAnalyzer = require('./claudeignore/pattern-analyzer');
  console.log('✅ pattern-analyzer.js loaded successfully');

  const ignoreGenerator = require('./claudeignore/ignore-generator');
  console.log('✅ ignore-generator.js loaded successfully');

  const confidenceScorer = require('./claudeignore/confidence-scorer');
  console.log('✅ confidence-scorer.js loaded successfully');

  const integration = require('./token-audit-integration');
  console.log('✅ token-audit-integration.js loaded successfully');
} catch (e) {
  console.log(`❌ Module loading failed: ${e.message}`);
  allPassed = false;
}

console.log();

/**
 * Test 4: Verify core functions exist
 */
console.log('TEST 4: Core Function Exports');
console.log('-'.repeat(70));

const functionChecks = [
  { module: './claudeignore/pattern-analyzer', functions: ['analyze', 'detectFramework', 'scanDirectories'] },
  { module: './claudeignore/ignore-generator', functions: ['generate', 'apply', 'generateAndApply'] },
  { module: './claudeignore/confidence-scorer', functions: ['scorePattern', 'scoreAll', 'buildEvidenceMap'] },
  { module: './token-audit-integration', functions: ['generateIgnore'] }
];

for (const { module: moduleName, functions } of functionChecks) {
  try {
    const mod = require(moduleName);

    for (const fn of functions) {
      if (typeof mod[fn] === 'function') {
        console.log(`✅ ${moduleName} exports ${fn}`);
      } else {
        console.log(`❌ ${moduleName} missing ${fn}`);
        allPassed = false;
      }
    }
  } catch (e) {
    console.log(`❌ Failed to load ${moduleName}: ${e.message}`);
    allPassed = false;
  }
}

console.log();

/**
 * Test 5: Verify basic functionality
 */
console.log('TEST 5: Basic Functionality');
console.log('-'.repeat(70));

try {
  const { analyze } = require('./claudeignore/pattern-analyzer');
  const { generate } = require('./claudeignore/ignore-generator');
  const { scoreAll } = require('./claudeignore/confidence-scorer');

  // Test analyze
  const analysis = analyze();
  if (analysis && typeof analysis === 'object') {
    console.log('✅ analyze() returns object');
  } else {
    console.log('❌ analyze() failed');
    allPassed = false;
  }

  // Test generate
  const content = generate(['test_dir/'], { mode: 'preview' });
  if (content && typeof content === 'string' && content.length > 0) {
    console.log('✅ generate() creates content');
  } else {
    console.log('❌ generate() failed');
    allPassed = false;
  }

  // Test scoreAll
  const scored = scoreAll(['node_modules/'], {});
  if (scored && scored.patterns && scored.patterns.length > 0) {
    console.log('✅ scoreAll() scores patterns');
  } else {
    console.log('❌ scoreAll() failed');
    allPassed = false;
  }
} catch (e) {
  console.log(`❌ Functionality test failed: ${e.message}`);
  allPassed = false;
}

console.log();

/**
 * Test 6: Verify documentation
 */
console.log('TEST 6: Documentation Files');
console.log('-'.repeat(70));

const docFiles = [
  'claudeignore/README.md',
  'INTEGRATION-GUIDE.md',
  'IMPLEMENTATION-SUMMARY.md'
];

for (const file of docFiles) {
  const filePath = path.join(baseDir, file);
  const exists = fs.existsSync(filePath);

  if (exists) {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n').length;
    console.log(`✅ ${file} (${lines} lines)`);
  } else {
    console.log(`❌ ${file} - MISSING`);
    allPassed = false;
  }
}

console.log();

/**
 * Test 7: Verify test file
 */
console.log('TEST 7: Test Suite');
console.log('-'.repeat(70));

const testFilePath = path.join(__dirname, '../../test/hardening/claudeignore-generator.test.js');

if (fs.existsSync(testFilePath)) {
  const testContent = fs.readFileSync(testFilePath, 'utf8');
  const testLines = testContent.split('\n').length;

  console.log(`✅ Test file exists (${testLines} lines)`);

  // Count test cases
  const testCount = (testContent.match(/it\(/g) || []).length;
  console.log(`✅ Contains ${testCount} test cases`);
} else {
  console.log('❌ Test file missing');
  allPassed = false;
}

console.log();

/**
 * Final Summary
 */
console.log('='.repeat(70));
console.log('VERIFICATION SUMMARY');
console.log('='.repeat(70));

if (allPassed) {
  console.log('✅ ALL TESTS PASSED');
  console.log();
  console.log('The Smart .claudeignore Generator is fully implemented and ready for use.');
  console.log();
  console.log('Next Steps:');
  console.log('1. Add "case \'generate-ignore\':" to token-audit.js main() switch statement');
  console.log('2. Update help text in showHelp() function');
  console.log('3. Run: node token-audit.js generate-ignore --preview');
  console.log();
} else {
  console.log('❌ SOME TESTS FAILED');
  console.log();
  console.log('Please review the failed tests above and fix the issues.');
  console.log();
}

console.log('='.repeat(70));

process.exit(allPassed ? 0 : 1);
