'use strict';
/**
 * Agent Benchmark Runner Tests -- MAIS+ Framework v10.3.2
 * Tests: loadTasks, filterTasks, aggregateResults, detectDomain, executeTask,
 *        runBenchmark, generateReport, TIER_TIMEOUTS
 * 25 assertions.
 */

const path = require('path');
const runner = require('../../scripts/hardening/agent-benchmark-runner');
const evalLib = require('../../scripts/hardening/agent-eval-lib');

const {
  loadTasks,
  filterTasks,
  aggregateResults,
  detectDomain,
  executeTask,
  runBenchmark,
  generateReport,
  TIER_TIMEOUTS
} = runner;

const { detectTier } = evalLib;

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

// ─── Setup: pre-load tasks once for reuse ─────────────────────────────────────

const ALL_TASKS = loadTasks();

// ─── 1. loadTasks() returns >= 60 tasks ──────────────────────────────────────

assert(Array.isArray(ALL_TASKS) && ALL_TASKS.length >= 60,
  'loadTasks() returns array of >= 60 tasks (markdown has 70)');

// ─── 2. Each task has required fields: id, tier, domain, prompt ───────────────

const firstFive = ALL_TASKS.slice(0, 5);
const allHaveRequiredFields = firstFive.every(
  t => t.id && t.tier && t.domain && typeof t.prompt === 'string'
);
assert(allHaveRequiredFields, 'each task has required fields: id, tier, domain, prompt (first 5)');

// ─── 3. filterTasks(emerald, back) returns exactly 4 tasks ───────────────────

const backEmeralds = filterTasks(ALL_TASKS, 'emerald', 'back');
assert(backEmeralds.length === 4,
  'filterTasks(emerald, back) returns exactly 4 tasks (BACK-01..BACK-04)');

// ─── 4. filterTasks(diamond, back) inherits emerald tasks (>= 6) ─────────────
// Tier inheritance: diamond loads diamond + emerald tasks for domain.
// Expected: 2 diamond (BACK-D01, BACK-D02) + 4 emerald (BACK-01..04) = 6

const backDiamonds = filterTasks(ALL_TASKS, 'diamond', 'back');
assert(backDiamonds.length >= 6,
  'filterTasks(diamond, back) includes tier inheritance: >= 6 tasks (2D + 4E)');
assert(backDiamonds.some(t => t.tier === 'diamond'),
  'filterTasks(diamond, back) includes diamond-tier tasks');
assert(backDiamonds.some(t => t.tier === 'emerald'),
  'filterTasks(diamond, back) includes inherited emerald-tier tasks');

// ─── 5. filterTasks(master, back) inherits diamond + emerald (>= 8) ──────────
// Tier inheritance: master loads master + diamond + emerald tasks for domain.
// Expected: 2 master (BACK-M01, BACK-M02) + 2 diamond + 4 emerald = 8

const backMasters = filterTasks(ALL_TASKS, 'master', 'back');
assert(backMasters.length >= 8,
  'filterTasks(master, back) includes tier inheritance: >= 8 tasks (2M + 2D + 4E)');
assert(backMasters.some(t => t.tier === 'master'),
  'filterTasks(master, back) includes master-tier tasks');
assert(backMasters.some(t => t.tier === 'diamond'),
  'filterTasks(master, back) includes inherited diamond-tier tasks');
assert(backMasters.some(t => t.tier === 'emerald'),
  'filterTasks(master, back) includes inherited emerald-tier tasks');

// ─── 6. filterTasks(challenger, any) returns >= 6 tasks ──────────────────────

const challengerTasks = filterTasks(ALL_TASKS, 'challenger', null);
assert(challengerTasks.length >= 6,
  'filterTasks(challenger, null) returns >= 6 tasks (domain ignored for challenger)');

// ─── 7-10. TIER_TIMEOUTS values ───────────────────────────────────────────────

assert(TIER_TIMEOUTS.emerald === 120000,    'TIER_TIMEOUTS.emerald === 120000');
assert(TIER_TIMEOUTS.diamond === 180000,    'TIER_TIMEOUTS.diamond === 180000');
assert(TIER_TIMEOUTS.master === 240000,     'TIER_TIMEOUTS.master === 240000');
assert(TIER_TIMEOUTS.challenger === 300000, 'TIER_TIMEOUTS.challenger === 300000');

// ─── 11. aggregateResults([]) returns score: null ────────────────────────────

const emptyAgg = aggregateResults([]);
assert(emptyAgg.score === null,
  'aggregateResults([]) returns score: null');

// ─── 12. aggregateResults with one runnabilityGap task returns score: null ───

const gapTaskResults = [{
  taskId: 'BACK-01',
  taskDef: { id: 'BACK-01', tier: 'emerald', domain: 'back', prompt: 'test', goodOutput: '', failurePatterns: '', primaryDimensions: [] },
  output: '',
  timedOut: false,
  runnabilityGap: true,
  durationMs: 0,
  gradedResult: null
}];
const gapAgg = aggregateResults(gapTaskResults);
assert(gapAgg.score === null,
  'aggregateResults with one runnabilityGap task returns score: null');

// ─── 13. aggregateResults with one gradable task (score 80) returns score 80 ─

const gradableTaskResults = [{
  taskId: 'BACK-01',
  taskDef: { id: 'BACK-01', tier: 'emerald', domain: 'back', prompt: 'test', goodOutput: '', failurePatterns: '', primaryDimensions: [] },
  output: 'some output',
  timedOut: false,
  runnabilityGap: false,
  durationMs: 100,
  gradedResult: { task_score: 80, defects: [], scores: {}, evidence: {} }
}];
const gradableAgg = aggregateResults(gradableTaskResults);
assert(gradableAgg.score === 80,
  'aggregateResults with one gradable task (score 80) returns score: 80');

// ─── 14-17. detectDomain() ────────────────────────────────────────────────────

assert(detectDomain('mais_back_worker_one') === 'back',         'detectDomain(mais_back_worker_one) === back');
assert(detectDomain('mais_front_one') === 'front',              'detectDomain(mais_front_one) === front');
assert(detectDomain('mais_qa_master') === 'qa',                 'detectDomain(mais_qa_master) === qa');
assert(detectDomain('mais_cto') === 'cross-domain',             'detectDomain(mais_cto) === cross-domain');

// ─── 18. loadAgentManifest returns object with name field ────────────────────

const manifest = runner.loadAgentManifest('mais_back_one');
assert(manifest && manifest.name === 'mais_back_one',
  'loadAgentManifest returns object with name field');

// ─── 19. executeTask returns object with runnabilityGap: true ────────────────

const execResult = executeTask('mais_back_one', { id: 'BACK-01', prompt: 'test' }, 120000);
assert(execResult && execResult.runnabilityGap === true,
  'executeTask returns object with runnabilityGap: true');

// ─── 20. runBenchmark returns taskResults array ───────────────────────────────

const benchResult = runBenchmark({
  agentName: 'mais_back_one',
  tier: 'emerald',
  domain: 'back',
  tasks: backEmeralds.slice(0, 1),
  agentManifest: manifest
});
assert(Array.isArray(benchResult.taskResults),
  'runBenchmark returns taskResults array');

// ─── 21. generateReport returns object with agent_name field ─────────────────

const mockAgg = { score: 75, defects: [], gradableCount: 0, totalCount: 1 };
const report = generateReport({ agentName: 'mais_back_one', tier: 'emerald', domain: 'back', phase3Result: mockAgg });
assert(report && report.agent_name === 'mais_back_one',
  'generateReport returns object with agent_name field');

// ─── 22. No hardcoded escalation targets in task goodOutput ──────────────────

const badTargets = ['mais_back_one', 'mais_front_master'];
const hasHardcoded = ALL_TASKS.some(
  t => badTargets.some(target => (t.goodOutput || '').includes(target))
);
assert(!hasHardcoded,
  'no task goodOutput contains hardcoded escalation targets (mais_back_one, mais_front_master)');

// ─── 23. All tasks have valid tier value ──────────────────────────────────────

const validTiers = new Set(['emerald', 'diamond', 'master', 'challenger']);
const allValidTier = ALL_TASKS.every(t => validTiers.has(t.tier));
assert(allValidTier,
  'all tasks have valid tier value (emerald|diamond|master|challenger)');

// ─── 24. Tier detection in benchmark matches agent-eval-lib ──────────────────

assert(detectTier('mais_cto') === 'challenger',
  'tier detection in benchmark matches agent-eval-lib: detectTier(mais_cto) === challenger');

// ─── 25. filterTasks emerald excludes diamond tasks ──────────────────────────

const emeraldOnly = filterTasks(ALL_TASKS, 'emerald', 'back');
const noDiamondInEmerald = emeraldOnly.every(t => t.tier !== 'diamond');
assert(noDiamondInEmerald,
  'filterTasks emerald excludes diamond tasks');

// ─── Summary ──────────────────────────────────────────────────────────────────

console.log('');
console.log('Tests: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
if (failed > 0) { process.exit(1); }
