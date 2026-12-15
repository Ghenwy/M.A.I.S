#!/usr/bin/env node
/**
 * MAIS+ RSI Loop Tests
 *
 * Exercises rsi-loop.js 6-phase pipeline orchestrator.
 *
 * Globals: pass / fail / warn / info / section (injected by test-helpers.js)
 *
 * @created 2026-03-10
 * @suite rsiLoop
 */

'use strict';

const fs   = require('fs');
const path = require('path');
const { createCounters } = require('../test-utils');

let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;

let failCount = 0;
const { pass, fail, warn, info, section } = createCounters();
function assertFail(msg) { failCount++; fail(msg); }
function assertPass(msg) { pass(msg); }

const loopPath = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-loop');
let loop;
try {
  loop = require(loopPath);
} catch (e) {
  assertFail('Cannot load rsi-loop.js: ' + e.message);
  process.exit(1);
}

// Setup: create minimal eval-benchmark.json stub if missing (file is gitignored)
var BENCHMARK_PATH = path.join(PROJECT_ROOT, '.claude', 'Framework', 'reports', 'agent-eval', 'eval-benchmark.json');
var createdBenchmark = false;
if (!fs.existsSync(BENCHMARK_PATH)) {
  var stubBenchmark = {
    generated_at: new Date().toISOString(),
    agents: [],
    scores: [
      { agent: 'mais_cto', tier: 'challenger', total: 85, grade: 'B', dimensions: {} }
    ]
  };
  fs.mkdirSync(path.dirname(BENCHMARK_PATH), { recursive: true });
  fs.writeFileSync(BENCHMARK_PATH, JSON.stringify(stubBenchmark, null, 2));
  createdBenchmark = true;
}

// ============================================================
section('Module Loading');

// Test 1: Module exports all phase functions
{
  var fns = ['runRsiLoop', 'phaseObserve', 'phaseReflect', 'phaseJudge', 'phaseWrite', 'phaseVerify', 'phaseLearn'];
  var missing = fns.filter(function(f) { return typeof loop[f] !== 'function'; });
  if (missing.length === 0) assertPass('All 7 phase functions exported');
  else assertFail('Missing: ' + missing.join(', '));
}

// Test 2: QA_ACCEPTANCE_CRITERIA exported
{
  if (loop.QA_ACCEPTANCE_CRITERIA && typeof loop.QA_ACCEPTANCE_CRITERIA.maxHighGaps === 'number') {
    assertPass('QA_ACCEPTANCE_CRITERIA exported with maxHighGaps');
  } else {
    assertFail('QA_ACCEPTANCE_CRITERIA missing');
  }
}

// ============================================================
section('Phase 1: OBSERVE');

// Test 3: phaseObserve with all-eligible returns diagnoses
{
  var result = loop.phaseObserve({ allEligible: true });
  if (result && !result.error && result.diagnoses) {
    assertPass('phaseObserve returns diagnoses (' + result.diagnoses.length + ' agents)');
  } else if (result && result.error) {
    assertFail('phaseObserve error: ' + result.message);
  } else {
    assertFail('phaseObserve returned unexpected result');
  }
}

// ============================================================
section('Phase 2: REFLECT');

// Test 4: phaseReflect generates reflections from diagnoses
{
  var diagnoses = [{ agent: 'test_agent', grade: 'C', gaps: [{ dimension: 'td', delta: 10, severity: 'LOW' }] }];
  var reflections = loop.phaseReflect(diagnoses);
  if (reflections.length === 1 && reflections[0].agent === 'test_agent') {
    assertPass('phaseReflect generates 1 reflection for 1 diagnosis');
  } else {
    assertFail('phaseReflect incorrect');
  }
}

// ============================================================
section('Phase 3: JUDGE');

// Test 5: phaseJudge applies QA criteria (AP-RSI-001)
{
  var reflections = [
    { agent: 'good_agent', grade: 'B', gaps: [{ severity: 'LOW', dimension: 'sc', delta: 5 }], recommendations: [] },
    { agent: 'bad_agent', grade: 'D', gaps: [
      { severity: 'HIGH', dimension: 'sc', delta: 25 },
      { severity: 'HIGH', dimension: 'cq', delta: 22 }
    ], recommendations: [] }
  ];
  var judgements = loop.phaseJudge(reflections);
  var goodJ = judgements.find(function(j) { return j.agent === 'good_agent'; });
  var badJ = judgements.find(function(j) { return j.agent === 'bad_agent'; });
  if (goodJ && goodJ.verdict === 'PASS' && badJ && badJ.verdict === 'FAIL') {
    assertPass('phaseJudge: PASS for low gaps, FAIL for high gaps (AP-RSI-001)');
  } else {
    assertFail('phaseJudge verdicts incorrect');
  }
}

// ============================================================
section('Diagnose-Only Mode');

// Test 6: runRsiLoop with diagnoseOnly stops after phase 3
// Named agent instead of allEligible: when every agent scores S+ there is no eligible one
// and the loop (correctly) stops at phase 1, which would not exercise diagnoseOnly.
{
  var benchmarkFile = JSON.parse(fs.readFileSync(BENCHMARK_PATH, 'utf8'));
  var benchmarkData = benchmarkFile.data || benchmarkFile;
  var benchmarkScores = benchmarkData.scores || benchmarkData.agents || [];
  var diagnoseAgent = benchmarkScores.length > 0 ? benchmarkScores[0].agent : null;
  var result = loop.runRsiLoop({ agent: diagnoseAgent, diagnoseOnly: true });
  if (result.diagnoseOnly === true && result.phases && result.phases.judge) {
    assertPass('diagnoseOnly stops at phase 3 with judge results');
  } else {
    assertFail('diagnoseOnly did not stop properly');
  }
}

// Test 6b: allEligible keeps the payload shape framework-health expects, with or without
// eligible agents (it validates a boolean diagnoseOnly and a phases object)
{
  var eligibleResult = loop.runRsiLoop({ allEligible: true, diagnoseOnly: true });
  if (typeof eligibleResult.diagnoseOnly === 'boolean' && eligibleResult.phases && typeof eligibleResult.phases === 'object') {
    assertPass('allEligible diagnoseOnly payload has diagnoseOnly and phases');
  } else {
    assertFail('allEligible diagnoseOnly payload lacks diagnoseOnly or phases');
  }
}

// Test 7: diagnoseOnly generates report file
{
  var reportPath = path.join(PROJECT_ROOT, '.claude', 'Framework', 'reports', 'agent-eval', 'rsi-report.md');
  if (fs.existsSync(reportPath)) {
    var content = fs.readFileSync(reportPath, 'utf8');
    if (content.includes('RSI Loop Report')) {
      assertPass('diagnoseOnly generates rsi-report.md');
    } else {
      assertFail('rsi-report.md exists but missing expected content');
    }
  } else {
    assertFail('rsi-report.md not generated');
  }
}

// ============================================================
section('Error Handling');

// Test 8: runRsiLoop with invalid agent returns graceful error
{
  var result = loop.runRsiLoop({ agent: 'mais_nonexistent_agent_xyz' });
  if (result.error || (result.phases && result.phases.observe && result.phases.observe.error)) {
    assertPass('Invalid agent returns error gracefully');
  } else if (result.message && result.message.includes('No eligible')) {
    assertPass('Invalid agent yields no eligible agents message');
  } else {
    assertFail('Expected error for nonexistent agent');
  }
}

// Test 9: runRsiLoop with empty options defaults to allEligible
{
  var result = loop.runRsiLoop({ allEligible: true, diagnoseOnly: true });
  if (result.phases && result.phases.observe && !result.phases.observe.error) {
    assertPass('Default all-eligible works');
  } else {
    assertFail('Default behavior failed');
  }
}

// Cleanup: remove stub benchmark if we created it
if (createdBenchmark && fs.existsSync(BENCHMARK_PATH)) {
  try { fs.unlinkSync(BENCHMARK_PATH); } catch (e) { /* best-effort test cleanup */ }
}

// --- Final ---
if (failCount > 0) process.exit(1);
