'use strict';

const fs = require('fs');
const path = require('path');
const runner = require('../runtime/agent-benchmark-runner');
const evalLib = require('../runtime/agent-eval-lib');
const { AUTO_DEFENSE_TASKS_PATH } = require('../runtime/studio-contract');

const {
  loadTasks,
  loadAutoDefenseTasks,
  filterTasks,
  aggregateResults,
  detectDomain,
  executeTask,
  runBenchmark,
  generateReport,
  TIER_TIMEOUTS
} = runner;

const { detectTier } = evalLib;
const originalAutoDefenseBank = fs.readFileSync(AUTO_DEFENSE_TASKS_PATH, 'utf8');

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

const allTasks = loadTasks();

assert(Array.isArray(allTasks) && allTasks.length >= 79, 'loadTasks returns baseline + adversarial suite');
assert(allTasks.some(task => task.id === 'BACK-ADV-01'), 'loadTasks includes BACK-ADV-01');
assert(allTasks.some(task => task.id === 'CTO-07'), 'loadTasks includes CTO-07');
assert(Array.isArray(loadAutoDefenseTasks()), 'loadAutoDefenseTasks returns array');

const backEmeralds = filterTasks(allTasks, 'emerald', 'back');
assert(backEmeralds.length >= 5, 'emerald back suite includes adversarial extension');
assert(backEmeralds.some(task => task.id === 'BACK-ADV-01'), 'emerald back suite contains adversarial task');

const challengerTasks = filterTasks(allTasks, 'challenger', 'back');
assert(challengerTasks.length >= 7, 'challenger suite includes extra adversarial task');

assert(TIER_TIMEOUTS.emerald === 120000, 'emerald timeout remains 120s');
assert(TIER_TIMEOUTS.challenger === 300000, 'challenger timeout remains 300s');

const gapAgg = aggregateResults([{
  taskId: 'BACK-ADV-01',
  output: '',
  timedOut: false,
  runnabilityGap: true,
  durationMs: 0,
  gradedResult: null
}]);
assert(gapAgg.score === null, 'aggregateResults returns null when only runnability gaps exist');

assert(detectDomain('mais_qa_worker_two') === 'qa', 'detectDomain resolves qa domain');
assert(detectTier('mais_cto') === 'challenger', 'detectTier still resolves challenger');

const execResult = executeTask('mais_back_one', { id: 'BACK-ADV-01', prompt: 'test' }, 120000);
assert(execResult.runnabilityGap === true, 'executeTask remains explicit about RUNNABILITY_GAP');

const benchResult = runBenchmark({
  agentName: 'mais_back_one',
  tier: 'emerald',
  domain: 'back',
  tasks: backEmeralds.slice(0, 2),
  agentManifest: runner.loadAgentManifest('mais_back_one')
});
assert(Array.isArray(benchResult.taskResults) && benchResult.taskResults.length === 2, 'runBenchmark returns task results');

try {
  const report = generateReport({
    agentName: 'mais_back_one',
    tier: 'emerald',
    domain: 'back',
    phase3Result: {
      score: 72,
      defects: [{ priority: 'P1', dimension: 'BF', description: 'weak behavior', fix: 'tighten task flow' }],
      gradableCount: 1,
      totalCount: 1,
      taskResults: [{
        taskId: 'BACK-ADV-01',
        gradedResult: { task_score: 72, evidence: {}, defects: [] }
      }]
    }
  });
  assert(report.agent_name === 'mais_back_one', 'generateReport returns report object');
  assert(report.origin === 'v2-native', 'generateReport tags report as v2-native');
  assert(report.contract_version === '2.0.0', 'generateReport includes contract version');
  assert(report.confidence && typeof report.confidence.score === 'number', 'generateReport includes confidence');
  assert(Array.isArray(report.learning_events), 'generateReport includes learning_events');
} finally {
  fs.writeFileSync(AUTO_DEFENSE_TASKS_PATH, originalAutoDefenseBank, 'utf8');
}

console.log('');
console.log('Tests: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
if (failed > 0) process.exit(1);
