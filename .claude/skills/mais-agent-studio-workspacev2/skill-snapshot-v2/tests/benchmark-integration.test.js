'use strict';

const runner = require('../runtime/agent-benchmark-runner');
const { detectTier, PHASE3_WEIGHTS, TIER_ACTIVE_DIMENSIONS } = require('../runtime/agent-eval-lib');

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

const allTasks = runner.loadTasks();

assert(allTasks.filter(task => task.tier === 'emerald').length >= 40, 'emerald task count includes adversarial extensions');
assert(allTasks.filter(task => task.tier === 'diamond').length >= 16, 'diamond task count preserved');
assert(allTasks.filter(task => task.tier === 'master').length >= 16, 'master task count preserved');
assert(allTasks.filter(task => task.tier === 'challenger').length >= 7, 'challenger task count includes CTO-07');

const knownAgents = [
  'mais_cto',
  'mais_back_master',
  'mais_front_master',
  'mais_qa_master',
  'mais_back_one',
  'mais_front_two',
  'mais_qa_worker_two',
  'mais_sec_worker_one'
];

for (const agentName of knownAgents) {
  const tier = detectTier(agentName);
  const domain = runner.detectDomain(agentName);
  const tasks = runner.filterTasks(allTasks, tier, domain);
  assert(tasks.length >= 1, agentName + ' has benchmark coverage');
}

assert(!allTasks.some(task => /mais_back_one|mais_front_master/.test(task.goodOutput || '')),
  'no task hardcodes concrete escalation agents');
assert(allTasks.some(task => task.id === 'QA-ADV-01'), 'suite includes QA adversarial task');
assert(allTasks.some(task => task.id === 'SEC-ADV-01'), 'suite includes security adversarial task');

for (const tier of ['emerald', 'diamond', 'master', 'challenger']) {
  const sum = Object.values(PHASE3_WEIGHTS[tier]).reduce((acc, value) => acc + value, 0);
  assert(Math.abs(sum - 1.0) < 0.001, 'phase3 weights sum to 1 for ' + tier);
}

assert(TIER_ACTIVE_DIMENSIONS.emerald.includes('TX'), 'emerald keeps TX active');
assert(TIER_ACTIVE_DIMENSIONS.master.includes('DQ'), 'master keeps DQ active');
assert(TIER_ACTIVE_DIMENSIONS.challenger.includes('CO'), 'challenger keeps CO active');

console.log('');
console.log('Tests: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
if (failed > 0) process.exit(1);
