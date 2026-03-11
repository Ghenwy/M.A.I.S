'use strict';
/**
 * Benchmark Integration Tests -- MAIS+ Framework v10.3.2
 * End-to-end validation of tier-aware benchmark system.
 * CP9 checkpoint suite.
 */

const path = require('path');
const fs = require('fs');
const runner = require('../../scripts/hardening/agent-benchmark-runner');
const { detectTier, PHASE3_WEIGHTS, TIER_ACTIVE_DIMENSIONS } = require('../../scripts/hardening/agent-eval-lib');

let passed = 0;
let failed = 0;

function assert(condition, label) {
  if (condition) {
    console.log('[PASS] ' + label);
    passed++;
  } else {
    console.error('[FAIL] ' + label);
    failed++;
  }
}

// --- Section 1: Task counts by tier ---

const allTasks = runner.loadTasks();
assert(allTasks.filter(t => t.tier === 'emerald').length === 32, 'exactly 32 emerald tasks');
assert(allTasks.filter(t => t.tier === 'diamond').length === 16, 'exactly 16 diamond tasks');
assert(allTasks.filter(t => t.tier === 'master').length === 16, 'exactly 16 master tasks');
assert(allTasks.filter(t => t.tier === 'challenger').length === 6, 'exactly 6 challenger tasks');

// --- Section 2: 34 agents have matching tasks for their tier+domain ---

const KNOWN_AGENTS = [
  'mais_cto',
  'mais_back_master', 'mais_front_master', 'mais_qa_master', 'mais_security_master',
  'mais_styles_master', 'mais_ops_docs_master', 'mais_tech_excell',
  'mais_back_one', 'mais_back_two',
  'mais_front_one', 'mais_front_two',
  'mais_qa_one', 'mais_qa_two',
  'mais_sec_one', 'mais_sec_two',
  'mais_styles_one', 'mais_tech_one',
  'mais_ops_docs_one', 'mais_researcher',
  'mais_back_worker_one', 'mais_back_worker_two', 'mais_back_worker_three',
  'mais_front_worker_one', 'mais_front_worker_two', 'mais_front_worker_three',
  'mais_qa_worker_one', 'mais_qa_worker_two', 'mais_qa_worker_three',
  'mais_sec_worker_one', 'mais_sec_worker_two',
  'mais_styles_worker_one', 'mais_tech_worker_one', 'mais_ops_docs_worker_one'
];

for (const agentName of KNOWN_AGENTS) {
  const tier = detectTier(agentName);
  const domain = runner.detectDomain(agentName);
  const tasks = runner.filterTasks(allTasks, tier, domain);
  assert(tasks.length >= 1, agentName + ' (' + tier + '/' + domain + ') has >= 1 task');
}

// --- Section 3: No hardcoded escalation targets in task goodOutput ---

const emeraldTasks = allTasks.filter(t => t.tier === 'emerald');
assert(!emeraldTasks.some(t => /mais_back_one|mais_front_one|mais_qa_one/.test(t.goodOutput || '')),
  'emerald tasks: no hardcoded Diamond escalation targets in goodOutput');
assert(!emeraldTasks.some(t => /mais_back_master|mais_front_master|mais_qa_master/.test(t.goodOutput || '')),
  'emerald tasks: no hardcoded Master escalation targets in goodOutput');

const diamondTasks = allTasks.filter(t => t.tier === 'diamond');
assert(!diamondTasks.some(t => /mais_back_master|mais_front_master|mais_qa_master/.test(t.goodOutput || '')),
  'diamond tasks: no hardcoded Master escalation targets in goodOutput');

const masterTasks = allTasks.filter(t => t.tier === 'master');
assert(!masterTasks.some(t => t.goodOutput && /mais_cto/.test(t.goodOutput)),
  'master tasks: no hardcoded Challenger target in goodOutput');

// --- Section 4: PHASE3_WEIGHTS sum = 1.0 for all 4 tiers ---

for (const tier of ['emerald', 'diamond', 'master', 'challenger']) {
  const s = Object.values(PHASE3_WEIGHTS[tier]).reduce((a, b) => a + b, 0);
  assert(Math.abs(s - 1.0) < 0.001, 'PHASE3_WEIGHTS[' + tier + '] sums to 1.0');
}

// --- Section 5: Legacy task IDs present ---

const legacyIds = allTasks.filter(t => t.tier === 'emerald').map(t => t.id);
assert(legacyIds.some(id => /^BACK-\d+/.test(id)), 'legacy BACK-NN* tasks present');
assert(legacyIds.some(id => /^FRONT-\d+/.test(id)), 'legacy FRONT-NN* tasks present');
assert(legacyIds.some(id => /^QA-\d+/.test(id)), 'legacy QA-NN* tasks present');

// --- Section 6: detectTier matches expected tiers for key agents ---

assert(detectTier('mais_cto') === 'challenger', 'integration: mais_cto = challenger');
assert(detectTier('mais_tech_excell') === 'master', 'integration: mais_tech_excell = master');
assert(detectTier('mais_back_master') === 'master', 'integration: mais_back_master = master');
assert(detectTier('mais_back_one') === 'diamond', 'integration: mais_back_one = diamond');
assert(detectTier('mais_back_worker_one') === 'emerald', 'integration: mais_back_worker_one = emerald');
assert(detectTier('mais_researcher') === 'diamond', 'integration: mais_researcher = diamond');

// --- Section 7: Tier active dimensions are correct subsets ---

assert(TIER_ACTIVE_DIMENSIONS.emerald.includes('TX') && !TIER_ACTIVE_DIMENSIONS.emerald.includes('DQ'),
  'emerald: has TX, no DQ');
assert(!TIER_ACTIVE_DIMENSIONS.diamond.includes('TX') && !TIER_ACTIVE_DIMENSIONS.diamond.includes('CO'),
  'diamond: no TX, no CO');
assert(TIER_ACTIVE_DIMENSIONS.master.includes('DQ') && TIER_ACTIVE_DIMENSIONS.master.includes('RA'),
  'master: has DQ and RA');
assert(TIER_ACTIVE_DIMENSIONS.challenger.includes('CO') && !TIER_ACTIVE_DIMENSIONS.challenger.includes('TX'),
  'challenger: has CO, no TX');

// --- Section 8: Tier timeouts are correct ---

assert(runner.TIER_TIMEOUTS.emerald === 120000, 'integration: emerald timeout = 120s');
assert(runner.TIER_TIMEOUTS.diamond === 180000, 'integration: diamond timeout = 180s');
assert(runner.TIER_TIMEOUTS.master === 240000, 'integration: master timeout = 240s');
assert(runner.TIER_TIMEOUTS.challenger === 300000, 'integration: challenger timeout = 300s');

// --- Section 9: filterTasks for challenger ignores domain ---

const challengerAny = runner.filterTasks(allTasks, 'challenger', 'back');
const challengerCross = runner.filterTasks(allTasks, 'challenger', 'cross-domain');
assert(challengerAny.length === challengerCross.length, 'filterTasks challenger: domain ignored');
assert(challengerAny.length >= 6, 'filterTasks challenger: returns all 6 tasks');

// --- Summary ---

console.log('');
console.log('Tests: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
if (failed > 0) process.exit(1);
