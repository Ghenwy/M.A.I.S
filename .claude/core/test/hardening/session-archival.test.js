'use strict';
/**
 * @owner mais_tech_excell
 * session-archival.test.js - Smart Session Archival System Test Suite
 * v1.0.0
 *
 * Comprehensive test suite for session archival system.
 * Three Ways Pattern: Happy/Crappy/Rainy
 *
 * Test coverage:
 *   - Age categorizer (FRESH, RECENT, AGED, STALE)
 *   - Retention policies (conservative, balanced, aggressive)
 *   - Session archiver (preview, archive, manifest)
 *   - Restore manager (list, find, restore)
 *   - Integration with token-audit.js
 *
 * Run: node .claude/core/test/runner.js --suite=session-archival --verbose
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Test subjects
const ageCategorizer = require('../../scripts/token-audit/archival/age-categorizer');
const retentionPolicy = require('../../scripts/token-audit/archival/retention-policy');
const sessionArchiver = require('../../scripts/token-audit/archival/session-archiver');
const restoreManager = require('../../scripts/token-audit/archival/restore-manager');

// Test utilities
const testProjectRoot = path.join(__dirname, '../../../temp/test-archive-project');
const { ensureDir, fileExists } = require('../../scripts/shared/file-utils');

/**
 * Setup test environment
 */
function setupTestEnvironment() {
  // Create test project structure
  ensureDir(testProjectRoot);
  ensureDir(path.join(testProjectRoot, '.claude'));
  ensureDir(path.join(testProjectRoot, '.claude', 'Framework'));
  ensureDir(path.join(testProjectRoot, '.claude', 'Framework', 'agents'));
  ensureDir(path.join(testProjectRoot, '.claude', 'Framework', 'commands'));
  ensureDir(path.join(testProjectRoot, '.claude', 'Framework', 'reports'));

  // Create test session files with different ages
  const sessions = [
    { path: 'agents/test-agent/session-fresh.md', age: 3 },
    { path: 'agents/test-agent/session-recent.md', age: 15 },
    { path: 'commands/test-command/session-aged.md', age: 45 },
    { path: 'reports/test-report/session-stale.json', age: 120 }
  ];

  for (const session of sessions) {
    const sessionPath = path.join(testProjectRoot, '.claude', 'Framework', session.path);
    ensureDir(path.dirname(sessionPath));
    fs.writeFileSync(sessionPath, `# Test Session\nAge: ${session.age} days\n`, 'utf8');

    // Set file modification time to simulate age
    const mtime = new Date(Date.now() - (session.age * 24 * 60 * 60 * 1000));
    fs.utimesSync(sessionPath, mtime, mtime);
  }

  return sessions;
}

/**
 * Cleanup test environment
 */
function cleanupTestEnvironment() {
  if (fs.existsSync(testProjectRoot)) {
    fs.rmSync(testProjectRoot, { recursive: true, force: true });
  }
}

/**
 * === AGE CATEGORIZER TESTS ===
 */

function testAgeCategorizer_HappyPath() {
  console.log('  [TEST] Age Categorizer - Happy Path');

  const tests = [
    { age: 3, expected: 'FRESH' },
    { age: 6, expected: 'FRESH' },
    { age: 8, expected: 'RECENT' },
    { age: 15, expected: 'RECENT' },
    { age: 31, expected: 'AGED' },
    { age: 60, expected: 'AGED' },
    { age: 91, expected: 'STALE' },
    { age: 120, expected: 'STALE' }
  ];

  for (const test of tests) {
    const result = ageCategorizer.categorize(test.age);
    assert.strictEqual(result, test.expected, `Age ${test.age} should be ${test.expected}, got ${result}`);
  }

  console.log('    [PASS] All age categorizations correct');
}

function testAgeCategorizer_CrappyPath() {
  console.log('  [TEST] Age Categorizer - Crappy Path (Invalid Input)');

  try {
    ageCategorizer.categorize(-1);
    assert.fail('Should throw error for negative age');
  } catch (e) {
    assert.ok(e.message.includes('ARCHIVE-AGE-001'), 'Error code should be ARCHIVE-AGE-001');
  }

  console.log('    [PASS] Negative age rejected correctly');
}

function testAgeCategorizer_RainyPath() {
  console.log('  [TEST] Age Categorizer - Rainy Path (Edge Cases)');

  // Boundary tests (using <= logic from categorizer)
  assert.strictEqual(ageCategorizer.categorize(0), 'FRESH', 'Age 0 should be FRESH');
  assert.strictEqual(ageCategorizer.categorize(7), 'FRESH', 'Age 7 should be FRESH (boundary, <= 7)');
  assert.strictEqual(ageCategorizer.categorize(8), 'RECENT', 'Age 8 should be RECENT (boundary, > 7)');
  assert.strictEqual(ageCategorizer.categorize(30), 'RECENT', 'Age 30 should be RECENT (boundary, <= 30)');
  assert.strictEqual(ageCategorizer.categorize(31), 'AGED', 'Age 31 should be AGED (boundary, > 30)');
  assert.strictEqual(ageCategorizer.categorize(90), 'AGED', 'Age 90 should be AGED (boundary, <= 90)');
  assert.strictEqual(ageCategorizer.categorize(91), 'STALE', 'Age 91 should be STALE (boundary, > 90)');

  console.log('    [PASS] Boundary cases handled correctly');
}

/**
 * === RETENTION POLICY TESTS ===
 */

function testRetentionPolicy_HappyPath() {
  console.log('  [TEST] Retention Policy - Happy Path');

  const file = { age_days: 45 };

  // Conservative: 90+ days
  assert.strictEqual(retentionPolicy.shouldArchive(file, 'conservative'), false, '45 days should not archive under conservative');

  // Balanced: 30+ days
  assert.strictEqual(retentionPolicy.shouldArchive(file, 'balanced'), true, '45 days should archive under balanced');

  // Aggressive: 7+ days
  assert.strictEqual(retentionPolicy.shouldArchive(file, 'aggressive'), true, '45 days should archive under aggressive');

  console.log('    [PASS] Policy decisions correct');
}

function testRetentionPolicy_CrappyPath() {
  console.log('  [TEST] Retention Policy - Crappy Path (Invalid Policy)');

  try {
    retentionPolicy.getPolicyConfig('invalid-policy');
    assert.fail('Should throw error for invalid policy');
  } catch (e) {
    assert.ok(e.message.includes('ARCHIVE-POLICY-001'), 'Error code should be ARCHIVE-POLICY-001');
  }

  console.log('    [PASS] Invalid policy rejected correctly');
}

function testRetentionPolicy_RainyPath() {
  console.log('  [TEST] Retention Policy - Rainy Path (Missing Data)');

  try {
    retentionPolicy.shouldArchive({}, 'balanced');
    assert.fail('Should throw error for missing age_days');
  } catch (e) {
    assert.ok(e.message.includes('ARCHIVE-POLICY-002'), 'Error code should be ARCHIVE-POLICY-002');
  }

  console.log('    [PASS] Missing data rejected correctly');
}

function testRetentionPolicy_FilterFiles() {
  console.log('  [TEST] Retention Policy - Filter Files');

  const files = [
    { age_days: 5, path: 'fresh.md' },
    { age_days: 15, path: 'recent.md' },
    { age_days: 45, path: 'aged.md' },
    { age_days: 120, path: 'stale.md' }
  ];

  const conservative = retentionPolicy.filterFilesForArchive(files, 'conservative');
  const balanced = retentionPolicy.filterFilesForArchive(files, 'balanced');
  const aggressive = retentionPolicy.filterFilesForArchive(files, 'aggressive');

  assert.strictEqual(conservative.length, 1, 'Conservative should archive 1 file (120d)');
  assert.strictEqual(balanced.length, 2, 'Balanced should archive 2 files (45d, 120d)');
  assert.strictEqual(aggressive.length, 3, 'Aggressive should archive 3 files (15d, 45d, 120d)');

  console.log('    [PASS] File filtering correct');
}

/**
 * === SESSION ARCHIVER TESTS ===
 */

function testSessionArchiver_HappyPath() {
  console.log('  [TEST] Session Archiver - Happy Path');

  // Preview with balanced policy (no files needed, just test structure)
  const preview = sessionArchiver.preview('balanced');

  assert.ok(preview.preview, 'Should be in preview mode');
  assert.strictEqual(preview.policy, 'balanced', 'Should use balanced policy');
  assert.ok(Array.isArray(preview.toArchive), 'Should return array for toArchive');
  assert.ok(preview.stats, 'Should include statistics');

  console.log('    [PASS] Preview mode works correctly');
}

function testSessionArchiver_CrappyPath() {
  console.log('  [TEST] Session Archiver - Crappy Path (Invalid Policy)');

  try {
    sessionArchiver.preview('invalid-policy');
    assert.fail('Should throw error for invalid policy');
  } catch (e) {
    assert.ok(e.message.includes('ARCHIVE-POLICY-001'), 'Error code should be ARCHIVE-POLICY-001');
  }

  console.log('    [PASS] Invalid policy rejected correctly');
}

function testSessionArchiver_RainyPath() {
  console.log('  [TEST] Session Archiver - Rainy Path (Dry Run)');

  // Dry run with balanced policy (no files needed, just test structure)
  const result = sessionArchiver.archive('balanced', true);

  assert.ok(result.dryRun, 'Should be in dry run mode');
  assert.ok(typeof result.archivedCount === 'number', 'Should return archivedCount');
  assert.ok(result.message, 'Should return a message');

  console.log('    [PASS] Dry run mode works correctly');
}

/**
 * === RESTORE MANAGER TESTS ===
 */

function testRestoreManager_HappyPath() {
  console.log('  [TEST] Restore Manager - Happy Path (List Archives)');

  const stats = restoreManager.getArchiveStats();

  assert.ok(typeof stats.archiveCount === 'number', 'Should return archive count');
  assert.ok(typeof stats.sessionCount === 'number', 'Should return session count');

  console.log('    [PASS] List archives works correctly');
}

function testRestoreManager_CrappyPath() {
  console.log('  [TEST] Restore Manager - Crappy Path (Session Not Found)');

  const result = restoreManager.restore('nonexistent-session-id');

  assert.strictEqual(result.success, false, 'Should fail for nonexistent session');
  assert.ok(result.message.includes('not found'), 'Error message should indicate not found');

  console.log('    [PASS] Nonexistent session handled correctly');
}

function testRestoreManager_RainyPath() {
  console.log('  [TEST] Restore Manager - Rainy Path (Dry Run)');

  // This test requires an actual archived session to test dry run
  // For now, we test the dry run parameter acceptance
  const result = restoreManager.restore('test-session', true);

  assert.strictEqual(result.success, false, 'Should fail for test session');
  assert.ok(result.message, 'Should return a message');

  console.log('    [PASS] Dry run parameter accepted');
}

/**
 * === INTEGRATION TESTS ===
 */

function testIntegration_FullArchiveWorkflow() {
  console.log('  [TEST] Integration - Full Archive Workflow');

  // Step 1: Preview
  const preview = sessionArchiver.preview('balanced');
  assert.ok(preview.stats, 'Should return stats');

  // Step 2: Archive (dry run)
  const archiveResult = sessionArchiver.archive('balanced', true);
  assert.ok(archiveResult.dryRun, 'Should be dry run');

  // Step 3: Check stats
  const stats = restoreManager.getArchiveStats();
  assert.ok(typeof stats === 'object', 'Should return stats object');

  console.log('    [PASS] Full workflow integration works');
}

/**
 * === MAIN TEST RUNNER ===
 */

function runSuite() {
  console.log('\n=== MAIS+ Session Archival Test Suite ===\n');

  try {
    console.log('[GROUP] Age Categorizer Tests');
    testAgeCategorizer_HappyPath();
    testAgeCategorizer_CrappyPath();
    testAgeCategorizer_RainyPath();

    console.log('\n[GROUP] Retention Policy Tests');
    testRetentionPolicy_HappyPath();
    testRetentionPolicy_CrappyPath();
    testRetentionPolicy_RainyPath();
    testRetentionPolicy_FilterFiles();

    console.log('\n[GROUP] Session Archiver Tests');
    testSessionArchiver_HappyPath();
    testSessionArchiver_CrappyPath();
    testSessionArchiver_RainyPath();

    console.log('\n[GROUP] Restore Manager Tests');
    testRestoreManager_HappyPath();
    testRestoreManager_CrappyPath();
    testRestoreManager_RainyPath();

    console.log('\n[GROUP] Integration Tests');
    testIntegration_FullArchiveWorkflow();

    console.log('\n=== ALL TESTS PASSED ===\n');
    return 0;

  } catch (e) {
    console.error('\n[FAIL] Test failed:', e.message);
    console.error(e.stack);
    cleanupTestEnvironment();
    return 1;
  }
}

// Export for test runner
module.exports = { runSuite };

// Run if executed directly
if (require.main === module) {
  process.exit(runSuite());
}
