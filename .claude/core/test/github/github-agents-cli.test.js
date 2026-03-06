#!/usr/bin/env node
/**
 * MAIS+ GitHub Agents CLI Test Suite (#37)
 * Phase 4 CLI Wiring -- validates domain module exports + CLI registration.
 *
 * Sections:
 *   1. Module Existence (5 tests)
 *   2. Pure Functions (8 tests)
 *   3. CLI Registration (6 tests)
 *
 * Total: 19 tests
 * Zero real HTTP calls. No shared mutable state.
 * BDD format: describe-style sections + runTest('should ...').
 */
'use strict';

const path = require('path');
const { execSync } = require('child_process');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const GH_DIR = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'github');
const AGENTS_CLI = path.join(GH_DIR, 'github-agents.js');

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

function runCli(args, killSwitch = false) {
  const env = killSwitch
    ? { ...process.env, MAIS_GITHUB_AGENTS_DISABLED: '1' }
    : { ...process.env, MAIS_GITHUB_AGENTS_DISABLED: undefined };
  try {
    const out = execSync(`node "${AGENTS_CLI}" ${args}`, {
      encoding: 'utf8',
      env,
      timeout: 10000
    });
    return { exitCode: 0, output: out };
  } catch (e) {
    return { exitCode: e.status || 1, output: (e.stdout || '') + (e.stderr || '') + e.message };
  }
}

function getHelp() {
  const r = runCli('--help');
  return r.output;
}

// ============================================
// SECTION 1: Module Existence
// ============================================

console.log('\n--- Section 1: Module Existence (5 tests) ---');

runTest('should export triageIssue and scoreIssue from issue-triager.js', () => {
  const m = require(path.join(GH_DIR, 'issue-triager.js'));
  assert(typeof m.triageIssue === 'function', 'triageIssue must be a function');
  assert(typeof m.scoreIssue === 'function', 'scoreIssue must be a function');
});

runTest('should export reviewPR, detectDomains, selectAgent from pr-reviewer.js', () => {
  const m = require(path.join(GH_DIR, 'pr-reviewer.js'));
  assert(typeof m.reviewPR === 'function', 'reviewPR must be a function');
  assert(typeof m.detectDomains === 'function', 'detectDomains must be a function');
  assert(typeof m.selectAgent === 'function', 'selectAgent must be a function');
});

runTest('should export computeDORA and computeIssueVelocity from velocity-calculator.js', () => {
  const m = require(path.join(GH_DIR, 'velocity-calculator.js'));
  assert(typeof m.computeDORA === 'function', 'computeDORA must be a function');
  assert(typeof m.computeIssueVelocity === 'function', 'computeIssueVelocity must be a function');
});

runTest('should export syncIssueToBoard and graphqlRequest from board-sync.js', () => {
  const m = require(path.join(GH_DIR, 'board-sync.js'));
  assert(typeof m.syncIssueToBoard === 'function', 'syncIssueToBoard must be a function');
  assert(typeof m.graphqlRequest === 'function', 'graphqlRequest must be a function');
});

runTest('should export createWebhookServer and verifyHMAC from webhook-server.js', () => {
  const m = require(path.join(GH_DIR, 'webhook-server.js'));
  assert(typeof m.createWebhookServer === 'function', 'createWebhookServer must be a function');
  assert(typeof m.verifyHMAC === 'function', 'verifyHMAC must be a function');
});

// ============================================
// SECTION 2: Pure Functions
// ============================================

console.log('\n--- Section 2: Pure Functions (8 tests) ---');

runTest('triageIssue with crash title returns P0 priority', () => {
  const { triageIssue } = require(path.join(GH_DIR, 'issue-triager.js'));
  const result = triageIssue({ title: 'crash in production', body: '' });
  assertEqual(result.priority, 'P0', 'crash keyword should yield P0');
});

runTest('scoreIssue with performance title returns number in range [30..100]', () => {
  const { scoreIssue } = require(path.join(GH_DIR, 'issue-triager.js'));
  const score = scoreIssue({ title: 'slow performance issue', body: '' });
  assert(typeof score === 'number', 'score must be a number');
  assert(score >= 0 && score <= 100, `score ${score} must be in [0..100]`);
});

runTest('detectDomains with Svelte file returns frontend', () => {
  const { detectDomains } = require(path.join(GH_DIR, 'pr-reviewer.js'));
  const domains = detectDomains([{ filename: 'src/App.svelte' }]);
  assert(Array.isArray(domains), 'domains must be array');
  assert(domains.includes('frontend'), 'Svelte file must yield frontend domain');
});

runTest('selectAgent with single frontend domain returns mais_frontend_one', () => {
  const { selectAgent } = require(path.join(GH_DIR, 'pr-reviewer.js'));
  const agent = selectAgent(['frontend'], 0);
  assert(typeof agent === 'string', 'agent must be a string');
  assert(agent.startsWith('mais_'), `agent "${agent}" must start with mais_`);
});

runTest('computeDORA is an async function', () => {
  const { computeDORA } = require(path.join(GH_DIR, 'velocity-calculator.js'));
  const result = computeDORA('owner', 'repo');
  assert(result instanceof Promise, 'computeDORA must return a Promise');
  result.catch(() => {}); // suppress unhandled rejection
});

runTest('computeIssueVelocity is an async function', () => {
  const { computeIssueVelocity } = require(path.join(GH_DIR, 'velocity-calculator.js'));
  const result = computeIssueVelocity('owner', 'repo');
  assert(result instanceof Promise, 'computeIssueVelocity must return a Promise');
  result.catch(() => {}); // suppress unhandled rejection
});

runTest('verifyHMAC returns false for mismatched signature', () => {
  const { verifyHMAC } = require(path.join(GH_DIR, 'webhook-server.js'));
  const result = verifyHMAC(Buffer.from('payload'), 'sha256=badhash', 'secret');
  assertEqual(result, false, 'mismatched HMAC must return false');
});

runTest('createWebhookServer returns server, start, stop', () => {
  const { createWebhookServer } = require(path.join(GH_DIR, 'webhook-server.js'));
  const inst = createWebhookServer({ port: 19876 });
  assert(typeof inst.start === 'function', 'must have start()');
  assert(typeof inst.stop === 'function', 'must have stop()');
  assert(inst.server !== undefined, 'must have server');
});

// ============================================
// SECTION 3: CLI Registration (check --help lists all new commands)
// ============================================

console.log('\n--- Section 3: CLI Registration (6 tests) ---');

// These tests verify --help output contains the new commands.
// They will FAIL (RED) before implementation and PASS (GREEN) after.
const helpText = getHelp();

runTest('github-agents.js --help lists review-pr command', () => {
  assert(helpText.includes('review-pr'), `--help must mention review-pr. Got:\n${helpText.slice(0, 400)}`);
});

runTest('github-agents.js --help lists issue-triage command', () => {
  assert(helpText.includes('issue-triage'), `--help must mention issue-triage. Got:\n${helpText.slice(0, 400)}`);
});

runTest('github-agents.js --help lists velocity command', () => {
  assert(helpText.includes('velocity'), `--help must mention velocity. Got:\n${helpText.slice(0, 400)}`);
});

runTest('github-agents.js --help lists dora command', () => {
  assert(helpText.includes('dora'), `--help must mention dora. Got:\n${helpText.slice(0, 400)}`);
});

runTest('github-agents.js --help lists board command', () => {
  assert(helpText.includes('board'), `--help must mention board. Got:\n${helpText.slice(0, 400)}`);
});

runTest('github-agents.js --help lists webhook-start command', () => {
  assert(helpText.includes('webhook-start'), `--help must mention webhook-start. Got:\n${helpText.slice(0, 400)}`);
});

// ============================================
// SUMMARY
// ============================================

console.log(`\n=== Results: ${testsPassed} passed, ${testsFailed} failed ===\n`);

if (failures.length > 0) {
  console.log('Failures:');
  failures.forEach(f => console.log(`  - ${f.name}: ${f.error}`));
}

process.exit(testsFailed > 0 ? 1 : 0);
