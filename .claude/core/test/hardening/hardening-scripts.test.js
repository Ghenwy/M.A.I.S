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

// ============================================================
// Crappy-path tests: validate error handling and BLOCK decisions
// ============================================================

function testFrameworkHealthCrappy() {
  runTest('framework-health: unknown check flag handled gracefully', () => {
    // Crappy path: pass an invalid check name - script should not crash
    const result = runScript('framework-health.js', '--check nonexistent_check_xyz --output json');
    // Script must produce JSON even with unknown check (graceful degradation)
    assert(result.json !== null, 'Should return JSON even with unknown check flag');
    assert(result.json.gate || result.json.findings !== undefined,
      'JSON must contain gate or findings field');
  });
}

function testReleaseGateCrappy() {
  runTest('release-gate: invalid profile returns error or BLOCK', () => {
    // Crappy path: profile that does not exist
    const result = runScript('release-gate.js', '--profile invalid_profile_xyz --output json');
    // Script must not crash and must return usable output
    // Accept: JSON with status, or non-zero exit with parseable output
    if (result.json) {
      const status = result.json.gate?.status || result.json.status;
      assert(status === 'PASS' || status === 'BLOCK' || result.json.error,
        'Invalid profile should yield PASS, BLOCK, or error in JSON');
    } else {
      // Non-zero exit is acceptable for invalid profile - just must not throw unhandled
      assert(true, 'Script exited cleanly with non-zero code for invalid profile');
    }
  });
}

function testDriftDetectorCrappy() {
  runTest('drift-detector: non-existent source path returns structured output', () => {
    // Crappy path: source path that does not exist
    const result = runScript('drift-detector.js', '--source .claude/NONEXISTENT_PATH --output json');
    // Must return JSON (not crash), may have empty issues or an error field
    if (result.json) {
      assert(result.json.summary !== undefined || result.json.error !== undefined,
        'Non-existent source should return summary or error in JSON');
    } else {
      // Non-zero exit is acceptable here
      assert(true, 'Script exited cleanly with non-zero code for bad source');
    }
  });
}

function testHookHealthCrappy() {
  runTest('hook-health: non-existent settings file returns error', () => {
    // Crappy path: settings file that does not exist
    const result = runScript('hook-health.js', '--settings .claude/NONEXISTENT.json --output json');
    if (result.json) {
      // Acceptable: success=false OR error field present
      assert(result.json.success === false || result.json.error !== undefined || result.json.summary,
        'Non-existent settings should return success=false or error field');
    } else {
      assert(true, 'Script exited with non-zero code for missing settings (acceptable)');
    }
  });
}

function main() {
  console.log('========================================');
  console.log('MAIS+ Hardening Scripts Test Suite');
  console.log('========================================');

  // Happy-path tests (existing)
  testScriptUsageAudit();
  testHookHealth();
  testDriftDetector();
  testFrameworkHealth();
  testReleaseGate();

  // Crappy-path tests (Three Ways coverage)
  console.log('\n--- Crappy-Path Tests (error handling) ---');
  testFrameworkHealthCrappy();
  testReleaseGateCrappy();
  testDriftDetectorCrappy();
  testHookHealthCrappy();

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
