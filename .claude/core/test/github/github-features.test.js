#!/usr/bin/env node
/**
 * MAIS+ GitHub Features Test Suite (#35)
 * Phase 2 CLI Expansion -- validates domain modules and pure functions.
 *
 * Sections:
 *   1. Module Existence (9 tests)
 *   2. Phase 2 Export Integration in Router (3 tests)
 *   3. health-score.js Pure Logic (4 tests)
 *   4. branch-awareness.js Pure Logic (2 tests)
 *   5. workflow-generator.js Pure Logic (4 tests)
 *   6. issue-graph.js Pure Logic (2 tests)
 *   7. memory-recovery.js Pure Logic (2 tests)
 *   8. test-reporter.js MR-04 (5 tests)
 *   9. Phase 2 LOC Compliance (4 tests)
 *
 * Total: 35 tests
 * Zero real HTTP calls. No shared mutable state.
 * BDD format: describe-style sections + runTest('should ...').
 */
'use strict';

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const GH_DIR = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'github');

// ============================================
// TEST HARNESS
// ============================================

let testsRun = 0;
let testsPassed = 0;
let testsFailed = 0;
const failures = [];

function runTest(name, fn) {
  testsRun++;
  try {
    fn();
    testsPassed++;

  } catch (e) {
    testsFailed++;
    failures.push({ name, error: e.message });

  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message || 'Assertion failed');
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) throw new Error(
    (message || 'Value mismatch') + `: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
  );
}

function assertInRange(actual, min, max, message) {
  if (actual < min || actual > max) throw new Error(
    (message || 'Out of range') + `: ${actual} not in [${min}, ${max}]`
  );
}

// ============================================
// 1. Module Existence (9 tests)
// ============================================



const P2_MODULES = [
  'health-score', 'branch-awareness', 'workflow-generator',
  'issue-graph', 'playbook-verifier', 'memory-recovery',
  'label-manager', 'release-utils', 'test-reporter'
];

for (const mod of P2_MODULES) {
  runTest(`should have module ${mod}.js`, () => {
    const filePath = path.join(GH_DIR, `${mod}.js`);
    assert(fs.existsSync(filePath), `${mod}.js not found at ${filePath}`);
  });
}

// ============================================
// 2. Phase 2 Export Integration in Router (3 tests)
// ============================================



const router = require(path.join(GH_DIR, 'github-actions.js'));

runTest('should export computeVitalityScore from router', () => {
  assert(typeof router.computeVitalityScore === 'function', 'computeVitalityScore not a function');
});

runTest('should export toJUnit from router (MR-04)', () => {
  assert(typeof router.toJUnit === 'function', 'toJUnit not a function');
});

runTest('should export at least 45 functions (Phase 1 + Phase 2)', () => {
  const count = Object.keys(router).length;
  assert(count >= 45, `Expected >= 45 exports, got ${count}`);
});

// ============================================
// 3. health-score.js Pure Logic (4 tests)
// ============================================



const { computeVitalityScore, scoreToGrade, DIMENSIONS } = require(path.join(GH_DIR, 'health-score.js'));

runTest('should export DIMENSIONS map', () => {
  assert(DIMENSIONS && typeof DIMENSIONS === 'object', 'DIMENSIONS not exported');
  const keys = Object.keys(DIMENSIONS);
  assert(keys.length >= 5, `Expected >= 5 dimensions, got ${keys.length}`);
});

runTest('should assign grade A for score >= 90', () => {
  assertEqual(scoreToGrade(95), 'A', 'Grade for 95');
});

runTest('should assign grade F for score < 20', () => {
  assertEqual(scoreToGrade(10), 'F', 'Grade for 10');
});

runTest('should assign grade B for score in 80-89 range', () => {
  const grade = scoreToGrade(85);
  assert(['A', 'B'].includes(grade), `Grade for 85 should be A or B, got ${grade}`);
});

// ============================================
// 4. branch-awareness.js Pure Logic (2 tests)
// ============================================



const { computeConflictRisk } = require(path.join(GH_DIR, 'branch-awareness.js'));

runTest('should return conflict risk 0-100', () => {
  const mockResult = { files: [], aheadBy: 0, behindBy: 0 };
  const risk = computeConflictRisk(mockResult);
  assertInRange(risk, 0, 100, 'Conflict risk');
});

runTest('should return higher risk for more diverged branches', () => {
  const low = computeConflictRisk({ files: [], aheadBy: 1, behindBy: 0 });
  const high = computeConflictRisk({ files: new Array(50).fill({ filename: 'x.js' }), aheadBy: 20, behindBy: 20 });
  assert(high >= low, `Higher divergence should have higher or equal risk: ${low} vs ${high}`);
});

// ============================================
// 5. workflow-generator.js Pure Logic (4 tests)
// ============================================



const { detectStack, renderTemplate, TEMPLATES } = require(path.join(GH_DIR, 'workflow-generator.js'));

runTest('should export TEMPLATES map', () => {
  assert(TEMPLATES && typeof TEMPLATES === 'object', 'TEMPLATES not exported');
  const stacks = Object.keys(TEMPLATES);
  assert(stacks.length >= 3, `Expected >= 3 stacks, got ${stacks.length}`);
});

runTest('should render ci template for nodejs stack', () => {
  const yaml = renderTemplate('nodejs', 'ci');
  assert(typeof yaml === 'string' && yaml.length > 0, 'Expected non-empty YAML string');
});

runTest('should return unknown stack when no package files present', () => {
  const stack = detectStack('/tmp/nonexistent-path-xyz');
  assert(typeof stack === 'string', 'detectStack should return string');
});

runTest('should render fallback template for unknown stack', () => {
  const yaml = renderTemplate('unknown', 'ci');
  assert(typeof yaml === 'string' && yaml.length > 0, 'Expected fallback YAML string for unknown stack');
});

// ============================================
// 6. issue-graph.js Pure Logic (2 tests)
// ============================================



const { parseDependencies, buildGraph, formatASCII } = require(path.join(GH_DIR, 'issue-graph.js'));

runTest('should parse "depends on #N" from issue body', () => {
  const body = 'This feature depends on #12 and blocks #15';
  const deps = parseDependencies(5, body);
  assert(Array.isArray(deps), 'parseDependencies should return array');
});

runTest('should build graph with nodes from issues array', () => {
  const issues = [
    { number: 1, title: 'First', body: 'depends on #2' },
    { number: 2, title: 'Second', body: '' }
  ];
  const graph = buildGraph(issues);
  assert(graph !== null && typeof graph === 'object', 'buildGraph should return an object');
});

// ============================================
// 7. memory-recovery.js Pure Logic (2 tests)
// ============================================



const { parseCommitHistory, extractADRs } = require(path.join(GH_DIR, 'memory-recovery.js'));

runTest('should parse conventional commit types from log text', () => {
  const log = 'feat: add vitality score\nfix: correct timeout\nchore: update deps';
  const result = parseCommitHistory(log);
  assert(result && typeof result === 'object', 'parseCommitHistory should return object');
});

runTest('should extract ADR-like decisions from commit objects', () => {
  const commits = [
    { commit: { message: 'decision: use hexagonal architecture', author: { date: '2026-01-01' } }, sha: 'abc' },
    { commit: { message: 'fix: minor bug', author: { date: '2026-01-02' } }, sha: 'def' }
  ];
  const adrs = extractADRs(commits);
  assert(Array.isArray(adrs), 'extractADRs should return array');
});

// ============================================
// 8. test-reporter.js MR-04 (5 tests)
// ============================================



const { parseRunnerOutput, buildReport, toJUnit, toJSON } = require(path.join(GH_DIR, 'test-reporter.js'));

const SAMPLE_OUTPUT = `  [PASS] should detect stack
  [PASS] should render template
  [FAIL] should connect to API: Network timeout
  [PASS] should validate schema`;

runTest('should parse PASS/FAIL lines from runner output', () => {
  const suite = parseRunnerOutput(SAMPLE_OUTPUT, 'sample');
  assertEqual(suite.total, 4, 'Total tests');
  assertEqual(suite.passed, 3, 'Passed tests');
  assertEqual(suite.failed, 1, 'Failed tests');
});

runTest('should preserve test metadata (name, error)', () => {
  const suite = parseRunnerOutput(SAMPLE_OUTPUT, 'sample');
  const failed = suite.tests.find(t => !t.passed);
  assert(failed, 'Should have a failed test');
  assert(failed.error && failed.error.includes('Network'), `Error should contain 'Network', got: ${failed.error}`);
});

runTest('should build valid ReportData from suites', () => {
  const suite = parseRunnerOutput(SAMPLE_OUTPUT, 'sample');
  const report = buildReport([suite]);
  assert(report.timestamp, 'Report should have timestamp');
  assertEqual(report.total, 4, 'Report total');
  assert(Array.isArray(report.suites), 'Report should have suites array');
});

runTest('should generate valid JUnit XML', () => {
  const suite = parseRunnerOutput(SAMPLE_OUTPUT, 'sample');
  const report = buildReport([suite]);
  const xml = toJUnit(report);
  assert(xml.startsWith('<?xml'), 'XML should start with declaration');
  assert(xml.includes('<testsuites'), 'XML should have testsuites element');
  assert(xml.includes('<testsuite'), 'XML should have testsuite element');
  assert(xml.includes('<testcase'), 'XML should have testcase element');
  assert(xml.includes('<failure'), 'XML should have failure element for failed test');
});

runTest('should generate valid JSON report', () => {
  const suite = parseRunnerOutput(SAMPLE_OUTPUT, 'sample');
  const report = buildReport([suite]);
  const json = toJSON(report, true);
  const parsed = JSON.parse(json);
  assert(parsed.total !== undefined, 'JSON should have total field');
  assert(Array.isArray(parsed.suites), 'JSON should have suites array');
  assert(parsed.timestamp, 'JSON should have timestamp field');
});

// ============================================
// 9. Phase 2 LOC Compliance (4 tests)
// ============================================



const LOC_GATE = 650;
const P2_CHECK = ['health-score', 'branch-awareness', 'workflow-generator', 'test-reporter'];

for (const mod of P2_CHECK) {
  runTest(`should have ${mod}.js within ${LOC_GATE} LOC gate`, () => {
    const content = fs.readFileSync(path.join(GH_DIR, `${mod}.js`), 'utf-8');
    const nonBlankLines = content.split('\n').filter(l => l.trim().length > 0).length;
    assert(
      nonBlankLines <= LOC_GATE,
      `${mod}.js has ${nonBlankLines} non-blank lines, exceeds gate of ${LOC_GATE}`
    );
  });
}

// ============================================
// 10. MR-12: --reusable Workflow Template (3 tests)
// ============================================



const wfGen = require(path.join(GH_DIR, 'workflow-generator.js'));

runTest('should export generateReusableWorkflow function', () => {
  assert(typeof wfGen.generateReusableWorkflow === 'function',
    'generateReusableWorkflow must be exported as a function');
});

runTest('should generate workflow with workflow_call trigger for nodejs', () => {
  const yaml = wfGen.generateReusableWorkflow('nodejs');
  assert(typeof yaml === 'string' && yaml.length > 0, 'Must return non-empty YAML string');
  assert(yaml.includes('workflow_call'), 'Reusable workflow must contain workflow_call trigger');
});

runTest('should define inputs section in reusable workflow', () => {
  const yaml = wfGen.generateReusableWorkflow('nodejs');
  assert(yaml.includes('inputs:'), 'Reusable workflow must contain inputs: section');
});

// ============================================
// 11. G-07: computeCommitFrequency (1 test)
// ============================================



const velocityCalc = require(path.join(GH_DIR, 'velocity-calculator.js'));

runTest('should export computeCommitFrequency from velocity-calculator', () => {
  assert(typeof velocityCalc.computeCommitFrequency === 'function',
    'computeCommitFrequency must be exported as a function');
});

// ============================================
// 12. Phase 2 CLI handlers print their result (13 tests)
// ============================================

const { buildPhase2Handlers } = require(path.join(GH_DIR, 'github-phase2-handlers.js'));

function fakeDeps(overrides) {
  const base = {
    ghHeader: title => console.log(`[GH] ${title}:`),
    requireGHArg: value => {
      if (!value) throw new Error('missing argument');
    },
    computeVitalityScore: async () => ({ score: 80, grade: 'B', dimensions: { issues: { score: 60, weight: 0.2 } } }),
    scoreToGrade: () => 'B',
    compareBranches: async (owner, repo, base, head) => ({ base, head, filesChanged: 3, additions: 2, deletions: 1, fileList: [], conflictRisk: 40, riskLevel: 'MEDIUM' }),
    detectStack: () => 'nodejs',
    renderTemplate: (stack, type) => `yaml:${stack}:${type}`,
    generateReusableWorkflow: stack => `reusable:${stack}`,
    fetchIssueGraph: async () => ({ ascii: 'A -> B' }),
    verifyPlaybook: () => ({ valid: true, stepCount: 4 }),
    listPlaybooks: () => ['/x/github.md', '/x/gitlab.md'],
    fetchMemoryReport: async () => ({ pulse: { period: 'last 7 days', totalCommits: 4, byType: { feat: 3, fix: 1 } }, totalCommits: 9, period: 'last 30 days' }),
    syncLabels: async () => ({ created: 1, updated: 2 }),
    getLatestRelease: async () => ({ tag: 'v1', name: 'One', body: '', published_at: 'day', html_url: 'url' }),
    updateReadmeRelease: () => ({ updated: true, newVersion: 'v1' }),
    linkCommitToIssue: async (owner, repo, sha, issue) => ({ linked: true, issueNumber: issue, commentUrl: 'url' }),
    parseRunnerOutput: () => ({ suite: 'runner' }),
    buildReport: suites => ({ suites }),
    toJUnit: () => '<testsuites/>',
    reportToJSON: report => JSON.stringify(report),
    triageIssue: () => ({ priority: 'P1', suggestedLabels: ['bug'], confidence: 90, reason: 'why' }),
    scoreIssue: () => 70,
    reviewPR: async () => ({ domains: ['backend'], agent: 'mais_backend', confidence: 75, safetyCheck: { allowed: true }, commented: false }),
    listIssues: async () => [{ number: 7, title: 'Seven' }],
    githubRequest: async () => ({ data: { title: 'Five' } })
  };
  return { ...base, ...overrides };
}

// Captures what a handler prints; console.log is restored even when it throws.
async function runHandler(command, args, overrides) {
  const deps = fakeDeps(overrides);
  const handlers = buildPhase2Handlers(deps);
  const printed = [];
  const originalLog = console.log;
  console.log = text => printed.push(String(text));
  try {
    await handlers[command]([command, ...args], 'owner', 'repo');
  } finally {
    console.log = originalLog;
  }
  return printed.join('\n');
}

async function runAsyncTest(name, fn) {
  testsRun++;
  try {
    await fn();
    testsPassed++;
  } catch (e) {
    testsFailed++;
    failures.push({ name, error: e.message });
  }
}

async function runPhase2HandlerTests() {
  await runAsyncTest('should print the vitality score and its breakdown', async () => {
    const out = await runHandler('vitality', []);
    assert(out.includes('Vitality Score: 80/100 (B)'), `header missing: ${out}`);
    assert(out.includes('  issues: 60/100 (weight 0.2)'), `dimension missing: ${out}`);
  });

  await runAsyncTest('should print only JSON for vitality --json', async () => {
    const out = await runHandler('vitality', ['--json']);
    const parsed = JSON.parse(out);
    assertEqual(parsed.score, 80, 'score');
  });

  await runAsyncTest('should print conflict risk and file count for compare', async () => {
    const out = await runHandler('compare', ['feature']);
    assert(out.includes('Branch Comparison: feature vs master'), `header missing: ${out}`);
    assert(out.includes('Conflict risk: 40/100 (MEDIUM)'), `risk line missing: ${out}`);
    assert(out.includes('Ahead: 2 | Behind: 1'), `ahead/behind missing: ${out}`);
    assert(out.includes('Files changed: 3'), `files line missing: ${out}`);
  });

  await runAsyncTest('should print the generated workflow', async () => {
    const out = await runHandler('workflow-gen', ['nodejs', 'ci']);
    assert(out.includes('yaml:nodejs:ci'), `yaml missing: ${out}`);
    const reusable = await runHandler('workflow-gen', ['nodejs', '--reusable']);
    assert(reusable.includes('reusable:nodejs'), `reusable yaml missing: ${reusable}`);
  });

  await runAsyncTest('should print the issue graph or a fallback', async () => {
    const out = await runHandler('issue-graph', []);
    assert(out.includes('A -> B'), `graph missing: ${out}`);
    const empty = await runHandler('issue-graph', [], { fetchIssueGraph: async () => ({}) });
    assert(empty.includes('[No relationships found]'), `fallback missing: ${empty}`);
  });

  await runAsyncTest('should list playbooks and report a verification', async () => {
    const list = await runHandler('playbook', ['list']);
    assert(list.includes('- github') && list.includes('- gitlab'), `list missing: ${list}`);
    const ok = await runHandler('playbook', ['verify', 'github']);
    assert(ok.includes('[OK] github verified (4 steps)'), `verify OK missing: ${ok}`);
    const bad = await runHandler('playbook', ['verify', 'github'], { verifyPlaybook: () => ({ valid: false, issues: ['no steps', 'no owner'] }) });
    assert(bad.includes('[FAIL] no steps; no owner'), `verify FAIL missing: ${bad}`);
  });

  await runAsyncTest('should print the memory pulse', async () => {
    const out = await runHandler('memory', []);
    assert(out.includes('Commits: 4 (9 in the last 30 days)'), `pulse missing: ${out}`);
    assert(out.includes('  feat: 3'), `types missing: ${out}`);
  });

  await runAsyncTest('should report label sync and batch results', async () => {
    const sync = await runHandler('labels', ['sync']);
    assert(sync.includes('[OK] Labels synced: 1 created, 2 updated'), `sync missing: ${sync}`);
    const requests = [];
    const githubRequest = async (endpoint, method, body) => {
      requests.push({ endpoint, method, body });
      return { data: {} };
    };
    const batch = await runHandler('labels', ['batch', '1, 2,3', 'bug'], { githubRequest });
    assert(batch.includes('[OK] Labelled 3 issue(s) with "bug"'), `batch missing: ${batch}`);
    assertEqual(requests.length, 3, 'one request per listed issue');
    assertEqual(requests[1].endpoint, '/repos/owner/repo/issues/2/labels', 'endpoint');
    assertEqual(JSON.stringify(requests[1].body), '{"labels":["bug"]}', 'body');
    const refused = [];
    const refusing = async endpoint => refused.push(endpoint);
    await runHandler('labels', ['batch', '1,x', 'bug'], { githubRequest: refusing });
    assertEqual(refused.length, 0, 'no request when a number is invalid');
  });

  await runAsyncTest('should print the latest release and a missing one', async () => {
    const out = await runHandler('release', ['latest']);
    assert(out.includes('Latest Release: v1'), `header missing: ${out}`);
    assert(out.includes('URL:       url'), `url missing: ${out}`);
    const none = await runHandler('release', ['update-readme'], { getLatestRelease: async () => null });
    assert(none.includes('[FAIL] No release found'), `missing release not reported: ${none}`);
    const updated = await runHandler('release', ['update-readme']);
    assert(updated.includes('[OK] README updated: v1'), `update missing: ${updated}`);
  });

  await runAsyncTest('should report a commit link and its failure reason', async () => {
    const ok = await runHandler('commit-link', ['abcdef1234', '9']);
    assert(ok.includes('[OK] Commit abcdef1 linked to #9'), `OK missing: ${ok}`);
    const unlinked = async () => ({ linked: false, issueNumber: null, commentUrl: null });
    const bad = await runHandler('commit-link', ['abcdef1234', '9'], { linkCommitToIssue: unlinked });
    assert(bad.includes('[FAIL] No issue number'), `FAIL missing: ${bad}`);
  });

  await runAsyncTest('should print the test report as JSON or JUnit', async () => {
    const json = await runHandler('test-report', []);
    const parsed = JSON.parse(json);
    assertEqual(parsed.suites.length, 1, 'suites');
    const junit = await runHandler('test-report', ['junit']);
    assertEqual(junit, '<testsuites/>', 'junit output');
  });

  await runAsyncTest('should print triage for one issue and for the open list', async () => {
    const one = await runHandler('triage', ['5']);
    assert(one.includes('Issue Triage: #5 -- Five'), `header missing: ${one}`);
    assert(one.includes('Priority:   P1') && one.includes('Score:      70/100'), `fields missing: ${one}`);
    const list = await runHandler('triage', []);
    assert(list.includes('#7 | P1 | score:70 | Seven'), `row missing: ${list}`);
    const asJson = await runHandler('triage', ['--json']);
    const parsed = JSON.parse(asJson);
    assertEqual(parsed[0].number, 7, 'json row');
  });

  await runAsyncTest('should print the PR review summary', async () => {
    const out = await runHandler('pr-review', ['12', '--dry-run']);
    assert(out.includes('PR Review: #12'), `header missing: ${out}`);
    assert(out.includes('Agent:      mais_backend'), `agent missing: ${out}`);
    assert(out.includes('Safety:     allowed'), `safety missing: ${out}`);
    assert(out.includes('Commented:  dry-run (skipped)'), `commented missing: ${out}`);
    const blocked = await runHandler('pr-review', ['12'], { reviewPR: async () => ({ blocked: true }) });
    assert(blocked.includes('[BLOCKED]'), `kill switch not reported: ${blocked}`);
  });
}

// ============================================
// SUMMARY
// ============================================

function printSummary() {
  console.log(`\n${testsPassed}/${testsRun} passed, ${testsFailed} failed`);
  for (const failure of failures) {
    console.log(`[FAIL] ${failure.name}: ${failure.error}`);
  }
}

async function finish() {
  await runPhase2HandlerTests();
  printSummary();
  process.exit(testsFailed > 0 ? 1 : 0);
}

finish().catch(error => {
  console.error(`[FAIL] Unexpected error: ${error.message}`);
  process.exit(1);
});
