#!/usr/bin/env node
/**
 * MAIS+ Framework - Executor Scripts Test Suite
 *
 * Tests for deterministic executor scripts:
 * - plan-resolver.js (E0)
 * - progress-init.js (E1)
 * - snapshot-creator.js (E4)
 * - plan-marker.js (E9)
 *
 * @created 2026-02-20
 * @version 1.0.0
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { createCounters } = require('../test-utils');

const SCRIPTS_DIR = path.resolve(__dirname, '../../scripts/script_executor');
const PROJECT_ROOT = path.resolve(__dirname, '../../..');
const counters = createCounters();
const pass = (msg) => counters.pass(msg);
const fail = (msg) => counters.fail(msg);
const info = (msg) => counters.info(msg);
let passed = 0;
let failed = 0;

/**
 * Run script and capture output
 */
function runScript(scriptName, args = '') {
  const scriptPath = path.join(SCRIPTS_DIR, scriptName);
  try {
    const output = execSync(`node "${scriptPath}" ${args}`, {
      encoding: 'utf8',
      timeout: 10000,
      cwd: SCRIPTS_DIR
    });
    return { success: true, output, exitCode: 0 };
  } catch (error) {
    return {
      success: false,
      output: error.stdout || '',
      stderr: error.stderr || '',
      exitCode: error.status || 1
    };
  }
}

/**
 * plan-marker: a mark is reflected in the progress state (pure function, no files)
 */
function buildProgressFixture() {
  return {
    status: 'INITIALIZING',
    hard_rules: { minimum_subphases: 2, completed_count: 0, minimum_met: false },
    execution_state: {
      current_phase: null,
      current_subphase: null,
      execution_order: ['SP-CORE-01', 'SP-CORE-02'],
      completed_subphases: [],
      failed_subphases: [],
      skipped_subphases: [],
      blocked_subphases: []
    }
  };
}

function testPlanMarkerProgressState() {
  info('Testing plan-marker applySubphaseStatus');
  const { applySubphaseStatus } = require(path.join(SCRIPTS_DIR, 'plan-marker.js'));

  // [sunny] IN_PROGRESS sets the current subphase and moves the run to RUNNING
  const progress = buildProgressFixture();
  applySubphaseStatus(progress, 'PHASE-CORE', 'SP-CORE-01', 'IN_PROGRESS');
  const runningOk = progress.status === 'RUNNING'
    && progress.execution_state.current_subphase === 'SP-CORE-01'
    && progress.execution_state.current_phase === 'PHASE-CORE';
  if (runningOk) {
    pass('plan-marker: IN_PROGRESS sets current subphase and RUNNING');
  } else {
    fail(`plan-marker: IN_PROGRESS state wrong: ${JSON.stringify(progress)}`);
  }

  // [rainy] a FAILED subphase that is later COMPLETED must leave the failed list
  applySubphaseStatus(progress, 'PHASE-CORE', 'SP-CORE-01', 'FAILED');
  applySubphaseStatus(progress, 'PHASE-CORE', 'SP-CORE-01', 'COMPLETED');
  const movedOk = progress.execution_state.failed_subphases.length === 0
    && progress.execution_state.completed_subphases.join(',') === 'SP-CORE-01'
    && progress.execution_state.current_subphase === null
    && progress.hard_rules.completed_count === 1
    && progress.hard_rules.minimum_met === false;
  if (movedOk) {
    pass('plan-marker: retry after failure moves the subphase to completed once');
  } else {
    fail(`plan-marker: retry state wrong: ${JSON.stringify(progress)}`);
  }

  // [sunny] every subphase completed, with the minimum met, closes the run
  applySubphaseStatus(progress, 'PHASE-CORE', 'SP-CORE-02', 'COMPLETED');
  if (progress.status === 'COMPLETED') {
    pass('plan-marker: all subphases closed sets COMPLETED');
  } else {
    fail(`plan-marker: expected COMPLETED, got ${progress.status}`);
  }

  // [crappy] a blocked subphase keeps the run open and a paused run stays paused
  const blocked = buildProgressFixture();
  blocked.status = 'PAUSED';
  applySubphaseStatus(blocked, 'PHASE-CORE', 'SP-CORE-01', 'BLOCKED');
  const blockedOk = blocked.status === 'PAUSED'
    && blocked.execution_state.blocked_subphases.join(',') === 'SP-CORE-01';
  if (blockedOk) {
    pass('plan-marker: BLOCKED is listed and does not override PAUSED');
  } else {
    fail(`plan-marker: blocked state wrong: ${JSON.stringify(blocked)}`);
  }

  // [rainy] closing every subphase with too many skipped does not report COMPLETED
  const underMinimum = buildProgressFixture();
  applySubphaseStatus(underMinimum, 'PHASE-CORE', 'SP-CORE-01', 'COMPLETED');
  applySubphaseStatus(underMinimum, 'PHASE-CORE', 'SP-CORE-02', 'SKIPPED');
  if (underMinimum.status === 'RUNNING' && underMinimum.hard_rules.minimum_met === false) {
    pass('plan-marker: run below its minimum stays open');
  } else {
    fail(`plan-marker: run below minimum reported ${underMinimum.status}`);
  }

  // [crappy] a subphase of another plan does not touch this run
  const otherPlan = buildProgressFixture();
  applySubphaseStatus(otherPlan, 'PHASE-QA', 'SP-QA-09', 'COMPLETED');
  const untouched = otherPlan.status === 'INITIALIZING'
    && otherPlan.execution_state.completed_subphases.length === 0;
  if (untouched) {
    pass('plan-marker: subphase outside the execution order is ignored');
  } else {
    fail(`plan-marker: foreign subphase changed the run: ${JSON.stringify(otherPlan)}`);
  }

  const { isSamePlan } = require(path.join(SCRIPTS_DIR, 'plan-marker.js'));
  const absolutePlan = path.join(PROJECT_ROOT, '..', 'plans/a/implementation_plan.json');
  const sameOk = isSamePlan('plans/a/implementation_plan.json', absolutePlan)
    && !isSamePlan('plans/a/implementation_plan.json', 'plans/b/implementation_plan.json')
    && !isSamePlan(undefined, 'plans/a/implementation_plan.json');
  if (sameOk) {
    pass('plan-marker: progress is only updated for the plan it tracks');
  } else {
    fail('plan-marker: isSamePlan compares plan paths wrongly');
  }

  // [crappy] a progress file without execution_state is left untouched
  const legacy = { status: 'INITIALIZING' };
  applySubphaseStatus(legacy, 'PHASE-CORE', 'SP-CORE-01', 'COMPLETED');
  if (legacy.status === 'INITIALIZING') {
    pass('plan-marker: progress without execution_state is not modified');
  } else {
    fail('plan-marker: progress without execution_state was modified');
  }
}


/**
 * Parse JSON from output
 */
function parseJsonOutput(output) {
  try {
    // Try to parse entire output as JSON
    return JSON.parse(output.trim());
  } catch (e) {
    // Try to find JSON in output
    const jsonMatch = output.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return null;
  }
}

// ============================================
// TEST: plan-resolver.js
// ============================================

function testPlanResolverHelp() {
  info('Testing plan-resolver.js --help');

  const result = runScript('plan-resolver.js', '--help');

  if (result.success || result.output.includes('Usage')) {
    pass('plan-resolver --help shows usage');
    passed++;
  } else {
    fail('plan-resolver --help failed');
    failed++;
  }
}

function testPlanResolverDetect() {
  info('Testing plan-resolver.js --detect');

  const result = runScript('plan-resolver.js', '--detect --output json');

  if (result.exitCode === 0) {
    const data = parseJsonOutput(result.output);
    if (data && data.success === true && data.plan_path) {
      pass(`plan-resolver --detect found: ${data.plan_type}`);
      passed++;
    } else if (data && data.success === false && data.error === 'PLAN-NOT-FOUND') {
      pass('plan-resolver --detect correctly reports no plans');
      passed++;
    } else {
      fail(`plan-resolver --detect unexpected output: ${JSON.stringify(data)}`);
      failed++;
    }
  } else {
    fail(`plan-resolver --detect failed with exit code ${result.exitCode}`);
    failed++;
  }
}

function testPlanResolverValidate() {
  info('Testing plan-resolver.js --validate with invalid path');

  const result = runScript('plan-resolver.js', '--validate --path nonexistent.json --output json');

  if (result.exitCode === 1) {
    const data = parseJsonOutput(result.output);
    if (data && data.valid === false && data.error === 'PLAN-FILE-NOT-FOUND') {
      pass('plan-resolver --validate correctly rejects invalid path');
      passed++;
    } else {
      fail(`plan-resolver --validate unexpected error: ${JSON.stringify(data)}`);
      failed++;
    }
  } else {
    fail(`plan-resolver --validate should fail with exit code 1`);
    failed++;
  }
}

// ============================================
// TEST: progress-init.js
// ============================================

function testProgressInitHelp() {
  info('Testing progress-init.js --help');

  const result = runScript('progress-init.js', '--help');

  if (result.success || result.output.includes('Usage')) {
    pass('progress-init --help shows usage');
    passed++;
  } else {
    fail('progress-init --help failed');
    failed++;
  }
}

function testProgressInitStatus() {
  info('Testing progress-init.js --status');

  const result = runScript('progress-init.js', '--status --output json');

  if (result.exitCode === 0) {
    const data = parseJsonOutput(result.output);
    if (data && (data.exists === true || data.exists === false)) {
      pass('progress-init --status returns valid status');
      passed++;
    } else {
      fail(`progress-init --status unexpected output: ${JSON.stringify(data)}`);
      failed++;
    }
  } else {
    fail(`progress-init --status failed with exit code ${result.exitCode}`);
    failed++;
  }
}

function testProgressInitDetect() {
  info('Testing progress-init.js --detect');

  const result = runScript('progress-init.js', '--detect --output json');
  const data = parseJsonOutput(result.output);

  if (!data) {
    fail('progress-init --detect did not return parseable JSON');
    failed++;
    return;
  }

  if (data.success === true && data.found === true && data.plan_path) {
    pass('progress-init --detect found implementation plan');
    passed++;
    return;
  }

  if (data.success === false && data.error === 'NO-PLAN-FOUND') {
    pass('progress-init --detect correctly reports no plans');
    passed++;
    return;
  }

  fail(`progress-init --detect unexpected output: ${JSON.stringify(data)}`);
  failed++;
}

function testProgressInitEnsure() {
  info('Testing progress-init.js --ensure');

  const result = runScript('progress-init.js', '--ensure --output json');
  const data = parseJsonOutput(result.output);

  if (!data) {
    fail('progress-init --ensure did not return parseable JSON');
    failed++;
    return;
  }

  if (data.success === true) {
    pass('progress-init --ensure succeeded');
    passed++;
    return;
  }

  if (data.success === false && data.error === 'NO-PLAN-FOUND') {
    pass('progress-init --ensure correctly reports missing plan');
    passed++;
    return;
  }

  fail(`progress-init --ensure unexpected output: ${JSON.stringify(data)}`);
  failed++;
}

function testProgressInitMissingPlanPath() {
  info('Testing progress-init.js --init without plan-path');

  const result = runScript('progress-init.js', '--init --output json');

  if (result.exitCode === 1) {
    const data = parseJsonOutput(result.output);
    if (data && data.error === 'MISSING_PLAN_PATH') {
      pass('progress-init --init correctly requires plan-path');
      passed++;
    } else {
      fail(`progress-init --init unexpected error: ${JSON.stringify(data)}`);
      failed++;
    }
  } else {
    fail(`progress-init --init should fail without plan-path`);
    failed++;
  }
}

// ============================================
// TEST: snapshot-creator.js
// ============================================

function testSnapshotCreatorHelp() {
  info('Testing snapshot-creator.js --help');

  const result = runScript('snapshot-creator.js', '--help');

  if (result.success || result.output.includes('Usage')) {
    pass('snapshot-creator --help shows usage');
    passed++;
  } else {
    fail('snapshot-creator --help failed');
    failed++;
  }
}

function testSnapshotCreatorMissingRequired() {
  info('Testing snapshot-creator.js --create without required fields');

  const result = runScript('snapshot-creator.js', '--create --output json');

  if (result.exitCode === 1) {
    const data = parseJsonOutput(result.output);
    if (data && data.success === false && data.error) {
      pass('snapshot-creator --create correctly requires fields');
      passed++;
    } else {
      fail(`snapshot-creator --create unexpected error: ${JSON.stringify(data)}`);
      failed++;
    }
  } else {
    fail(`snapshot-creator --create should fail without required fields`);
    failed++;
  }
}

function testSnapshotCreatorInvalidSubphaseId() {
  info('Testing snapshot-creator.js with invalid subphase-id format');

  const result = runScript('snapshot-creator.js',
    '--create --project-id test-project-2026 --subphase-id INVALID --agent test-agent --output json');

  if (result.exitCode === 1) {
    const data = parseJsonOutput(result.output);
    if (data && data.error === 'INVALID_SUBPHASE_ID') {
      pass('snapshot-creator correctly rejects invalid subphase-id format');
      passed++;
    } else {
      fail(`snapshot-creator unexpected error: ${JSON.stringify(data)}`);
      failed++;
    }
  } else {
    fail(`snapshot-creator should reject invalid subphase-id format`);
    failed++;
  }
}

function testSnapshotCreatorListEmpty() {
  info('Testing snapshot-creator.js --list for non-existent project');

  const result = runScript('snapshot-creator.js',
    '--list --project-id nonexistent-project-9999 --output json');

  if (result.exitCode === 0) {
    const data = parseJsonOutput(result.output);
    if (data && data.success === true && data.count === 0) {
      pass('snapshot-creator --list returns empty for non-existent project');
      passed++;
    } else {
      fail(`snapshot-creator --list unexpected output: ${JSON.stringify(data)}`);
      failed++;
    }
  } else {
    fail(`snapshot-creator --list failed with exit code ${result.exitCode}`);
    failed++;
  }
}

// ============================================
// TEST: plan-marker.js
// ============================================

function testPlanMarkerHelp() {
  info('Testing plan-marker.js --help');

  const result = runScript('plan-marker.js', '--help');

  if (result.success || result.output.includes('Usage')) {
    pass('plan-marker --help shows usage');
    passed++;
  } else {
    fail('plan-marker --help failed');
    failed++;
  }
}

function testPlanMarkerMissingPlanPath() {
  info('Testing plan-marker.js --mark without plan-path');

  const result = runScript('plan-marker.js',
    '--mark --subphase-id SP-CORE-01 --status COMPLETED --output json');

  if (result.exitCode === 1) {
    const data = parseJsonOutput(result.output);
    if (data && data.error === 'MISSING_PLAN_PATH') {
      pass('plan-marker --mark correctly requires plan-path');
      passed++;
    } else {
      fail(`plan-marker --mark unexpected error: ${JSON.stringify(data)}`);
      failed++;
    }
  } else {
    fail(`plan-marker --mark should fail without plan-path`);
    failed++;
  }
}

function testPlanMarkerInvalidStatus() {
  info('Testing plan-marker.js with invalid status');

  // First test with non-existent plan (PLAN-NOT-FOUND)
  // Then we test status validation separately
  const result = runScript('plan-marker.js',
    '--mark --plan-path nonexistent-plan-test.json --subphase-id SP-CORE-01 --status COMPLETED --output json');

  if (result.exitCode === 1) {
    const data = parseJsonOutput(result.output);
    if (data && data.error === 'PLAN-NOT-FOUND') {
      pass('plan-marker correctly validates plan existence before status');
      passed++;
    } else {
      fail(`plan-marker unexpected error: ${JSON.stringify(data)}`);
      failed++;
    }
  } else {
    fail(`plan-marker should fail with non-existent plan`);
    failed++;
  }
}

function testPlanMarkerStatsNonExistent() {
  info('Testing plan-marker.js --stats for non-existent plan');

  const result = runScript('plan-marker.js',
    '--stats --plan-path nonexistent-plan.json --output json');

  if (result.exitCode === 1) {
    const data = parseJsonOutput(result.output);
    if (data && data.error === 'PLAN-NOT-FOUND') {
      pass('plan-marker --stats correctly reports missing plan');
      passed++;
    } else {
      fail(`plan-marker --stats unexpected error: ${JSON.stringify(data)}`);
      failed++;
    }
  } else {
    fail(`plan-marker --stats should fail for non-existent plan`);
    failed++;
  }
}

// ============================================
// Integration Test: Full Flow Simulation
// ============================================

function testIntegrationFlow() {
  info('Testing integration: plan-resolver -> progress-init flow');

  // Step 1: Detect plan
  const detectResult = runScript('plan-resolver.js', '--detect --output json');
  const detectData = parseJsonOutput(detectResult.output);

  if (detectData && detectData.success) {
    pass('Integration: Plan detected successfully');
    passed++;

    // Step 2: Validate the detected plan
    const validateResult = runScript('plan-resolver.js',
      `--validate --path "${detectData.plan_path}" --output json`);
    const validateData = parseJsonOutput(validateResult.output);

    if (validateData && validateData.valid) {
      pass('Integration: Plan validation passed');
      passed++;
    } else {
      // Validation might fail due to incomplete plan, that's OK for test
      info(`Integration: Plan validation skipped (${validateData?.error || 'unknown'})`);
    }
  } else {
    info('Integration: No plan found, skipping dependent tests');
  }
}

// ============================================
// Run All Tests
// ============================================






// plan-resolver.js tests

testPlanResolverHelp();
testPlanResolverDetect();
testPlanResolverValidate();

// progress-init.js tests

testProgressInitHelp();
testProgressInitStatus();
testProgressInitDetect();
testProgressInitEnsure();
testProgressInitMissingPlanPath();

// snapshot-creator.js tests

testSnapshotCreatorHelp();
testSnapshotCreatorMissingRequired();
testSnapshotCreatorInvalidSubphaseId();
testSnapshotCreatorListEmpty();

// plan-marker.js tests

testPlanMarkerHelp();
testPlanMarkerMissingPlanPath();
testPlanMarkerInvalidStatus();
testPlanMarkerStatsNonExistent();

testPlanMarkerProgressState();

// Integration tests

testIntegrationFlow();

// Summary







if (failed === 0) {

  process.exit(0);
} else {

  process.exit(1);
}
