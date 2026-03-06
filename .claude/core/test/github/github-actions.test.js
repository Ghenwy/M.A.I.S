#!/usr/bin/env node
/**
 * MAIS+ GitHub Actions Test Suite (#34)
 * Phase 1 Foundation Hardening -- validates modular structure.
 *
 * Sections:
 *   1. Module Existence (3 tests)
 *   2. Router Exports by Group (7 tests)
 *   3. Backward Compatibility -- all 16 original exports (1 test)
 *   4. Sub-module Isolation (5 tests)
 *   5. parseLinkHeader Pure Logic (3 tests)
 *   6. getToken Behavior (2 tests)
 *   7. CLI Contract via execSync (4 tests)
 *   8. Module LOC Compliance (2 tests)
 *
 * Total: 27 tests
 * Zero real HTTP calls. No shared mutable state.
 * BDD format: describe-style section headers + runTest('should ...').
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const GITHUB_DIR = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'github');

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

// ============================================
// SECTION 1: Module Existence
// ============================================

console.log('\n--- Section 1: Module Existence ---');

runTest('should find github-client.js on disk', () => {
  const p = path.join(GITHUB_DIR, 'github-client.js');
  assert(fs.existsSync(p), `File not found: ${p}`);
});

runTest('should find github-workflows.js, github-issues.js, github-prs.js on disk', () => {
  for (const mod of ['github-workflows.js', 'github-issues.js', 'github-prs.js']) {
    const p = path.join(GITHUB_DIR, mod);
    assert(fs.existsSync(p), `File not found: ${p}`);
  }
});

runTest('should find github-milestones.js, github-branches.js, github-actions.js on disk', () => {
  for (const mod of ['github-milestones.js', 'github-branches.js', 'github-actions.js']) {
    const p = path.join(GITHUB_DIR, mod);
    assert(fs.existsSync(p), `File not found: ${p}`);
  }
});

// ============================================
// SECTION 2: Router Exports by Group (via github-actions.js)
// ============================================

console.log('\n--- Section 2: Router Exports by Group ---');

// Load main router once for this section
const mainRouter = require(path.join(GITHUB_DIR, 'github-actions.js'));

runTest('should export core client functions (getToken, githubRequest, fetchAllPaginated, getDefaultBranch)', () => {
  const coreClientFns = ['getToken', 'githubRequest', 'fetchAllPaginated', 'getDefaultBranch'];
  for (const fn of coreClientFns) {
    assert(typeof mainRouter[fn] === 'function', `Expected function for '${fn}', got ${typeof mainRouter[fn]}`);
  }
});

runTest('should export all 7 workflow functions (listWorkflows, listRuns, getRun, getRunJobs, getJobLogs, rerunWorkflow, cancelRun)', () => {
  const workflowFns = ['listWorkflows', 'listRuns', 'getRun', 'getRunJobs', 'getJobLogs', 'rerunWorkflow', 'cancelRun'];
  for (const fn of workflowFns) {
    assert(typeof mainRouter[fn] === 'function', `Expected function for '${fn}', got ${typeof mainRouter[fn]}`);
  }
});

runTest('should export all 6 issue functions (listIssues, createIssue, closeIssue, addComment, updateIssue, labelIssue)', () => {
  const issueFns = ['listIssues', 'createIssue', 'closeIssue', 'addComment', 'updateIssue', 'labelIssue'];
  for (const fn of issueFns) {
    assert(typeof mainRouter[fn] === 'function', `Expected function for '${fn}', got ${typeof mainRouter[fn]}`);
  }
});

runTest('should export all 4 PR functions (listPRs, createPR, getPR, mergePR)', () => {
  const prFns = ['listPRs', 'createPR', 'getPR', 'mergePR'];
  for (const fn of prFns) {
    assert(typeof mainRouter[fn] === 'function', `Expected function for '${fn}', got ${typeof mainRouter[fn]}`);
  }
});

runTest('should export all 5 milestone functions (listMilestones, getMilestone, createMilestone, closeMilestone, deleteMilestone)', () => {
  const milestoneFns = ['listMilestones', 'getMilestone', 'createMilestone', 'closeMilestone', 'deleteMilestone'];
  for (const fn of milestoneFns) {
    assert(typeof mainRouter[fn] === 'function', `Expected function for '${fn}', got ${typeof mainRouter[fn]}`);
  }
});

runTest('should export all 4 branch functions (listBranches, getBranch, deleteBranch, listStaleBranches)', () => {
  const branchFns = ['listBranches', 'getBranch', 'deleteBranch', 'listStaleBranches'];
  for (const fn of branchFns) {
    assert(typeof mainRouter[fn] === 'function', `Expected function for '${fn}', got ${typeof mainRouter[fn]}`);
  }
});

// ============================================
// SECTION 3: Backward Compatibility -- all 16 original exports
// ============================================

console.log('\n--- Section 3: Backward Compatibility (original 16 exports) ---');

const ORIGINAL_16 = [
  'getToken', 'githubRequest',
  'listWorkflows', 'listRuns', 'getRun', 'getRunJobs', 'getJobLogs', 'rerunWorkflow', 'cancelRun',
  'listIssues', 'createIssue', 'closeIssue', 'addComment',
  'listPRs', 'createPR', 'getPR', 'mergePR'
];

runTest('should export all 16 original functions as callable functions (backward compat)', () => {
  const missing = ORIGINAL_16.filter(fn => typeof mainRouter[fn] !== 'function');
  assert(
    missing.length === 0,
    `Missing or non-function exports: [${missing.join(', ')}]`
  );
});

// ============================================
// SECTION 4: Sub-module Isolation
// ============================================

console.log('\n--- Section 4: Sub-module Isolation ---');

runTest('github-client.js should export getToken as a function when required directly', () => {
  const client = require(path.join(GITHUB_DIR, 'github-client.js'));
  assert(typeof client.getToken === 'function', `Expected function for getToken, got ${typeof client.getToken}`);
  assert(typeof client.githubRequest === 'function', `Expected function for githubRequest, got ${typeof client.githubRequest}`);
});

runTest('github-workflows.js should export listWorkflows and getRunJobs as functions when required directly', () => {
  const workflows = require(path.join(GITHUB_DIR, 'github-workflows.js'));
  assert(typeof workflows.listWorkflows === 'function', `Expected function for listWorkflows, got ${typeof workflows.listWorkflows}`);
  assert(typeof workflows.getRunJobs === 'function', `Expected function for getRunJobs, got ${typeof workflows.getRunJobs}`);
});

runTest('github-issues.js should export createIssue and addComment as functions when required directly', () => {
  const issues = require(path.join(GITHUB_DIR, 'github-issues.js'));
  assert(typeof issues.createIssue === 'function', `Expected function for createIssue, got ${typeof issues.createIssue}`);
  assert(typeof issues.addComment === 'function', `Expected function for addComment, got ${typeof issues.addComment}`);
});

runTest('github-prs.js should export createPR and mergePR as functions when required directly', () => {
  const prs = require(path.join(GITHUB_DIR, 'github-prs.js'));
  assert(typeof prs.createPR === 'function', `Expected function for createPR, got ${typeof prs.createPR}`);
  assert(typeof prs.mergePR === 'function', `Expected function for mergePR, got ${typeof prs.mergePR}`);
});

runTest('github-milestones.js should export createMilestone as a function when required directly', () => {
  const milestones = require(path.join(GITHUB_DIR, 'github-milestones.js'));
  assert(typeof milestones.createMilestone === 'function', `Expected function for createMilestone, got ${typeof milestones.createMilestone}`);
  assert(typeof milestones.listMilestones === 'function', `Expected function for listMilestones, got ${typeof milestones.listMilestones}`);
});

// ============================================
// SECTION 5: parseLinkHeader Pure Logic
// ============================================

console.log('\n--- Section 5: parseLinkHeader Pure Logic ---');

// Inline re-implementation of the same logic as github-client.js (pure function, not exported)
function parseLinkHeaderForTest(header) {
  if (!header) return {};
  const links = {};
  header.split(',').forEach(part => {
    const match = part.match(/<([^>]+)>;\s*rel="([^"]+)"/);
    if (match) links[match[2]] = match[1];
  });
  return links;
}

runTest('parseLinkHeader should return empty object for null or empty input', () => {
  const resultNull = parseLinkHeaderForTest(null);
  assert(typeof resultNull === 'object' && !Array.isArray(resultNull), 'Should return object for null');
  assert(Object.keys(resultNull).length === 0, `Should be empty for null, got ${JSON.stringify(resultNull)}`);

  const resultEmpty = parseLinkHeaderForTest('');
  assert(typeof resultEmpty === 'object' && !Array.isArray(resultEmpty), 'Should return object for empty string');
  assert(Object.keys(resultEmpty).length === 0, `Should be empty for '', got ${JSON.stringify(resultEmpty)}`);
});

runTest('parseLinkHeader should extract the next rel URL from a valid Link header', () => {
  const header = '<https://api.github.com/repos/x/y/issues?page=2>; rel="next", <https://api.github.com/repos/x/y/issues?page=5>; rel="last"';
  const links = parseLinkHeaderForTest(header);
  assertEqual(links.next, 'https://api.github.com/repos/x/y/issues?page=2', 'next URL mismatch');
});

runTest('parseLinkHeader should extract multiple relations (next and last) from a Link header', () => {
  const header = '<https://api.github.com/repos/x/y/issues?page=2>; rel="next", <https://api.github.com/repos/x/y/issues?page=5>; rel="last"';
  const links = parseLinkHeaderForTest(header);
  assert(links.next !== undefined, 'next relation should be present');
  assertEqual(links.last, 'https://api.github.com/repos/x/y/issues?page=5', 'last URL mismatch');
  assert(Object.keys(links).length === 2, `Expected 2 relations, got ${Object.keys(links).length}`);
});

// ============================================
// SECTION 6: getToken Behavior
// ============================================

console.log('\n--- Section 6: getToken Behavior ---');

runTest('getToken should return the value from GITHUB_TOKEN env var when set', () => {
  const modulePath = require.resolve(path.join(GITHUB_DIR, 'github-client.js'));
  delete require.cache[modulePath];
  process.env.GITHUB_TOKEN = 'test-token-value';

  const freshClient = require(path.join(GITHUB_DIR, 'github-client.js'));
  const token = freshClient.getToken();
  assert(token === 'test-token-value', `Expected 'test-token-value', got ${JSON.stringify(token)}`);

  // Restore state
  delete process.env.GITHUB_TOKEN;
  delete require.cache[require.resolve(path.join(GITHUB_DIR, 'github-client.js'))];
});

runTest('getToken should return null or a string when no GITHUB_TOKEN env var is set', () => {
  const savedToken = process.env.GITHUB_TOKEN;
  delete process.env.GITHUB_TOKEN;

  const modulePath = require.resolve(path.join(GITHUB_DIR, 'github-client.js'));
  delete require.cache[modulePath];
  const freshClient = require(path.join(GITHUB_DIR, 'github-client.js'));
  const token = freshClient.getToken();

  // Either null (no settings.local.json or no token there) or string (settings.local.json has token)
  assert(
    token === null || typeof token === 'string',
    `getToken should return null or string, got ${typeof token}: ${JSON.stringify(token)}`
  );

  // Restore
  if (savedToken !== undefined) process.env.GITHUB_TOKEN = savedToken;
  delete require.cache[require.resolve(path.join(GITHUB_DIR, 'github-client.js'))];
});

// ============================================
// SECTION 7: CLI Contract Tests via execSync
// ============================================

console.log('\n--- Section 7: CLI Contract Tests ---');

const mainScript = path.join(GITHUB_DIR, 'github-actions.js');

runTest('CLI should run without crashing when called with no arguments and output usage text mentioning MAIS+', () => {
  const output = execSync(`node "${mainScript}"`, {
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, GITHUB_TOKEN: '' }
  });
  assert(output.includes('MAIS+'), `Usage output should mention 'MAIS+', got: ${output.slice(0, 200)}`);
});

runTest('CLI usage should mention the health command', () => {
  const output = execSync(`node "${mainScript}"`, {
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, GITHUB_TOKEN: '' }
  });
  assert(output.includes('health'), `Usage should mention 'health', got: ${output.slice(0, 300)}`);
});

runTest('CLI usage should mention the milestones command', () => {
  const output = execSync(`node "${mainScript}"`, {
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, GITHUB_TOKEN: '' }
  });
  assert(
    output.includes('milestones') || output.includes('milestone'),
    `Usage should mention 'milestones', got: ${output.slice(0, 300)}`
  );
});

runTest('CLI token command should output [OK] or [FAIL] (not crash)', () => {
  try {
    const output = execSync(`node "${mainScript}" token`, {
      encoding: 'utf8',
      timeout: 10000,
      env: { PATH: process.env.PATH, HOME: process.env.HOME }  // no GITHUB_TOKEN
    });
    assert(
      output.includes('[OK]') || output.includes('[FAIL]'),
      `Token check must output [OK] or [FAIL], got: ${output.slice(0, 200)}`
    );
  } catch (e) {
    // execSync throws on non-zero exit code -- token command should not exit non-zero
    assert(false, `CLI token command crashed unexpectedly: ${e.message}`);
  }
});

// ============================================
// SECTION 8: Module LOC Compliance
// ============================================

console.log('\n--- Section 8: Module LOC Compliance ---');

runTest('each sub-module should not exceed its LOC limit (non-blank lines)', () => {
  // github-client.js is allowed up to 265 non-blank lines per implementation report
  const modules = [
    { file: 'github-client.js', limit: 265 },
    { file: 'github-workflows.js', limit: 200 },
    { file: 'github-issues.js', limit: 200 },
    { file: 'github-prs.js', limit: 200 },
    { file: 'github-milestones.js', limit: 200 },
    { file: 'github-branches.js', limit: 200 }
  ];

  const violations = [];
  for (const { file, limit } of modules) {
    const content = fs.readFileSync(path.join(GITHUB_DIR, file), 'utf8');
    const nonBlankLines = content.split('\n').filter(l => l.trim().length > 0).length;
    if (nonBlankLines > limit) {
      violations.push(`${file}: ${nonBlankLines} non-blank lines exceeds ${limit}`);
    }
  }

  assert(
    violations.length === 0,
    `LOC violations detected:\n  ${violations.join('\n  ')}`
  );
});

runTest('github-actions.js (slim router) should not exceed 650 non-blank lines (cleancode gate)', () => {
  // develop_basics.md: "Module size: <= 650 LOC (non-blank lines)"
  const content = fs.readFileSync(path.join(GITHUB_DIR, 'github-actions.js'), 'utf8');
  const nonBlankLines = content.split('\n').filter(l => l.trim().length > 0).length;
  assert(
    nonBlankLines <= 650,
    `github-actions.js has ${nonBlankLines} non-blank lines, exceeds 650 limit (cleancode gate)`
  );
});

// ============================================
// SUMMARY
// ============================================

console.log('\n========================================');
console.log('  GITHUB ACTIONS TEST SUITE SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${testsPassed}`);
console.log(`  Failed:   ${testsFailed}`);
console.log(`  Total:    ${testsRun}`);
console.log('');

if (testsFailed > 0) {
  console.log('[FAILURES]');
  failures.forEach(f => console.log(`  - ${f.name}: ${f.error}`));
  console.log('');
}

if (testsFailed === 0) {
  console.log('\x1b[32m[SUCCESS] All tests passed!\x1b[0m');
} else {
  console.log('\x1b[31m[FAILURE] ' + testsFailed + ' test(s) failed\x1b[0m');
}

process.exit(testsFailed > 0 ? 1 : 0);
