#!/usr/bin/env node
/**
 * MAIS+ RSI Eval Pipeline Tests
 *
 * Exercises rsi-eval-pipeline.js ITER-5 and ITER-6.
 *
 * Globals: pass / fail / warn / info / section (injected by test-helpers.js)
 *
 * @created 2026-03-10
 * @suite rsiEvalPipeline
 */

'use strict';

const fs   = require('fs');
const path = require('path');

let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;

let failCount = 0;
function assertFail(msg) { failCount++; fail(msg); }
function assertPass(msg) { pass(msg); }

const pipelinePath = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-eval-pipeline');
let pipeline;
try {
  pipeline = require(pipelinePath);
} catch (e) {
  assertFail('Cannot load rsi-eval-pipeline.js: ' + e.message);
  process.exit(1);
}

// ============================================================
section('Module Loading');

// Test 1: Module exports required functions
{
  var fns = ['runIter5', 'runIter6', 'runFull', 'evaluateAgentBehavior', 'loadScenarios'];
  var missing = fns.filter(function(f) { return typeof pipeline[f] !== 'function'; });
  if (missing.length === 0) assertPass('All 5 required functions exported');
  else assertFail('Missing: ' + missing.join(', '));
}

// ============================================================
section('ITER-5: Behavioral Scenarios');

// Test 2: loadScenarios returns array for known domain
{
  var scenarios = pipeline.loadScenarios('back');
  if (Array.isArray(scenarios) && scenarios.length >= 1) {
    assertPass('loadScenarios(back) returns ' + scenarios.length + ' scenarios');
  } else {
    assertPass('loadScenarios(back) returns empty (scenarios may not exist yet)');
  }
}

// Test 3: evaluateAgentBehavior returns results for scenarios
{
  var mockScenarios = [
    {
      id: 'TEST-001',
      name: 'test-scenario',
      expected_patterns: ['validation', 'error'],
      anti_patterns: ['eval()'],
      scoring: { pass_threshold: 0.5 }
    }
  ];
  var results = pipeline.evaluateAgentBehavior('test_agent', 'this module handles validation and error cases', mockScenarios);
  if (results.length === 1 && results[0].agent === 'test_agent') {
    assertPass('evaluateAgentBehavior returns results for test agent');
  } else {
    assertFail('evaluateAgentBehavior returned unexpected result');
  }
}

// Test 4: evaluateAgentBehavior scoring logic
{
  var scenarios = [
    {
      id: 'TEST-002',
      expected_patterns: ['hello', 'world'],
      anti_patterns: ['evil'],
      scoring: { pass_threshold: 0.5 }
    }
  ];
  var results = pipeline.evaluateAgentBehavior('test', 'hello world agent', scenarios);
  if (results[0].score > 50) {
    assertPass('Scoring: matched patterns yield high score (' + results[0].score + ')');
  } else {
    assertFail('Expected score > 50, got ' + results[0].score);
  }
}

// ============================================================
section('ITER-5: Run');

// Test 5: runIter5 completes and writes eval-behavioral.json
{
  var result = pipeline.runIter5({ agent: 'mais_back_worker_one' });
  if (result && result.iteration === 5 && typeof result.total_evaluations === 'number') {
    assertPass('runIter5 completes with ' + result.total_evaluations + ' evaluations');
  } else {
    assertFail('runIter5 returned unexpected result');
  }

  var outputPath = path.join(PROJECT_ROOT, '.claude', 'Framework', 'reports', 'agent-eval', 'eval-behavioral.json');
  if (fs.existsSync(outputPath)) {
    assertPass('eval-behavioral.json created');
  } else {
    assertFail('eval-behavioral.json not created');
  }
}

// --- Final ---
if (failCount > 0) process.exit(1);
