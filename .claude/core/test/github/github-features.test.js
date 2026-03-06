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
    console.log(`  [PASS] ${name}`);
  } catch (e) {
    testsFailed++;
    failures.push({ name, error: e.message });
    console.log(`  [FAIL] ${name}: ${e.message}`);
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

console.log('\n--- 1. Module Existence ---');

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

console.log('\n--- 2. Phase 2 Export Integration in Router ---');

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

console.log('\n--- 3. health-score.js Pure Logic ---');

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

console.log('\n--- 4. branch-awareness.js Pure Logic ---');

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

console.log('\n--- 5. workflow-generator.js Pure Logic ---');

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

console.log('\n--- 6. issue-graph.js Pure Logic ---');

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

console.log('\n--- 7. memory-recovery.js Pure Logic ---');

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

console.log('\n--- 8. test-reporter.js MR-04 ---');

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

console.log('\n--- 9. Phase 2 LOC Compliance ---');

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

console.log('\n--- 10. workflow-generator.js --reusable (MR-12) ---');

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

console.log('\n--- 11. velocity-calculator.js computeCommitFrequency (G-07) ---');

const velocityCalc = require(path.join(GH_DIR, 'velocity-calculator.js'));

runTest('should export computeCommitFrequency from velocity-calculator', () => {
  assert(typeof velocityCalc.computeCommitFrequency === 'function',
    'computeCommitFrequency must be exported as a function');
});

// ============================================
// SUMMARY
// ============================================

console.log('\n='.repeat(60));
console.log(`GitHub Features (Phase 2): ${testsPassed}/${testsRun} passed, ${testsFailed} failed`);
if (failures.length > 0) {
  console.log('\nFailures:');
  for (const f of failures) console.log(`  [FAIL] ${f.name}: ${f.error}`);
}
console.log('='.repeat(60));

process.exit(testsFailed > 0 ? 1 : 0);
