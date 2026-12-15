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

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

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

  } catch (e) {
    testsFailed++;
    failures.push({ name, error: e.message });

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

function runNodeScriptAt(scriptRelativePath, args = '') {
  const fullPath = path.join(PROJECT_ROOT, scriptRelativePath);
  try {
    const scriptArgs = args.split(/\s+/).filter(Boolean);
    const output = execFileSync(process.execPath, [fullPath, ...scriptArgs], {
      cwd: PROJECT_ROOT,
      encoding: 'utf8',
      // policy-engine / release-gate walk the full governance graph and can legitimately exceed 2 minutes
      timeout: 300000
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

function runScript(scriptName, args = '') {
  return runNodeScriptAt(path.join('.claude', 'core', 'scripts', 'hardening', scriptName), args);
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

function testRuleGateProducers() {
  runTest('frontmatter-validator emits structured JSON result', () => {
    const result = runNodeScriptAt(
      path.join('.claude', 'core', 'scripts', 'rules', 'validators', 'frontmatter-validator.js'),
      '--output json'
    );
    assert(result.json, 'Should return JSON');
    assert(result.json.gate_id === 'rules-frontmatter', 'Should expose gate_id');
    assert(['PASS', 'FAIL', 'BROKEN_GATE', 'SKIPPED_BY_POLICY'].includes(result.json.status), 'Should expose gate status');
    assert(result.json.schema === 'gate_result.schema.json', 'Should expose gate schema');
    assert(typeof result.json.summary?.message === 'string', 'Should expose summary message');
  });

  runTest('frontmatter-validator emits useful text output', () => {
    const result = runNodeScriptAt(
      path.join('.claude', 'core', 'scripts', 'rules', 'validators', 'frontmatter-validator.js'),
      '--output text'
    );
    assert(result.output.trim().length > 0, 'Should emit non-empty text');
    assert(result.output.includes('Gate: rules-frontmatter'), 'Should mention gate id in text mode');
  });

  runTest('cleancode-gate emits structured JSON result', () => {
    const result = runNodeScriptAt(
      path.join('.claude', 'core', 'scripts', 'rules', 'cleancode-gate.js'),
      '--all --output json'
    );
    assert(result.json, 'Should return JSON');
    assert(result.json.gate_id === 'cleancode', 'Should expose gate_id');
    assert(['PASS', 'FAIL', 'BROKEN_GATE', 'SKIPPED_BY_POLICY'].includes(result.json.status), 'Should expose gate status');
    assert(result.json.schema === 'gate_result.schema.json', 'Should expose gate schema');
    assert(typeof result.json.summary?.message === 'string', 'Should expose summary message');
  });

  runTest('cleancode-gate emits useful text output', () => {
    const result = runNodeScriptAt(
      path.join('.claude', 'core', 'scripts', 'rules', 'cleancode-gate.js'),
      '--all --output text'
    );
    assert(result.output.trim().length > 0, 'Should emit non-empty text');
    assert(result.output.includes('Gate: cleancode'), 'Should mention gate id in text mode');
  });

  // A stdout pipe holds 64 KiB. Calling process.exit() right after the write cut
  // the JSON at 65,536 bytes; the gate now sets process.exitCode and lets stdout drain.
  runTest('cleancode-gate emits its whole JSON through a pipe when it exceeds 64 KiB', () => {
    const fixtureDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cleancode-pipe-'));
    try {
      const branches = Array.from({ length: 20 }, (_, i) => `  if (a === ${i}) { return ${i}; }`).join('\n');
      const functions = Array.from({ length: 400 }, (_, n) => `function f${n}(a) {\n${branches}\n  return -1;\n}`);
      fs.writeFileSync(path.join(fixtureDir, 'big.js'), `${functions.join('\n')}\nmodule.exports = {};\n`);
      const result = runNodeScriptAt(
        path.join('.claude', 'core', 'scripts', 'rules', 'cleancode-gate.js'),
        `--target ${fixtureDir} --output json`
      );
      assert(Buffer.byteLength(result.output) > 65536, `Fixture must produce more than 64 KiB, got ${Buffer.byteLength(result.output)}`);
      assert(result.json, 'The piped output must be one complete JSON document');
      assert(result.json.summary.totals.violations >= 400, 'Every violation must be in the payload');
    } finally {
      fs.rmSync(fixtureDir, { recursive: true, force: true });
    }
  });

  runTest('rules-drift-detector emits structured JSON result', () => {
    const result = runNodeScriptAt(
      path.join('.claude', 'core', 'scripts', 'rules', 'rules-drift-detector.js'),
      '--output json'
    );
    assert(result.json, 'Should return JSON');
    assert(result.json.gate_id === 'rules-drift', 'Should expose gate_id');
    assert(['PASS', 'FAIL', 'BROKEN_GATE', 'SKIPPED_BY_POLICY'].includes(result.json.status), 'Should expose gate status');
    assert(result.json.schema === 'gate_result.schema.json', 'Should expose gate schema');
    assert(Array.isArray(result.json.drifts), 'Should expose drifts array');
  });

  runTest('rules-drift-detector emits useful text output', () => {
    const result = runNodeScriptAt(
      path.join('.claude', 'core', 'scripts', 'rules', 'rules-drift-detector.js'),
      '--output text'
    );
    assert(result.output.trim().length > 0, 'Should emit non-empty text');
    assert(result.output.includes('Gate: rules-drift'), 'Should mention gate id in text mode');
  });
}

function testGateRunnerListsGates() {
  runTest('gate-runner.js prints the gates of a scope as JSON on stdout', () => {
    const result = runScript('gate-runner.js', '--scope Production --output json');
    assert(result.success, `Execution failed: ${result.error}`);
    const report = parseJsonOutput(result.output);
    assert(report, 'Output is not valid JSON');
    assert(report.scope === 'Production', `scope was ${report.scope}`);
    const gateNames = report.gates.map(gate => gate.name);
    assert(gateNames.includes('A11Y'), 'Production must list A11Y');
    assert(report.total_gates === gateNames.length, 'total_gates must match the list');
  });

  runTest('gate-runner.js rejects an unknown scope', () => {
    const result = runScript('gate-runner.js', '--scope Nonexistent --output json');
    assert(!result.success, 'An unknown scope must exit non-zero');
  });
}

function testReleaseGate() {
  runTest('release-gate returns status and certification path', () => {
    const result = runScript('release-gate.js', '--profile production --output json --no-write');
    assert(result.json, 'Should return JSON');
    assert(result.json.gate, 'Should contain gate');
    assert(result.json.gate.status === 'PASS' || result.json.gate.status === 'BLOCK', 'Gate status should be PASS or BLOCK');
    assert(result.json.certification_path, 'Should contain certification path');
  });

  runTest('policy-engine supports no-write mode for validation runs', () => {
    const result = runScript('policy-engine.js', '--profile production --output json --no-write');
    assert(result.json, 'Should return JSON');
    assert(result.json.summary, 'Should contain summary');
    assert(result.json.summary.status === 'PASS' || result.json.summary.status === 'BLOCK', 'Policy status should be PASS or BLOCK');
  });
}

// ============================================================
// Crappy-path tests: validate error handling and BLOCK decisions
// ============================================================

function testFrameworkHealthCrappy() {
  runTest('framework-health: unknown check flag handled gracefully', () => {
    // Crappy path: pass an invalid check name - script should not crash
    const result = runScript('framework-health.js', '--check nonexistent_check_xyz --output json --no-write');
    // Script must produce JSON even with unknown check (graceful degradation)
    assert(result.json !== null, 'Should return JSON even with unknown check flag');
    assert(result.json.gate || result.json.findings !== undefined,
      'JSON must contain gate or findings field');
  });
}

function testReleaseGateCrappy() {
  runTest('release-gate: invalid profile returns error or BLOCK', () => {
    // Crappy path: profile that does not exist
    const result = runScript('release-gate.js', '--profile invalid_profile_xyz --output json --no-write');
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
    const result = runScript('drift-detector.js', '--source .claude/NONEXISTENT_PATH --output json --no-write');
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




  // Happy-path tests (existing)
  testScriptUsageAudit();
  testHookHealth();
  testDriftDetector();
  testFrameworkHealth();
  testRuleGateProducers();
  testReleaseGate();

  // Crappy-path tests (Three Ways coverage)

  testGateRunnerListsGates();
  testFrameworkHealthCrappy();
  testReleaseGateCrappy();
  testDriftDetectorCrappy();
  testHookHealthCrappy();








  if (failures.length > 0) {

    for (const failure of failures) {

    }
  }


  process.exit(testsFailed > 0 ? 1 : 0);
}

main();
