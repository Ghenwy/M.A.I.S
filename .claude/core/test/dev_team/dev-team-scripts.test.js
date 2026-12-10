/**
 * MAIS+ Dev Team Scripts Test Suite v1.1
 * Tests for pipeline scripts: init, state, verify, convergence, resume, artifacts, finalize
 * Includes tests for recovery strategies: RETRY, SKIP, SIMPLIFY, ROLLBACK, ESCALATE
 *
 * Usage: node .claude/core/test/runner.js --suite=devTeamScripts
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

// Paths
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'script_dev_team');
const TEST_TEMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-dev-team-'));

// Test utilities
let testsRun = 0;
let testsPassed = 0;
let testsFailed = 0;
const failures = [];
let tempArgCounter = 0;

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

// Splits an argument string on spaces, keeping "double quoted" values whole,
// so scripts run without a shell.
function splitArgs(args) {
  const tokens = [];
  const tokenPattern = /"([^"]*)"|(\S+)/g;
  let match = tokenPattern.exec(args);
  while (match) {
    const token = match[1] !== undefined ? match[1] : match[2];
    tokens.push(token);
    match = tokenPattern.exec(args);
  }
  return tokens;
}

function runScript(scriptName, args) {
  const scriptPath = path.join(SCRIPTS_DIR, scriptName);
  const scriptArgs = [scriptPath, ...splitArgs(args), '--output', 'json'];
  const result = spawnSync(process.execPath, scriptArgs, {
    encoding: 'utf8',
    timeout: 30000,
    cwd: PROJECT_ROOT
  });
  const output = `${result.stdout || ''}${result.stderr || ''}`;
  const success = result.status === 0;
  return { success, output, json: tryParseJson(output || '{}') };
}

// Helper to write JSON to temp file and return path for --data argument
function writeJsonArg(jsonData, name) {
  tempArgCounter++;
  const tempFile = path.join(TEST_TEMP_DIR, `arg_${name}_${process.pid}_${tempArgCounter}.json`);
  if (!fs.existsSync(TEST_TEMP_DIR)) {
    fs.mkdirSync(TEST_TEMP_DIR, { recursive: true });
  }
  fs.writeFileSync(tempFile, JSON.stringify(jsonData));
  return tempFile;
}

// Helper to read JSON from file (for scripts that accept file paths)
function readJsonFile(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (e) {
    return null;
  }
}

function tryParseJson(text) {
  try {
    // Extract JSON from output (may have other text)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return null;
  } catch (e) {
    return null;
  }
}

function setupTestEnv() {
  // Create temp directory
  if (!fs.existsSync(TEST_TEMP_DIR)) {
    fs.mkdirSync(TEST_TEMP_DIR, { recursive: true });
  }

  // Create test pipeline directory
  const testPipelineDir = path.join(TEST_TEMP_DIR, 'PIPE-TEST-0001');
  if (!fs.existsSync(testPipelineDir)) {
    fs.mkdirSync(testPipelineDir, { recursive: true });
  }

  return testPipelineDir;
}

function cleanupTestEnv() {
  // Clean up temp directory
  if (fs.existsSync(TEST_TEMP_DIR)) {
    try {
      fs.rmSync(TEST_TEMP_DIR, { recursive: true, force: true });
    } catch (e) {
      // Ignore cleanup errors
    }
  }
}

function ensureStateParent(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

// ============================================================
// TEST SUITE: pipeline-init.js
// ============================================================
function testPipelineInit() {


  runTest('--help returns usage', () => {
    const result = runScript('pipeline-init.js', '--help');
    assert(result.output.includes('Usage') || result.output.includes('MAIS+'), 'Help should show usage');
  });

  runTest('--sequence returns sequence info', () => {
    const result = runScript('pipeline-init.js', '--sequence');
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(typeof result.json.last_sequence === 'number', 'Should have last_sequence');
  });

  runTest('--list returns pipelines array', () => {
    const result = runScript('pipeline-init.js', '--list');
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(Array.isArray(result.json.pipelines), 'Should have pipelines array');
  });

  runTest('--detect-orphans returns orphans array', () => {
    const result = runScript('pipeline-init.js', '--detect-orphans');
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(typeof result.json.has_orphans === 'boolean', 'Should have has_orphans');
  });

  runTest('--init creates valid pipeline ID', () => {
    const result = runScript('pipeline-init.js', '--init --project-name "TestProject"');
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.pipeline_id, 'Should have pipeline_id');
    assert(/^PIPE-[A-Z0-9]{4}-\d{4}$/.test(result.json.pipeline_id), 'Pipeline ID format: PIPE-XXXX-NNNN');
  });
}

// ============================================================
// TEST SUITE: pipeline-state.js
// ============================================================
function testPipelineState() {


  const testDir = setupTestEnv();
  const statePath = path.join(testDir, 'test_state.json');

  const testState = {
    pipeline_id: 'PIPE-TEST-0001',
    metadata: { created: new Date().toISOString() },
    state: { current_step: 'IDLE' },
    steps: { prd: { status: 'pending' } },
    history: []
  };

  runTest('--save creates state file', () => {
    const dataFile = writeJsonArg(testState, 'state');
    const result = runScript('pipeline-state.js', `--save --path "${statePath}" --data "${dataFile}"`);
    assert(result.json, 'Should return JSON: ' + result.output);
    assert(result.json.success === true, 'Should succeed: ' + (result.json.message || ''));
    assert(fs.existsSync(statePath), 'State file should exist');
  });

  runTest('--load reads state file', () => {
    // First save using file path
    const dataFile = writeJsonArg(testState, 'state2');
    runScript('pipeline-state.js', `--save --path "${statePath}" --data "${dataFile}"`);
    // Then load
    const result = runScript('pipeline-state.js', `--load --path "${statePath}"`);
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.state.pipeline_id === 'PIPE-TEST-0001', 'Should load correct state');
  });

  runTest('--update-step modifies step status', () => {
    // First save using file path
    const dataFile = writeJsonArg(testState, 'state3');
    runScript('pipeline-state.js', `--save --path "${statePath}" --data "${dataFile}"`);
    // Update step
    const result = runScript('pipeline-state.js', `--update-step --path "${statePath}" --step prd --status running`);
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.new_status === 'running', 'Status should be running');
  });

  runTest('--add-history appends to history', () => {
    // First save using file path
    const dataFile = writeJsonArg(testState, 'state4');
    runScript('pipeline-state.js', `--save --path "${statePath}" --data "${dataFile}"`);
    // Add history
    const result = runScript('pipeline-state.js', `--add-history --path "${statePath}" --event started --step prd --message "TestMessage"`);
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.entry, 'Should have entry');
  });

  runTest('--update-loop increments iteration', () => {
    // First save with loop control using file path
    const stateWithLoop = { ...testState, context: { pipeline_loop_control: { current_iteration: 0, max_iterations: 5 } } };
    const dataFile = writeJsonArg(stateWithLoop, 'state5');
    runScript('pipeline-state.js', `--save --path "${statePath}" --data "${dataFile}"`);
    // Update loop
    const result = runScript('pipeline-state.js', `--update-loop --path "${statePath}" --increment`);
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.current_iteration === 1, 'Iteration should be 1');
  });

  cleanupTestEnv();
}

// ============================================================
// TEST SUITE: pipeline-verify.js
// ============================================================
function testPipelineVerify() {


  runTest('--help returns usage', () => {
    const result = runScript('pipeline-verify.js', '--help');
    assert(result.output.includes('Usage') || result.output.includes('MAIS+'), 'Help should show usage');
  });

  runTest('--detect-stack identifies nodejs', () => {
    const result = runScript('pipeline-verify.js', `--detect-stack --target-path "${PROJECT_ROOT}"`);
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.stack === 'nodejs', 'Should detect nodejs stack');
  });

  runTest('--compute-signature generates consistent hash', () => {
    const result = runScript('pipeline-verify.js', '--compute-signature --build true --tests true --error "test error"');
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.signature, 'Should have signature');
    assert(result.json.signature.startsWith('sha256:'), 'Signature should start with sha256:');
  });

  runTest('signature is deterministic', () => {
    const result1 = runScript('pipeline-verify.js', '--compute-signature --build true --tests true');
    const result2 = runScript('pipeline-verify.js', '--compute-signature --build true --tests true');
    assert(result1.json.signature === result2.json.signature, 'Same inputs should produce same signature');
  });

  runTest('--verify without measured results reports NOT_VERIFIED', () => {
    const result = runScript('pipeline-verify.js', `--verify --target-path "${PROJECT_ROOT}"`);
    assert(result.json, 'Should return JSON');
    assert(result.json.success === false, 'Should not succeed without measurements');
    assert(result.json.error === 'RUNNABILITY_GAP', 'Should declare RUNNABILITY_GAP');
    assert(result.json.status === 'NOT_VERIFIED', 'Should have NOT_VERIFIED status');
    assert(result.json.metrics.measured === false, 'Should flag metrics as not measured');
    assert(result.json.metrics.build_passed === false, 'Should not report a passing build');
    assert(result.json.metrics.tests_passed === false, 'Should not report passing tests');
  });

  runTest('--verify reports the measured results it is given', () => {
    const verifyArgs = `--verify --target-path "${PROJECT_ROOT}"`;
    const passing = runScript('pipeline-verify.js', `${verifyArgs} --build true --tests true`);
    assert(passing.json.success === true, 'Should succeed with measurements');
    assert(passing.json.status === 'PASS', 'Should PASS when build and tests passed');
    assert(passing.json.metrics.measured === true, 'Should flag metrics as measured');
    const failing = runScript('pipeline-verify.js', `${verifyArgs} --build true --tests false`);
    assert(failing.json.status === 'FAIL', 'Should FAIL when tests failed');
    assert(failing.json.metrics.build_passed === true, 'Should keep the build result');
    assert(failing.json.metrics.tests_passed === false, 'Should keep the tests result');
  });

  runTest('--verify is deterministic for the same inputs', () => {
    const verifyArgs = `--verify --target-path "${PROJECT_ROOT}" --build true --tests true`;
    const statuses = [];
    for (let attempt = 0; attempt < 5; attempt++) {
      const result = runScript('pipeline-verify.js', verifyArgs);
      statuses.push(result.json.status);
    }
    const distinctStatuses = new Set(statuses);
    assert(distinctStatuses.size === 1, 'Same inputs should produce the same status');
  });
}

// ============================================================
// TEST SUITE: pipeline-convergence.js
// ============================================================
function testPipelineConvergence() {


  runTest('--compute-signature generates hash', () => {
    const result = runScript('pipeline-convergence.js', '--compute-signature --build false --tests false --error "build failed"');
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.signature, 'Should have signature');
  });

  runTest('--check-stagnation detects stagnation', () => {
    const sig = runScript('pipeline-convergence.js', '--compute-signature --build false --tests false').json.signature;
    const result = runScript('pipeline-convergence.js', `--check-stagnation --current ${sig} --last ${sig} --threshold 3`);
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.is_stagnated === false, 'First match should not be stagnated');
  });

  runTest('different signatures reset stagnation', () => {
    const sig1 = runScript('pipeline-convergence.js', '--compute-signature --build false --tests false').json.signature;
    const sig2 = runScript('pipeline-convergence.js', '--compute-signature --build true --tests false').json.signature;
    const result = runScript('pipeline-convergence.js', `--check-stagnation --current ${sig1} --last ${sig2} --threshold 3`);
    assert(result.json.stagnation_count === 0, 'Different signatures should reset stagnation');
  });

  runTest('--should-rollback detects regression', () => {
    const beforeFile = writeJsonArg({ metrics: { build_passed: true, tests_passed: true }, errors: [] }, 'before');
    const afterFile = writeJsonArg({ metrics: { build_passed: false, tests_passed: true }, errors: [] }, 'after');
    const result = runScript('pipeline-convergence.js', `--should-rollback --before "${beforeFile}" --after "${afterFile}"`);
    assert(result.json, 'Should return JSON: ' + result.output);
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.should_rollback === true, 'Should detect regression');
  });

  // Recovery strategies tests
  runTest('--decide-recovery selects RETRY when retries available', () => {
    const state = {
      pipeline_id: 'TEST',
      metadata: { scope: 'MVP' },
      steps: { fixer: { status: 'failed', retries: 1 } },
      context: { pipeline_loop_control: { current_iteration: 2, max_iterations: 5, stagnation_count: 0 } },
      history: [{ event: 'started' }]
    };
    const stateFile = writeJsonArg(state, 'recovery_retry');
    const result = runScript('pipeline-convergence.js', `--decide-recovery --state-path "${stateFile}" --step fixer`);
    assert(result.json, 'Should return JSON: ' + result.output);
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.action === 'RETRY', 'Should select RETRY when retries available');
  });

  runTest('--decide-recovery selects SKIP for skippable steps', () => {
    const state = {
      pipeline_id: 'TEST',
      metadata: { scope: 'MVP', options: { max_retries: 1 } },
      steps: { analyst: { status: 'failed', retries: 2 } },
      context: { pipeline_loop_control: { current_iteration: 2, max_iterations: 5, stagnation_count: 0 } },
      history: [{ event: 'started' }]
    };
    const stateFile = writeJsonArg(state, 'recovery_skip');
    const result = runScript('pipeline-convergence.js', `--decide-recovery --state-path "${stateFile}" --step analyst`);
    assert(result.json, 'Should return JSON: ' + result.output);
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.action === 'SKIP', 'Should select SKIP for skippable step after max retries');
  });

  runTest('--decide-recovery rejects SKIP for core steps', () => {
    const state = {
      pipeline_id: 'TEST',
      metadata: { scope: 'MVP', options: { max_retries: 1 } },
      steps: { exec: { status: 'failed', retries: 2 } },
      context: { pipeline_loop_control: { current_iteration: 2, max_iterations: 5, stagnation_count: 0 } },
      history: [{ event: 'started' }]
    };
    const stateFile = writeJsonArg(state, 'recovery_core');
    const result = runScript('pipeline-convergence.js', `--decide-recovery --state-path "${stateFile}" --step exec`);
    assert(result.json, 'Should return JSON: ' + result.output);
    assert(result.json.success === true, 'Should succeed');
    // Core step should not get SKIP, should get SIMPLIFY or ESCALATE
    assert(result.json.action !== 'SKIP', 'Core step should not be skipped');
  });

  runTest('--decide-recovery selects SIMPLIFY when stagnation high', () => {
    const state = {
      pipeline_id: 'TEST',
      metadata: { scope: 'MVP+', options: { max_retries: 1 } },
      steps: { exec: { status: 'failed', retries: 3 } },
      context: { pipeline_loop_control: { current_iteration: 3, max_iterations: 5, stagnation_count: 2, stagnation_threshold: 3 } },
      history: [{ event: 'started' }, { event: 'failed' }]
    };
    const stateFile = writeJsonArg(state, 'recovery_simplify');
    const result = runScript('pipeline-convergence.js', `--decide-recovery --state-path "${stateFile}" --step exec`);
    assert(result.json, 'Should return JSON: ' + result.output);
    assert(result.json.success === true, 'Should succeed');
    // Should have SIMPLIFY available as an option
    const simplifyStrategy = result.json.strategies_tried.find(s => s.strategy === 'SIMPLIFY');
    assert(simplifyStrategy && simplifyStrategy.available === true, 'SIMPLIFY should be available');
  });

  runTest('--decide-recovery selects ESCALATE when max iterations reached', () => {
    const state = {
      pipeline_id: 'TEST',
      metadata: { scope: 'PoC', options: { max_retries: 1 } },
      steps: { fixer: { status: 'failed', retries: 3 } },
      context: { pipeline_loop_control: { current_iteration: 5, max_iterations: 5, stagnation_count: 3, stagnation_threshold: 3 } },
      history: []
    };
    const stateFile = writeJsonArg(state, 'recovery_escalate');
    const result = runScript('pipeline-convergence.js', `--decide-recovery --state-path "${stateFile}" --step fixer`);
    assert(result.json, 'Should return JSON: ' + result.output);
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.action === 'ESCALATE', 'Should ESCALATE when max iterations reached');
  });
}

// ============================================================
// TEST SUITE: pipeline-resume.js
// ============================================================
function testPipelineResume() {


  const testDir = setupTestEnv();
  const statePath = path.join(testDir, 'resume_test_state.json');

  const testState = {
    pipeline_id: 'PIPE-TEST-0001',
    metadata: { created: new Date().toISOString(), scope: 'MVP' },
    state: { current_step: 'VERIFY_FAILED', can_resume: true },
    steps: { prd: { status: 'complete' } },
    context: { pipeline_loop_control: { current_iteration: 2, max_iterations: 5 } }
  };

  runTest('--detect-step returns resume point', () => {
    ensureStateParent(statePath);
    fs.writeFileSync(statePath, JSON.stringify(testState));
    const result = runScript('pipeline-resume.js', `--detect-step --state-path "${statePath}"`);
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.resume_step, 'Should have resume_step');
    assert(result.json.action, 'Should have action');
  });

  runTest('VERIFY_FAILED resumes to D4', () => {
    testState.state.current_step = 'VERIFY_FAILED';
    ensureStateParent(statePath);
    fs.writeFileSync(statePath, JSON.stringify(testState));
    const result = runScript('pipeline-resume.js', `--detect-step --state-path "${statePath}"`);
    assert(result.json.resume_step === 'D4', 'VERIFY_FAILED should resume to D4');
    assert(result.json.action === 'LOOP', 'Action should be LOOP');
  });

  runTest('--find-latest returns pipelines', () => {
    const result = runScript('pipeline-resume.js', '--find-latest');
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(Array.isArray(result.json.pipelines), 'Should have pipelines array');
  });

  runTest('--validate-resumable checks state', () => {
    testState.state.can_resume = true;
    testState.state.current_step = 'ANALYST_RUNNING';
    ensureStateParent(statePath);
    fs.writeFileSync(statePath, JSON.stringify(testState));
    const result = runScript('pipeline-resume.js', `--validate-resumable --state-path "${statePath}"`);
    assert(result.json, 'Should return JSON');
    assert(result.json.is_resumable === true, 'Should be resumable');
  });

  cleanupTestEnv();
}

// ============================================================
// TEST SUITE: pipeline-artifacts.js
// ============================================================
function testPipelineArtifacts() {


  runTest('--detect-prd handles missing project-id', () => {
    const result = runScript('pipeline-artifacts.js', '--detect-prd');
    assert(result.json, 'Should return JSON');
    assert(result.json.success === false, 'Should fail without project-id');
    assert(result.json.error === 'MISSING-PROJECT-ID', 'Should have correct error');
  });

  runTest('--detect-plan handles missing project-id', () => {
    const result = runScript('pipeline-artifacts.js', '--detect-plan');
    assert(result.json, 'Should return JSON');
    assert(result.json.success === false, 'Should fail without project-id');
  });

  runTest('--validate-artifact checks file existence', () => {
    const result = runScript('pipeline-artifacts.js', '--validate-artifact --path "nonexistent.json" --type prd');
    assert(result.json, 'Should return JSON');
    assert(result.json.exists === false, 'Should not find nonexistent file');
  });

  runTest('--validate-artifact validates JSON', () => {
    const testDir = setupTestEnv();
    const validPath = path.join(testDir, 'valid.json');
    fs.writeFileSync(validPath, '{"test": true}');
    const result = runScript('pipeline-artifacts.js', `--validate-artifact --path "${validPath}" --type test`);
    assert(result.json, 'Should return JSON');
    assert(result.json.exists === true, 'Should find file');
    assert(result.json.is_valid === true, 'Should be valid JSON');
    cleanupTestEnv();
  });

  runTest('--apply-state-bridge handles missing manifest', () => {
    const result = runScript('pipeline-artifacts.js', '--apply-state-bridge --manifest ".claude/Framework/temp/missing-manifest.json"');
    assert(result.json, 'Should return JSON');
    assert(result.json.success === false, 'Should fail for missing manifest');
    assert(result.json.error === 'MANIFEST-NOT-FOUND', 'Should return MANIFEST-NOT-FOUND');
  });
}

// ============================================================
// TEST SUITE: pipeline-finalize.js
// ============================================================
function testPipelineFinalize() {


  const testDir = setupTestEnv();
  const statePath = path.join(testDir, 'finalize_test_state.json');

  const completeState = {
    pipeline_id: 'PIPE-TEST-0001',
    metadata: { created: new Date().toISOString(), scope: 'MVP' },
    state: { current_step: 'VERIFY_COMPLETE', can_resume: true },
    steps: {
      prd: { status: 'complete' },
      plan: { status: 'complete' },
      exec: { status: 'complete' },
      analyst: { status: 'complete' },
      fixer: { status: 'complete' },
      verify: { status: 'complete' }
    },
    context: {
      pipeline_loop_control: { current_iteration: 1, max_iterations: 5, stagnation_count: 0 },
      verify_results: { build_passed: true, tests_passed: true, tests_total: 10, tests_failed: 0 }
    },
    artifacts: { prd_path: 'test.json' }
  };

  runTest('--check-dod validates DoD', () => {
    ensureStateParent(statePath);
    fs.writeFileSync(statePath, JSON.stringify(completeState));
    const result = runScript('pipeline-finalize.js', `--check-dod --state-path "${statePath}"`);
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(Array.isArray(result.json.checks), 'Should have checks array');
    assert(typeof result.json.dod_passed === 'boolean', 'Should have dod_passed');
  });

  runTest('--generate-summary creates summary', () => {
    ensureStateParent(statePath);
    fs.writeFileSync(statePath, JSON.stringify(completeState));
    const result = runScript('pipeline-finalize.js', `--generate-summary --state-path "${statePath}"`);
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.summary, 'Should have summary');
    assert(result.json.summary.pipeline_id, 'Should have pipeline_id');
    assert(result.json.summary.quality, 'Should have quality');
  });

  runTest('--complete-pipeline updates state', () => {
    ensureStateParent(statePath);
    fs.writeFileSync(statePath, JSON.stringify(completeState));
    const result = runScript('pipeline-finalize.js', `--complete-pipeline --state-path "${statePath}"`);
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.status === 'PIPELINE_COMPLETE', 'Should be complete');
  });

  runTest('--abort-pipeline sets aborted state', () => {
    ensureStateParent(statePath);
    fs.writeFileSync(statePath, JSON.stringify(completeState));
    const result = runScript('pipeline-finalize.js', `--abort-pipeline --state-path "${statePath}" --reason "Test abort"`);
    assert(result.json, 'Should return JSON');
    assert(result.json.success === true, 'Should succeed');
    assert(result.json.status === 'ABORTED', 'Should be aborted');
    assert(result.json.reason === 'Test abort', 'Should have reason');
  });

  cleanupTestEnv();
}

// ============================================================
// MAIN
// ============================================================
function main() {




  // Run all test suites
  testPipelineInit();
  testPipelineState();
  testPipelineVerify();
  testPipelineConvergence();
  testPipelineResume();
  testPipelineArtifacts();
  testPipelineFinalize();

  // Summary
  console.log(`Results: ${testsPassed} passed, ${testsFailed} failed`);




  if (failures.length > 0) {
    failures.forEach(f => {
      console.error(`  FAIL: ${f.name}: ${f.error}`);
    });
  }



  // Exit with appropriate code
  process.exit(testsFailed > 0 ? 1 : 0);
}

main();
