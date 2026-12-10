#!/usr/bin/env node
/**
 * MAIS+ RSI Diagnostician Tests
 *
 * Exercises rsi-diagnostician.js infrastructure adapter.
 *
 * Globals: pass / fail / warn / info / section (injected by test-helpers.js)
 *
 * @created 2026-03-10
 * @suite rsiDiagnostician
 */

'use strict';

const fs   = require('fs');
const path = require('path');
const { createCounters } = require('../test-utils');

// --- Project root resolution ---
let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;

let failCount = 0;
const { pass, fail, warn, info, section } = createCounters();
function assertFail(msg) { failCount++; fail(msg); }
function assertPass(msg) { pass(msg); }

const diagPath = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-diagnostician');
let diag;
try {
  diag = require(diagPath);
} catch (e) {
  assertFail('Cannot load rsi-diagnostician.js: ' + e.message);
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

// Test 1: Module exports required functions
{
  const fns = ['runDiagnosis', 'diagnoseAgent', 'loadBenchmark'];
  const missing = fns.filter(function(f) { return typeof diag[f] !== 'function'; });
  if (missing.length === 0) assertPass('All required functions exported');
  else assertFail('Missing exports: ' + missing.join(', '));
}

// ============================================================
section('Benchmark Loading');

// Test 2: loadBenchmark returns data with scores
{
  var bm = diag.loadBenchmark();
  if (bm && !bm.error && bm.scores && bm.scores.length > 0) {
    assertPass('loadBenchmark returns benchmark with ' + bm.scores.length + ' agents');
  } else if (bm && bm.error) {
    assertFail('loadBenchmark error: ' + bm.message);
  } else {
    assertFail('loadBenchmark returned unexpected result');
  }
}

// ============================================================
section('Diagnosis Execution');

// Test 3: runDiagnosis with --all-eligible returns eligible agents
{
  var result = diag.runDiagnosis({ allEligible: true });
  if (result && !result.error && typeof result.total_diagnosed === 'number') {
    assertPass('runDiagnosis --all-eligible: diagnosed ' + result.total_diagnosed + ' agents');
  } else {
    assertFail('runDiagnosis --all-eligible failed: ' + (result.message || 'unknown'));
  }
}

// Test 4: runDiagnosis with non-existent agent returns error
{
  var result = diag.runDiagnosis({ agent: 'mais_nonexistent_agent' });
  if (result && result.error === 'RSI-DIAG-002') {
    assertPass('runDiagnosis with unknown agent returns RSI-DIAG-002');
  } else {
    assertFail('Expected RSI-DIAG-002, got: ' + JSON.stringify(result));
  }
}

// Test 5: runDiagnosis without args returns error
{
  var result = diag.runDiagnosis({});
  if (result && result.error === 'RSI-DIAG-003') {
    assertPass('runDiagnosis without args returns RSI-DIAG-003');
  } else {
    assertFail('Expected RSI-DIAG-003, got: ' + JSON.stringify(result));
  }
}

// ============================================================
section('Individual Diagnosis');

// Test 6: diagnoseAgent returns proper structure
{
  var mockScore = { agent: 'test_agent', grade: 'C', total: 77, sc: 70, cq: 65, td: 60, op: 80 };
  var result = diag.diagnoseAgent(mockScore);
  if (result.agent === 'test_agent' && result.grade === 'C' && result.urgency === 'QUEUE' && Array.isArray(result.gaps)) {
    assertPass('diagnoseAgent returns correct structure for grade C');
  } else {
    assertFail('diagnoseAgent structure incorrect');
  }
}

// Test 7: diagnoseAgent with grade D has IMMEDIATE urgency
{
  var mockScore = { agent: 'test_d', grade: 'D', total: 72, sc: 60, cq: 55, td: 50, op: 70 };
  var result = diag.diagnoseAgent(mockScore);
  if (result.urgency === 'IMMEDIATE') {
    assertPass('diagnoseAgent: grade D => urgency IMMEDIATE');
  } else {
    assertFail('Expected IMMEDIATE urgency for grade D, got ' + result.urgency);
  }
}

// Test 8: diagnoseAgent includes reflection with recommendations
{
  var mockScore = { agent: 'test_refl', grade: 'C', total: 76, sc: 60, cq: 70, td: 55, op: 75 };
  var result = diag.diagnoseAgent(mockScore);
  if (result.reflection && result.reflection.recommendations && result.reflection.recommendations.length > 0) {
    assertPass('diagnoseAgent includes reflection with recommendations');
  } else {
    assertFail('diagnoseAgent missing reflection or recommendations');
  }
}

// Cleanup: remove stub benchmark if we created it
if (createdBenchmark && fs.existsSync(BENCHMARK_PATH)) {
  try { fs.unlinkSync(BENCHMARK_PATH); } catch (e) { /* best-effort test cleanup */ }
}

// --- Final ---
if (failCount > 0) process.exit(1);
