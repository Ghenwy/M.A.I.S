/**
 * MAIS+ Notifications Test Suite
 * Runs all 5 contract test files: bus, pipeline, adapter, config, index
 *
 * Contracts:
 * - CONTRACT-001: COLON_TO_DOT_MAP >= 10 entries
 * - CONTRACT-002: DEDUP rejects duplicates in time window
 * - CONTRACT-003: FileAdapter mock 429 no crash
 * - CONTRACT-004: Config schema validation
 * - CONTRACT-005: Graceful degradation noop mode
 * - CONTRACT-006: Subscriber isolation
 *
 * Gates:
 * - GATE_UNIT_BUS: bus contracts (CONTRACT-001, CONTRACT-006)
 * - GATE_UNIT_PIPELINE: pipeline DEDUP (CONTRACT-002)
 * - GATE_UNIT_ADAPTER: adapter 429 mock (CONTRACT-003)
 * - GATE_UNIT_CONFIG: config schema (CONTRACT-004)
 * - GATE_UNIT_GRACEFUL: graceful degradation (CONTRACT-005)
 * - GATE_UNIT_ISOLATION: subscriber isolation (CONTRACT-006)
 */
'use strict';

const path = require('path');
const { execSync } = require('child_process');
const fs = require('fs');

const TEST_DIR = __dirname;
const PROJ_ROOT = path.resolve(TEST_DIR, '../../../..');

let totalPassed = 0;
let totalFailed = 0;
const gateResults = {};

/**
 * Run a test file and capture results.
 */
function runTestFile(relPath, gateKey) {
  const fullPath = path.join(TEST_DIR, relPath);
  if (!fs.existsSync(fullPath)) {
    console.log(`[SKIP] ${relPath} - file not found`);
    gateResults[gateKey] = { status: 'SKIP', passed: 0, failed: 0 };
    return;
  }
  try {
    const output = execSync(`node "${fullPath}"`, {
      encoding: 'utf8',
      cwd: PROJ_ROOT,
      timeout: 30000
    });
    const passCount = (output.match(/\[PASS\]/g) || []).length;
    const failCount = (output.match(/\[FAIL\]/g) || []).length;
    totalPassed += passCount;
    totalFailed += failCount;
    gateResults[gateKey] = { status: failCount === 0 ? 'PASS' : 'FAIL', passed: passCount, failed: failCount };
    const statusLabel = failCount === 0 ? '[GATE PASS]' : '[GATE FAIL]';
    console.log(`${statusLabel} ${gateKey}: ${passCount} passed, ${failCount} failed`);
    if (process.env.MAIS_VERBOSE) console.log(output);
  } catch (e) {
    const output = e.stdout || e.stderr || '';
    const passCount = (output.match(/\[PASS\]/g) || []).length;
    const failCount = (output.match(/\[FAIL\]/g) || []).length;
    totalPassed += passCount;
    totalFailed += (failCount || 1);
    gateResults[gateKey] = { status: 'FAIL', passed: passCount, failed: failCount || 1, error: e.message };
    console.log(`[GATE FAIL] ${gateKey}: ${e.message.substring(0, 200)}`);
  }
}

console.log('='.repeat(60));
console.log('  MAIS+ Notifications - Contract Test Suite');
console.log('='.repeat(60));

// GATE_UNIT_BUS + GATE_UNIT_ISOLATION
runTestFile('notification-bus.test.js', 'GATE_UNIT_BUS');

// GATE_UNIT_PIPELINE
runTestFile('notification-pipeline.test.js', 'GATE_UNIT_PIPELINE');

// GATE_UNIT_ADAPTER
runTestFile('telegram-adapter.test.js', 'GATE_UNIT_ADAPTER');

// GATE_UNIT_CONFIG
runTestFile('notification-config.test.js', 'GATE_UNIT_CONFIG');

// GATE_UNIT_GRACEFUL
runTestFile('index.test.js', 'GATE_UNIT_GRACEFUL');

console.log('\n' + '='.repeat(60));
console.log('  GATE SUMMARY');
console.log('='.repeat(60));
for (const [gate, result] of Object.entries(gateResults)) {
  const symbol = result.status === 'PASS' ? '[PASS]' : result.status === 'SKIP' ? '[SKIP]' : '[FAIL]';
  console.log(`${symbol} ${gate}: ${result.passed}/${result.passed + result.failed} passed`);
}
console.log('\n  Total tests: ' + (totalPassed + totalFailed));
console.log('  Passed: ' + totalPassed);
console.log('  Failed: ' + totalFailed);
console.log('='.repeat(60));

if (totalFailed > 0) {
  console.error('[SUITE FAIL] ' + totalFailed + ' test(s) failed');
  process.exit(1);
} else {
  console.log('[SUITE PASS] All notification contract tests passed');
  process.exit(0);
}
