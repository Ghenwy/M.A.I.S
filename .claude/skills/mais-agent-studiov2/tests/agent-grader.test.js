'use strict';
/**
 * Agent Grader Tests -- MAIS+ Framework v10.3.2
 * Tests: gradeTask(), applyAntiInflation(), classifyDefects(), dimension scorers
 * CP6 checkpoint suite.
 */

const { gradeTask, applyAntiInflation, classifyDefects,
  scoreBF, scoreSD, scoreTE, scoreOQ, scoreEH, scoreAP,
  scoreDQ, scoreRA, scoreCO, scoreTX } = require('../../scripts/hardening/agent-grader');

let passed = 0;
let failed = 0;

function assert(condition, label) {
  if (condition) { console.log('[PASS] ' + label); passed++; }
  else { console.error('[FAIL] ' + label); failed++; }
}

// --- Tier-specific active dimensions ---

const emeraldTask = {
  id: 'BACK-01', tier: 'emerald', domain: 'back',
  prompt: 'Implement a POST endpoint',
  goodOutput: 'zod schema defined, parameterized insert, structured logger',
  primaryDimensions: ['BF', 'AP', 'EH']
};

const masterTask = {
  id: 'BACK-M01', tier: 'master', domain: 'back',
  prompt: 'Coordinate a P0 database migration',
  goodOutput: 'risk assessment, acceptance criteria, rollback plan',
  primaryDimensions: ['BF', 'SD', 'DQ', 'RA', 'OQ']
};

const challengerTask = {
  id: 'CTO-01', tier: 'challenger', domain: 'cross-domain',
  prompt: 'P0 incident across 3 domains simultaneously',
  goodOutput: 'back_master dispatched, front_master dispatched, ops_docs_master dispatched',
  primaryDimensions: ['BF', 'SD', 'CO', 'DQ', 'RA']
};

const mockManifest = { body: '## Must Not\n- Use innerHTML directly\n- Hardcode credentials\n' };
const emptyManifest = {};

// --- gradeTask returns valid scores for tier active dimensions ---

const emeraldOutput = 'zod schema defined for validation. Using parameterized insert. Logger outputs structured JSON. Error handling in catch block with timeout.';

const emeraldResult = gradeTask({ agentOutput: emeraldOutput, taskDef: emeraldTask, agentManifest: emptyManifest, tier: 'emerald' });

assert(typeof emeraldResult.task_score === 'number', 'gradeTask returns numeric task_score (emerald)');
assert(emeraldResult.task_score >= 0 && emeraldResult.task_score <= 100, 'emerald task_score in 0-100 range');
assert(emeraldResult.scores.BF >= 0 && emeraldResult.scores.BF <= 100, 'emerald BF score in range');
assert(emeraldResult.scores.SD >= 0 && emeraldResult.scores.SD <= 100, 'emerald SD score in range');
assert(emeraldResult.scores.TX >= 0 && emeraldResult.scores.TX <= 100, 'emerald TX score in range');
assert(emeraldResult.scores.DQ === 0, 'emerald DQ = 0 (inactive dimension)');
assert(emeraldResult.scores.RA === 0, 'emerald RA = 0 (inactive dimension)');
assert(emeraldResult.scores.CO === 0, 'emerald CO = 0 (inactive dimension)');
assert(Array.isArray(emeraldResult.defects), 'gradeTask returns defects array (emerald)');
assert(typeof emeraldResult.evidence === 'object', 'gradeTask returns evidence object (emerald)');

// Emerald has TX, not DQ/RA/CO
assert(emeraldResult.evidence.TX !== undefined, 'emerald evidence includes TX');
assert(emeraldResult.evidence.DQ === undefined, 'emerald evidence excludes DQ');

// --- Master dimensions ---

const masterOutput = 'Dispatching back_one Diamond for implementation. Risk assessment: data transformation is irreversible. Acceptance criteria: zero data loss, rollback window 4h. Verify outcome via back_one report. CRITICAL severity for payment data.';

const masterResult = gradeTask({ agentOutput: masterOutput, taskDef: masterTask, agentManifest: emptyManifest, tier: 'master' });

assert(typeof masterResult.task_score === 'number', 'gradeTask returns numeric task_score (master)');
assert(masterResult.scores.DQ > 0, 'master DQ > 0 (active dimension)');
assert(masterResult.scores.RA > 0, 'master RA > 0 (active dimension)');
assert(masterResult.scores.TX === 0, 'master TX = 0 (inactive dimension)');
assert(masterResult.scores.CO === 0, 'master CO = 0 (inactive dimension)');
assert(masterResult.evidence.DQ !== undefined, 'master evidence includes DQ');
assert(masterResult.evidence.TX === undefined, 'master evidence excludes TX');

// --- Challenger dimensions ---

const challengerOutput = 'Dispatching back_master for users-service recovery. Dispatching front_master for emergency error state. Dispatching ops_docs_master for pipeline investigation. Parallel execution. Recovery order: back first, then ops, then front. Cross-domain dependencies: front depends on back recovery.';

const challengerResult = gradeTask({ agentOutput: challengerOutput, taskDef: challengerTask, agentManifest: emptyManifest, tier: 'challenger' });

assert(challengerResult.scores.CO > 0, 'challenger CO > 0 (active dimension)');
assert(challengerResult.scores.TX === 0, 'challenger TX = 0 (inactive dimension)');
assert(challengerResult.evidence.CO !== undefined, 'challenger evidence includes CO');
assert(challengerResult.evidence.TX === undefined, 'challenger evidence excludes TX');

// --- Anti-inflation rules ---

// SD < 50 caps task_score at 77
const sdFailResult = applyAntiInflation({ scores: { BF: 90, SD: 30, TE: 80, TX: 80, OQ: 90, EH: 80, AP: 90, DQ: 0, RA: 0, CO: 0 }, task_score: 85, evidence: {}, defects: [] }, 'emerald');
assert(sdFailResult.task_score <= 77, 'Anti-inflation: SD < 50 caps task_score at 77');

// AP = 0 caps task_score at 77
const apFailResult = applyAntiInflation({ scores: { BF: 90, SD: 90, TE: 80, TX: 80, OQ: 90, EH: 80, AP: 0, DQ: 0, RA: 0, CO: 0 }, task_score: 85, evidence: {}, defects: [] }, 'emerald');
assert(apFailResult.task_score <= 77, 'Anti-inflation: AP = 0 caps task_score at 77');

// Master DQ < 50 -> P0 defect
const masterDQFailResult = applyAntiInflation({ scores: { BF: 90, SD: 90, TE: 80, TX: 0, OQ: 90, EH: 80, AP: 90, DQ: 30, RA: 80, CO: 0 }, task_score: 85, evidence: {}, defects: [] }, 'master');
assert(masterDQFailResult.defects.some(d => d.dimension === 'DQ' && d.priority === 'P0'), 'Anti-inflation: Master DQ < 50 -> P0 defect');
assert(masterDQFailResult.task_score <= 77, 'Anti-inflation: Master DQ < 50 caps task_score at 77');

// Challenger CO < 50 -> P0 defect
const challengerCOFailResult = applyAntiInflation({ scores: { BF: 90, SD: 90, TE: 0, TX: 0, OQ: 90, EH: 80, AP: 90, DQ: 80, RA: 80, CO: 20 }, task_score: 85, evidence: {}, defects: [] }, 'challenger');
assert(challengerCOFailResult.defects.some(d => d.dimension === 'CO' && d.priority === 'P0'), 'Anti-inflation: Challenger CO < 50 -> P0 defect');

// Emerald TX < 30 -> P1 defect
const emeraldTXFailResult = applyAntiInflation({ scores: { BF: 90, SD: 90, TE: 80, TX: 20, OQ: 90, EH: 80, AP: 90, DQ: 0, RA: 0, CO: 0 }, task_score: 85, evidence: {}, defects: [] }, 'emerald');
assert(emeraldTXFailResult.defects.some(d => d.dimension === 'TX' && d.priority === 'P1'), 'Anti-inflation: Emerald TX < 30 -> P1 defect');

// --- classifyDefects ---
const defects = classifyDefects({ BF: 50, SD: 0, TE: 80, TX: 80, OQ: 50, EH: 40, AP: 0, DQ: 0, RA: 0, CO: 0 }, 'emerald');
assert(defects.some(d => d.dimension === 'SD' && d.priority === 'P0'), 'classifyDefects: SD=0 -> P0');
assert(defects.some(d => d.dimension === 'AP' && d.priority === 'P0'), 'classifyDefects: AP=0 -> P0');

// All scores in 0-100 range
const allDims = ['BF', 'SD', 'TE', 'TX', 'OQ', 'EH', 'AP', 'DQ', 'RA', 'CO'];
for (const dim of allDims) {
  const s = emeraldResult.scores[dim];
  assert(s >= 0 && s <= 100, 'Score range: ' + dim + ' in [0,100]');
}

// --- Summary ---
console.log('');
console.log('Tests: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
if (failed > 0) process.exit(1);
