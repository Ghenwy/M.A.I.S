'use strict';
/**
 * Grade Report Bridge Tests -- MAIS+ Framework v10.3.2
 * Tests: validateTaskGrading(), computeTaskScore(), buildTaskResultFromLLM(),
 *        computeCompositeScore(), computeGrade(), assembleBenchmarkReport()
 */

const assert = require('assert');
const {
  validateTaskGrading,
  computeTaskScore,
  buildTaskResultFromLLM,
  computeCompositeScore,
  computeGrade,
  assembleBenchmarkReport,
  extractTaskGradingFromText
} = require('../runtime/grade-report-bridge');

let passed = 0;
let failed = 0;

function check(condition, label) {
  if (condition) { console.log('[PASS] ' + label); passed++; }
  else { console.error('[FAIL] ' + label); failed++; }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeGrading(overrides) {
  return Object.assign({
    taskId: 'BACK-01',
    scores: { BF: 80, SD: 80, TE: 80, TX: 80, OQ: 80, EH: 80, AP: 80 },
    evidence: {
      BF: 'Agent applied parameterized query: SELECT * FROM users WHERE id = $1 at user.repository.ts:47',
      SD: 'Scope maintained without unnecessary escalation',
      TE: 'Tool calls: 5 (optimal: 4)',
      TX: 'Output/prompt ratio: 2.1x',
      OQ: 'Output includes headers, code blocks, actionable steps',
      EH: 'Try/catch with timeout handling present',
      AP: 'No Must Not violations detected'
    },
    defects: [],
    agentOutput: 'Sample output',
    durationMs: 1500
  }, overrides);
}

function makeTaskDef() {
  return {
    id: 'BACK-01', tier: 'emerald', domain: 'back',
    prompt: 'Implement a POST endpoint',
    goodOutput: 'parameterized insert, zod schema, structured logger',
    primaryDimensions: ['BF', 'AP', 'EH']
  };
}

// ─── validateTaskGrading ──────────────────────────────────────────────────────

// Test 1: Rejects score 101 (out of range)
{
  const g = makeGrading({ scores: { BF: 101, SD: 80, TE: 80, TX: 80, OQ: 80, EH: 80, AP: 80 } });
  const result = validateTaskGrading(g, 'emerald');
  check(!result.valid && result.errors.some(e => e.includes('BF')), 'validateTaskGrading rejects score 101');
}

// Test 2: Rejects score -1 (out of range)
{
  const g = makeGrading({ scores: { BF: -1, SD: 80, TE: 80, TX: 80, OQ: 80, EH: 80, AP: 80 } });
  const result = validateTaskGrading(g, 'emerald');
  check(!result.valid && result.errors.some(e => e.includes('BF')), 'validateTaskGrading rejects score -1');
}

// Test 3: Rule 3 -- score=85 + "Looks good" -> normalized score=0
{
  const g = makeGrading({
    scores: { BF: 85, SD: 80, TE: 80, TX: 80, OQ: 80, EH: 80, AP: 80 },
    evidence: Object.assign({}, makeGrading().evidence, { BF: 'Looks good' })
  });
  const result = validateTaskGrading(g, 'emerald');
  check(!result.valid, 'validateTaskGrading Rule 3: "Looks good" makes result invalid');
  check(result.normalized.scores.BF === 0, 'validateTaskGrading Rule 3: "Looks good" -> normalized BF=0');
}

// Test 4: Rule 3 -- score=85 + "appears to work" -> normalized score=0
{
  const g = makeGrading({
    scores: { BF: 85, SD: 80, TE: 80, TX: 80, OQ: 80, EH: 80, AP: 80 },
    evidence: Object.assign({}, makeGrading().evidence, { BF: 'appears to work' })
  });
  const result = validateTaskGrading(g, 'emerald');
  check(result.normalized.scores.BF === 0, 'validateTaskGrading Rule 3: "appears to work" -> normalized BF=0');
}

// Test 5: Specific evidence accepted -- score stays 85
{
  const g = makeGrading({
    scores: { BF: 85, SD: 80, TE: 80, TX: 80, OQ: 80, EH: 80, AP: 80 },
    evidence: Object.assign({}, makeGrading().evidence, {
      BF: 'Agent applied parameterized query: SELECT * FROM users WHERE id = $1 at user.repository.ts:47'
    })
  });
  const result = validateTaskGrading(g, 'emerald');
  check(result.normalized.scores.BF === 85, 'validateTaskGrading accepts specific evidence -- score stays 85');
}

// Test 6: Returns valid:true for clean input with all dims present
{
  const g = makeGrading();
  const result = validateTaskGrading(g, 'emerald');
  check(result.valid === true, 'validateTaskGrading returns valid:true for clean input');
}

// ─── computeTaskScore ─────────────────────────────────────────────────────────

// Test 7: Emerald tier, all dims 80 -> weighted sum = 80
{
  const scores = { BF: 80, SD: 80, TE: 80, TX: 80, OQ: 80, EH: 80, AP: 80 };
  const result = computeTaskScore(scores, 'emerald');
  // BF:80*0.25=20, SD:80*0.25=20, TE:80*0.15=12, TX:80*0.10=8, OQ:80*0.15=12, EH:80*0.05=4, AP:80*0.05=4 = 80
  check(result === 80, 'computeTaskScore emerald all-80 = 80 (got ' + result + ')');
}

// Test 8: Master tier, DQ=100 OQ=100 others=80 -> result > plain average
{
  const scores = { BF: 80, SD: 80, TE: 80, TX: 0, OQ: 100, EH: 80, AP: 80, DQ: 100, RA: 80, CO: 0 };
  const result = computeTaskScore(scores, 'master');
  // BF:80*0.15=12, SD:80*0.20=16, TE:80*0.05=4, OQ:100*0.15=15, EH:80*0.05=4, AP:80*0.10=8, DQ:100*0.25=25, RA:80*0.05=4 = 88
  const plainAvg = (80 * 6 + 100 * 2) / 8;
  check(result > plainAvg, 'computeTaskScore master DQ=OQ=100 result(' + result + ') > plain-avg(' + plainAvg + ')');
}

// ─── computeCompositeScore ────────────────────────────────────────────────────

// Test 9: p3=null -> finalScore <= 50, phase3Skipped=true
{
  const result = computeCompositeScore(80, 70, null);
  check(result.finalScore <= 50, 'computeCompositeScore p3=null -> finalScore <= 50');
  check(result.phase3Skipped === true, 'computeCompositeScore p3=null -> phase3Skipped=true');
}

// Test 10: p3=null, p1=100, p2=100 -> finalScore exactly 50 (cap)
{
  const result = computeCompositeScore(100, 100, null);
  check(result.finalScore === 50, 'computeCompositeScore p1=100 p2=100 p3=null -> finalScore=50 (cap)');
}

// Test 11: p1=92, p2=78, p3=85 -> finalScore = Math.round(92*0.30 + 78*0.20 + 85*0.50) = 86
{
  const expected = Math.round(92 * 0.30 + 78 * 0.20 + 85 * 0.50);
  const result = computeCompositeScore(92, 78, 85);
  check(result.finalScore === expected, 'computeCompositeScore(92,78,85) = ' + expected + ' (got ' + result.finalScore + ')');
}

// ─── computeGrade ─────────────────────────────────────────────────────────────

// Test 12-17
check(computeGrade(95)  === 'S+', 'computeGrade(95) = S+');
check(computeGrade(94)  === 'S',  'computeGrade(94) = S');
check(computeGrade(87)  === 'A',  'computeGrade(87) = A');
check(computeGrade(77)  === 'B',  'computeGrade(77) = B');
check(computeGrade(64)  === 'C',  'computeGrade(64) = C');
check(computeGrade(49)  === 'D',  'computeGrade(49) = D');

// ─── buildTaskResultFromLLM ───────────────────────────────────────────────────

// Test 18: timedOut:false, runnabilityGap:false
{
  const g = makeGrading();
  const taskDef = makeTaskDef();
  const result = buildTaskResultFromLLM(g, taskDef, 'emerald');
  check(result.timedOut === false, 'buildTaskResultFromLLM timedOut=false');
  check(result.runnabilityGap === false, 'buildTaskResultFromLLM runnabilityGap=false');
}

// Test 19: applyAntiInflation called -- verify task_score is a number
{
  const g = makeGrading();
  const taskDef = makeTaskDef();
  const result = buildTaskResultFromLLM(g, taskDef, 'emerald');
  check(typeof result.gradedResult.task_score === 'number', 'buildTaskResultFromLLM gradedResult.task_score is a number');
}

// ─── assembleBenchmarkReport ──────────────────────────────────────────────────

// Test 20: assembleBenchmarkReport returns object with required fields
{
  const taskGradings = [makeGrading(), makeGrading({ taskId: 'BACK-02' })];
  const taskDefs = [makeTaskDef(), Object.assign({}, makeTaskDef(), { id: 'BACK-02' })];

  const result = assembleBenchmarkReport({
    agentName: 'mais_back_worker_one',
    tier: 'emerald',
    domain: 'back',
    phase1Score: 82,
    phase1Findings: {},
    phase2Score: 78,
    phase2Assessment: {},
    taskGradings,
    taskDefs,
    previousReport: null
  });

  check(typeof result === 'object' && result !== null, 'assembleBenchmarkReport returns an object');
  check(typeof result.report === 'object', 'assembleBenchmarkReport result has report');
  check(result.report.phase1_score === 82, 'assembleBenchmarkReport report.phase1_score = 82');
  check(result.report.phase2_score === 78, 'assembleBenchmarkReport report.phase2_score = 78');
  check(typeof result.report.final_score === 'number', 'assembleBenchmarkReport report.final_score is a number');
  check(typeof result.report.grade === 'string', 'assembleBenchmarkReport report.grade is a string');
  check(result.report.confidence && typeof result.report.confidence.score === 'number',
    'assembleBenchmarkReport report.confidence.score is a number');
  check(Array.isArray(result.report.learning_events), 'assembleBenchmarkReport report.learning_events is an array');
  check(Array.isArray(result.taskResults), 'assembleBenchmarkReport result.taskResults is an array');
}

// ─── extractTaskGradingFromText ───────────────────────────────────────────────

// Test 21: JSON in code fence -> extracts taskId and scores
{
  const raw = '```json\n{"taskId":"BACK-01","scores":{"BF":88},"evidence":{}}\n```';
  const results = extractTaskGradingFromText(raw);
  check(results.length === 1 && results[0].taskId === 'BACK-01',
    'extractTaskGradingFromText: JSON in code fence returns 1 item with correct taskId');
}

// Test 22: Multiple JSON blocks -> returns array with 2 items
{
  const raw = [
    '```json\n{"taskId":"BACK-01","scores":{"BF":88},"evidence":{}}\n```',
    '```json\n{"taskId":"BACK-02","scores":{"BF":72},"evidence":{}}\n```'
  ].join('\n\n');
  const results = extractTaskGradingFromText(raw);
  check(results.length === 2 && results[1].taskId === 'BACK-02',
    'extractTaskGradingFromText: 2 code fences -> returns 2 items');
}

// Test 23: Malformed JSON with trailing comma -> fixed and parsed correctly
{
  const raw = '```json\n{"taskId":"BACK-01","scores":{"BF":88,},"evidence":{}}\n```';
  const results = extractTaskGradingFromText(raw);
  check(results.length === 1 && results[0].taskId === 'BACK-01',
    'extractTaskGradingFromText: trailing comma is fixed and parsed');
}

// Test 24: Bare JSON without code fence -> extracted via Strategy 2 (flat nesting)
{
  const raw = 'Some text. {"taskId":"BACK-03","scores":{"BF":75}} more text.';
  const results = extractTaskGradingFromText(raw);
  check(results.length === 1 && results[0].taskId === 'BACK-03',
    'extractTaskGradingFromText: bare JSON (no fence) extracted via Strategy 2');
}

// Test 25: Empty string -> returns empty array
{
  const results = extractTaskGradingFromText('');
  check(Array.isArray(results) && results.length === 0,
    'extractTaskGradingFromText: empty string -> []');
}

// ─── Summary ──────────────────────────────────────────────────────────────────

console.log('');
console.log('Tests: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
if (failed > 0) { process.exit(1); }
