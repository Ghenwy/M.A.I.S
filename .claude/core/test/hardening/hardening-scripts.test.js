#!/usr/bin/env node
/**
 * MAIS+ Hardening Scripts Test Suite
 *
 * Tests:
 * - script-usage-audit.js
 * - hook-health.js
 * - drift-detector.js
 * - framework-health.js
 * - release-gate.js
 */

const path = require('path');
const { execSync } = require('child_process');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const HARDENING_DIR = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening');

let testsRun = 0;
let testsPassed = 0;
let testsFailed = 0;
const failures = [];

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function runTest(name, fn) {
  testsRun++;
  try {
    fn();
    testsPassed++;
    console.log(`  [PASS] ${name}`);
  } catch (e) {
    testsFailed++;
    failures.push({ name, error: e.message });
    console.log(`  [FAIL] ${name}: ${e.message}`);
  }
}

function parseJsonOutput(text) {
  try {
    return JSON.parse(text.trim());
  } catch (e) {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch (e2) {
      return null;
    }
  }
}

function runScript(scriptName, args = '') {
  const fullPath = path.join(HARDENING_DIR, scriptName);
  try {
    const output = execSync(`node "${fullPath}" ${args}`, {
      cwd: PROJECT_ROOT,
      encoding: 'utf8',
      timeout: 120000,
      shell: true
    });
    return {
      success: true,
      output,
      json: parseJsonOutput(output),
      exitCode: 0
    };
  } catch (e) {
    const stdout = e.stdout || '';
    return {
      success: false,
      output: stdout,
      json: parseJsonOutput(stdout),
      exitCode: e.status || 1
    };
  }
}

function testScriptUsageAudit() {
  runTest('script-usage-audit returns summary with statuses', () => {
    const result = runScript('script-usage-audit.js', '--output json');
    assert(result.json, 'Should return JSON');
    assert(result.json.summary, 'Should contain summary');
    assert(result.json.summary.total_scripts > 0, 'Should detect scripts');
    assert(result.json.summary.by_status, 'Should contain by_status classification');
  });
}

function testHookHealth() {
  runTest('hook-health validates settings template', () => {
    const result = runScript('hook-health.js', '--settings .claude/settings.template.json --output json');
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.summary, 'Should contain summary');
    assert(typeof result.json.summary.integrity_percent === 'number', 'Should contain integrity_percent');
  });
}

function testDriftDetector() {
  runTest('drift-detector runs and returns issue matrix', () => {
    const result = runScript('drift-detector.js', '--source .claude/commands --runtime .claude/core/scripts --output json');
    assert(result.json, 'Should return JSON');
    assert(result.json.summary, 'Should contain summary');
    assert(Array.isArray(result.json.issues), 'Should contain issues array');
  });
}

function testFrameworkHealth() {
  runTest('framework-health returns gate and findings', () => {
    const result = runScript('framework-health.js', '--check hooks,scripts,drift,security --output json');
    assert(result.json, 'Should return JSON');
    assert(result.json.gate, 'Should contain gate');
    assert(Array.isArray(result.json.findings), 'Should contain findings');
  });
}

function testReleaseGate() {
  runTest('release-gate returns status and certification path', () => {
    const result = runScript('release-gate.js', '--profile production --output json');
    assert(result.json, 'Should return JSON');
    assert(result.json.gate, 'Should contain gate');
    assert(result.json.gate.status === 'PASS' || result.json.gate.status === 'BLOCK', 'Gate status should be PASS or BLOCK');
    assert(result.json.certification_path, 'Should contain certification path');
  });
}

function main() {
  console.log('========================================');
  console.log('MAIS+ Hardening Scripts Test Suite');
  console.log('========================================');

  testScriptUsageAudit();
  testHookHealth();
  testDriftDetector();
  testFrameworkHealth();
  testReleaseGate();

  console.log('\n========================================');
  console.log('TEST SUMMARY');
  console.log('========================================');
  console.log(`Total: ${testsRun}`);
  console.log(`Passed: ${testsPassed}`);
  console.log(`Failed: ${testsFailed}`);

  if (failures.length > 0) {
    console.log('\nFailures:');
    for (const failure of failures) {
      console.log(`  - ${failure.name}: ${failure.error}`);
    }
  }

  console.log('========================================');
  process.exit(testsFailed > 0 ? 1 : 0);
}

main();
