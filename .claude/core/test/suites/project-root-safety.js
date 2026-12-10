/**
 * Project Root Safety Tests
 *
 * Verifies that project-root.js correctly resolves paths
 * and prevents writes outside repository boundaries.
 *
 * @created 2026-02-24
 * @fixes S-001 - Project Root Resolution Drift
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { getProjectRoot, getFrameworkRoot, isInsideRepo, safeJoin, findRoot, clearCache } = require('../../scripts/shared/project-root');

// Test suite
const tests = [];

function test(name, fn) {
  tests.push({ name, fn });
}

// ========== Tests ==========

test('getProjectRoot returns valid path', () => {
  const root = getProjectRoot();
  assert.ok(root, 'Project root should not be empty');
  assert.ok(typeof root === 'string', 'Project root should be a string');
});

// The root is identified by what it contains, not by the name of the clone
// directory: a checkout named anything else is still a valid repository.
test('getProjectRoot points at the directory holding the framework SOT', () => {
  const root = getProjectRoot();
  const sourceOfTruthPath = path.join(root, '.claude', 'CLAUDE.md');
  assert.ok(
    fs.existsSync(sourceOfTruthPath),
    `Project root should contain .claude/CLAUDE.md, got: ${root}`
  );
});

test('getProjectRoot returns same value on multiple calls', () => {
  const root1 = getProjectRoot();
  const root2 = getProjectRoot();
  assert.strictEqual(root1, root2, 'Project root should be consistent');
});

test('getFrameworkRoot is under project root', () => {
  const root = getProjectRoot();
  const framework = getFrameworkRoot();
  assert.ok(
    framework.startsWith(root),
    `Framework root should be under project root. Framework: ${framework}, Root: ${root}`
  );
  assert.ok(
    framework.includes('.claude') && framework.includes('Framework'),
    'Framework root should contain .claude/Framework'
  );
});

test('isInsideRepo returns true for valid paths', () => {
  const root = getProjectRoot();
  const testPath = path.join(root, '.claude', 'test.json');
  assert.ok(
    isInsideRepo(testPath),
    `Path inside repo should return true: ${testPath}`
  );
});

test('isInsideRepo returns false for paths outside repo', () => {
  clearCache();
  const outsidePath = process.platform === 'win32'
    ? 'C:\\Proyectos\\other-project\\file.json'
    : '/tmp/outside-repo/file.json';
  assert.ok(
    !isInsideRepo(outsidePath),
    `Path outside repo should return false: ${outsidePath}`
  );
});

test('safeJoin allows valid relative paths', () => {
  clearCache();
  const result = safeJoin('.claude/Framework/test.json');
  assert.ok(
    result.includes('.claude') && result.includes('Framework'),
    `safeJoin should allow valid paths: ${result}`
  );
});

test('safeJoin blocks path traversal attempts', () => {
  clearCache();
  assert.throws(
    () => safeJoin('../../../outside-repo/file.json'),
    /PATH_ESCAPE_ATTEMPT/,
    'safeJoin should block path traversal'
  );
});

test('safeJoin blocks absolute paths outside repo', () => {
  clearCache();
  const outsidePath = process.platform === 'win32'
    ? 'C:\\Windows\\System32'
    : '/etc/passwd';
  assert.throws(
    () => safeJoin(outsidePath),
    /PATH_ESCAPE_ATTEMPT/,
    'safeJoin should block absolute paths outside repo'
  );
});

test('findRoot finds repo from any subdirectory', () => {
  const root = getProjectRoot();
  const subDir = path.join(root, '.claude', 'core', 'scripts', 'shared');
  const found = findRoot(subDir);
  assert.strictEqual(found, root, 'findRoot should find repo from subdirectory');
});

test('CLAUDE.md marker exists in project root', () => {
  const fs = require('fs');
  const root = getProjectRoot();
  const claudeMd = path.join(root, '.claude', 'CLAUDE.md');
  assert.ok(fs.existsSync(claudeMd), '.claude/CLAUDE.md should exist in project root');
});

// ========== Runner ==========

function run() {


  let passed = 0;
  let failed = 0;

  for (const t of tests) {
    try {
      t.fn();

      passed++;
    } catch (e) {


      failed++;
    }
  }





  if (failed > 0) {
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  run();
}

module.exports = { tests, run };
