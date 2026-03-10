#!/usr/bin/env node
/**
 * MAIS+ RSI Domain - Pure Domain Logic Tests
 *
 * Exercises all pure functions in rsi-domain.js:
 * - Gap analysis, ranking, urgency classification
 * - Bellman utility update and pruning
 * - VIGIL path validation
 * - Patch generation and effect verification
 * - Reflection and judgement
 *
 * Globals: pass / fail / warn / info / section (injected by test-helpers.js)
 *
 * @created 2026-03-10
 * @suite rsiDomain
 */

'use strict';

const fs   = require('fs');
const path = require('path');

// --- Project root resolution ---
let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;

// --- Fail counter helpers ---
let failCount = 0;
function assertFail(msg) { failCount++; fail(msg); }
function assertPass(msg) { pass(msg); }

// --- Load domain module ---
const DOMAIN_PATH = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-domain');
let domain;
try {
  domain = require(DOMAIN_PATH);
} catch (e) {
  assertFail('Cannot load rsi-domain.js: ' + e.message);
  process.exit(1);
}

// ============================================================
// SECTION: Gap Analysis
// ============================================================
section('Gap Analysis');

// Test 1: computeGapAnalysis returns gaps for dimensions below target
{
  const entry = { sc: 70, cq: 60, td: 50, op: 80 };
  const gaps = domain.computeGapAnalysis(entry);
  if (gaps.length === 4) {
    assertPass('computeGapAnalysis returns 4 gaps when all below target');
  } else {
    assertFail('Expected 4 gaps, got ' + gaps.length);
  }
}

// Test 2: computeGapAnalysis returns no gaps when all at or above target
{
  const entry = { sc: 95, cq: 90, td: 85, op: 95 };
  const gaps = domain.computeGapAnalysis(entry);
  if (gaps.length === 0) {
    assertPass('computeGapAnalysis returns 0 gaps when all at/above target');
  } else {
    assertFail('Expected 0 gaps, got ' + gaps.length);
  }
}

// Test 3: rankGapsBySeverity sorts by delta descending
{
  const gaps = [
    { dimension: 'cq', delta: 10 },
    { dimension: 'td', delta: 30 },
    { dimension: 'sc', delta: 20 }
  ];
  const ranked = domain.rankGapsBySeverity(gaps);
  if (ranked[0].delta === 30 && ranked[1].delta === 20 && ranked[2].delta === 10) {
    assertPass('rankGapsBySeverity sorts by delta descending');
  } else {
    assertFail('rankGapsBySeverity did not sort correctly');
  }
}

// ============================================================
// SECTION: Urgency Classification
// ============================================================
section('Urgency Classification');

// Test 4: S+ grade => SKIP
{
  if (domain.classifyUrgency('S+') === 'SKIP') assertPass('S+ => SKIP');
  else assertFail('S+ should be SKIP, got ' + domain.classifyUrgency('S+'));
}

// Test 5: B grade => QUEUE
{
  if (domain.classifyUrgency('B') === 'QUEUE') assertPass('B => QUEUE');
  else assertFail('B should be QUEUE, got ' + domain.classifyUrgency('B'));
}

// Test 6: D grade => IMMEDIATE
{
  if (domain.classifyUrgency('D') === 'IMMEDIATE') assertPass('D => IMMEDIATE');
  else assertFail('D should be IMMEDIATE, got ' + domain.classifyUrgency('D'));
}

// Test 7: CR grade => IMMEDIATE_ALERT
{
  if (domain.classifyUrgency('CR') === 'IMMEDIATE_ALERT') assertPass('CR => IMMEDIATE_ALERT');
  else assertFail('CR should be IMMEDIATE_ALERT, got ' + domain.classifyUrgency('CR'));
}

// ============================================================
// SECTION: Bellman Utility
// ============================================================
section('Bellman Utility');

// Test 8: bellmanUpdate u=0.5, r=1.0, alpha=0.1 => 0.55
{
  const result = domain.bellmanUpdate(0.5, 1.0, 0.1);
  if (Math.abs(result - 0.55) < 0.001) assertPass('bellmanUpdate(0.5, 1.0, 0.1) = 0.55');
  else assertFail('Expected 0.55, got ' + result);
}

// Test 9: bellmanUpdate u=0.5, r=0.0, alpha=0.1 => 0.45
{
  const result = domain.bellmanUpdate(0.5, 0.0, 0.1);
  if (Math.abs(result - 0.45) < 0.001) assertPass('bellmanUpdate(0.5, 0.0, 0.1) = 0.45');
  else assertFail('Expected 0.45, got ' + result);
}

// Test 10: shouldPrune utility=0.2, uses=6 => true
{
  if (domain.shouldPrune(0.2, 6) === true) assertPass('shouldPrune(0.2, 6) => true');
  else assertFail('shouldPrune(0.2, 6) should be true');
}

// Test 11: shouldPrune utility=0.4, uses=6 => false
{
  if (domain.shouldPrune(0.4, 6) === false) assertPass('shouldPrune(0.4, 6) => false');
  else assertFail('shouldPrune(0.4, 6) should be false');
}

// Test 12: shouldPrune utility=0.2, uses=3 => false (not enough uses)
{
  if (domain.shouldPrune(0.2, 3) === false) assertPass('shouldPrune(0.2, 3) => false (insufficient uses)');
  else assertFail('shouldPrune(0.2, 3) should be false');
}

// ============================================================
// SECTION: VIGIL Guard
// ============================================================
section('VIGIL Guard');

// Test 13: validateVigilPath - valid path => no throw
{
  try {
    domain.validateVigilPath('.claude/agent-memory/mais_back_worker_one/MEMORY.md');
    assertPass('validateVigilPath accepts valid agent-memory path');
  } catch (e) {
    assertFail('Should not throw for valid path: ' + e.message);
  }
}

// Test 14: validateVigilPath - .claude/agents/mais_cto.md => throws RSI-VIGIL-001
{
  try {
    domain.validateVigilPath('.claude/agents/mais_cto.md');
    assertFail('Should have thrown RSI-VIGIL-001 for agents path');
  } catch (e) {
    if (e.code === 'RSI-VIGIL-001') assertPass('validateVigilPath rejects .claude/agents/*.md with RSI-VIGIL-001');
    else assertFail('Wrong error code: ' + e.code);
  }
}

// Test 15: validateVigilPath - /etc/passwd => throws RSI-VIGIL-001
{
  try {
    domain.validateVigilPath('/etc/passwd');
    assertFail('Should have thrown RSI-VIGIL-001 for /etc/passwd');
  } catch (e) {
    if (e.code === 'RSI-VIGIL-001') assertPass('validateVigilPath rejects /etc/passwd with RSI-VIGIL-001');
    else assertFail('Wrong error code: ' + e.code);
  }
}

// ============================================================
// SECTION: Patch Generation
// ============================================================
section('Patch Generation');

// Test 16: generatePatchContent returns string with agent name and timestamp
{
  const diagnosis = { gaps: [{ dimension: 'sc', delta: 15, severity: 'MEDIUM' }], recommendations: ['improve structure'] };
  const result = domain.generatePatchContent(diagnosis, 'mais_back_one', '2026-03-10T00:00:00Z');
  if (typeof result === 'string' && result.includes('mais_back_one') && result.includes('2026-03-10T00:00:00Z')) {
    assertPass('generatePatchContent returns string with agent name and timestamp');
  } else {
    assertFail('generatePatchContent output missing agent name or timestamp');
  }
}

// Test 17: verifyPatchEffect positive delta => improved=true
{
  const result = domain.verifyPatchEffect({ total: 70 }, { total: 80 });
  if (result.delta === 10 && result.improved === true && result.regressed === false) {
    assertPass('verifyPatchEffect: positive delta => improved=true');
  } else {
    assertFail('verifyPatchEffect incorrect for positive delta');
  }
}

// Test 18: verifyPatchEffect negative delta => regressed=true
{
  const result = domain.verifyPatchEffect({ total: 80 }, { total: 70 });
  if (result.delta === -10 && result.regressed === true && result.improved === false) {
    assertPass('verifyPatchEffect: negative delta => regressed=true');
  } else {
    assertFail('verifyPatchEffect incorrect for negative delta');
  }
}

// ============================================================
// SECTION: Reflection and Judgement
// ============================================================
section('Reflection and Judgement');

// Test 19: generateReflection returns object with gaps and recommendations
{
  const diagnosis = { grade: 'C', gaps: [{ dimension: 'td', delta: 15, severity: 'MEDIUM' }] };
  const result = domain.generateReflection(diagnosis, { name: 'mais_qa_one' });
  if (result.agent === 'mais_qa_one' && result.gaps.length === 1 && result.recommendations.length === 1) {
    assertPass('generateReflection returns correct structure');
  } else {
    assertFail('generateReflection output incorrect');
  }
}

// Test 20: generateJudgement PASS when all criteria met
{
  const reflection = { gaps: [{ severity: 'LOW', dimension: 'sc', delta: 5 }] };
  const result = domain.generateJudgement(reflection, { maxHighGaps: 0, maxTotalGaps: 3 });
  if (result.verdict === 'PASS') assertPass('generateJudgement: PASS when criteria met');
  else assertFail('Expected PASS, got ' + result.verdict);
}

// Test 21: generateJudgement FAIL when HIGH gaps exceed criteria
{
  const reflection = { gaps: [
    { severity: 'HIGH', dimension: 'sc', delta: 25 },
    { severity: 'HIGH', dimension: 'cq', delta: 22 }
  ]};
  const result = domain.generateJudgement(reflection, { maxHighGaps: 0, maxTotalGaps: 5 });
  if (result.verdict === 'FAIL') assertPass('generateJudgement: FAIL with excess HIGH gaps');
  else assertFail('Expected FAIL, got ' + result.verdict);
}

// ============================================================
// SECTION: Edge Cases
// ============================================================
section('Edge Cases');

// Test 22: computeGapAnalysis with null entry
{
  const gaps = domain.computeGapAnalysis(null);
  if (gaps.length === 4) assertPass('computeGapAnalysis handles null entry (all dimensions gap)');
  else assertFail('Expected 4 gaps for null, got ' + gaps.length);
}

// Test 23: rankGapsBySeverity with null input
{
  const ranked = domain.rankGapsBySeverity(null);
  if (Array.isArray(ranked) && ranked.length === 0) assertPass('rankGapsBySeverity handles null input');
  else assertFail('rankGapsBySeverity should return empty array for null');
}

// Test 24: validateVigilPath with empty string
{
  try {
    domain.validateVigilPath('');
    assertFail('Should throw for empty string');
  } catch (e) {
    if (e.code === 'RSI-VIGIL-001') assertPass('validateVigilPath rejects empty string');
    else assertFail('Wrong error code for empty string');
  }
}

// Test 25: bellmanUpdate with default alpha
{
  const result = domain.bellmanUpdate(0.5, 1.0);
  if (Math.abs(result - 0.55) < 0.001) assertPass('bellmanUpdate uses default alpha=0.1');
  else assertFail('Expected 0.55 with default alpha, got ' + result);
}

// --- Final summary ---
if (failCount > 0) {
  process.exit(1);
}
