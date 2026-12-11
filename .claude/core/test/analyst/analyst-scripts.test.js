/**
 * MAIS+ Framework - Analyst Scripts Test Suite
 *
 * Tests for script_analyst scripts: target-resolver, analysis-id-generator,
 * findings-aggregator, health-scorer.
 *
 * @created 2026-02-20
 * @version 1.0.0
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/script_analyst');
const ANALYST_TEST_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-analyst-suite-'));
const ANALYST_SEQUENCE_FILE = path.join(ANALYST_TEST_ROOT, 'analyst.sequence.json');

// Test runner state
let passed = 0;
let failed = 0;
const results = [];

/**
 * Run a single test
 */
function test(name, fn) {
  try {
    fn();
    passed++;
    results.push({ name, status: 'PASS' });

  } catch (error) {
    failed++;
    results.push({ name, status: 'FAIL', error: error.message });


  }
}

/**
 * Execute script and return output (handles non-zero exit codes)
 */
function runScript(scriptName, args) {
  const scriptPath = path.join(SCRIPTS_DIR, scriptName);
  const command = `node "${scriptPath}" ${args} 2>&1`;
  try {
    return execSync(command, {
      encoding: 'utf8',
      cwd: PROJECT_ROOT,
      env: {
        ...process.env,
        MAIS_ANALYST_SEQUENCE_FILE: ANALYST_SEQUENCE_FILE
      }
    });
  } catch (error) {
    // Return stdout/stderr even on non-zero exit code
    return error.stdout || error.stderr || error.message;
  }
}

/**
 * Execute script and parse JSON output
 */
function runScriptJSON(scriptName, args) {
  const output = runScript(scriptName, args);
  try {
    return JSON.parse(output);
  } catch (e) {
    throw new Error(`Failed to parse JSON output: ${output.substring(0, 200)}`);
  }
}

/**
 * Assert condition
 */
function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message}: expected '${expected}', got '${actual}'`);
  }
}

/**
 * Assert condition is true
 */
function assertTrue(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

// ========================================
// TARGET-RESOLVER TESTS
// ========================================





test('--detect returns project root', () => {
  const result = runScriptJSON('target-resolver.js', '--detect --output json');
  assertTrue(result.success, 'Expected success=true');
  assertTrue(result.target_path, 'Expected target_path to exist');
  assertEqual(result.target_type, 'project_root', 'Expected target_type=project_root');
});

test('--resolve with relative path', () => {
  const result = runScriptJSON('target-resolver.js', '--resolve --path .claude --output json');
  assertTrue(result.success, 'Expected success=true');
  assertTrue(result.target_path.includes('.claude'), 'Expected target_path to contain .claude');
});

test('--validate existing file', () => {
  const result = runScriptJSON('target-resolver.js', '--validate --path CLAUDE.md --output json');
  assertTrue(result.success, 'Expected success=true for existing file');
  assertTrue(result.validation.exists, 'Expected validation.exists=true');
});

test('--validate nonexistent path returns failure', () => {
  const result = runScriptJSON('target-resolver.js', '--validate --path /nonexistent/path/file.js --output json');
  assertTrue(result.success === false, 'Expected success=false for nonexistent path');
  assertTrue(result.validation.exists === false, 'Expected validation.exists=false');
});

// ========================================
// ANALYSIS-ID-GENERATOR TESTS
// ========================================





test('--generate returns valid ANALYST ID', () => {
  const result = runScriptJSON('analysis-id-generator.js', '--generate --project-path . --output json');
  assertTrue(result.success, 'Expected success=true');
  assertTrue(result.analysis_id.startsWith('ANALYST-'), 'Expected analysis_id to start with ANALYST-');
  assertTrue(result.project_hash, 'Expected project_hash to exist');
  assertTrue(result.project_slug, 'Expected project_slug to exist');
  assertTrue(typeof result.sequence === 'number', 'Expected sequence to be a number');
});

test('--status returns sequence info', () => {
  const result = runScriptJSON('analysis-id-generator.js', '--status --output json');
  assertTrue(result.success, 'Expected success=true');
  assertTrue(typeof result.last_sequence === 'number', 'Expected last_sequence to be a number');
  assertTrue(typeof result.projects_count === 'number', 'Expected projects_count to be a number');
});

test('project_slug is lowercase alphanumeric', () => {
  const result = runScriptJSON('analysis-id-generator.js', '--generate --project-path . --output json');
  assertTrue(/^[a-z0-9-]+$/.test(result.project_slug), 'Expected project_slug to be lowercase alphanumeric');
});

test('sequence increments on each call', () => {
  const result1 = runScriptJSON('analysis-id-generator.js', '--generate --project-path . --output json');
  const result2 = runScriptJSON('analysis-id-generator.js', '--generate --project-path . --output json');
  assertEqual(result2.sequence, result1.sequence + 1, 'Expected sequence to increment by 1');
});

// ========================================
// FINDINGS-AGGREGATOR TESTS
// ========================================





const sampleFindings = JSON.stringify([
  { severity: 'critical', category: 'security', phase: 'P4', message: 'SQL injection' },
  { severity: 'high', category: 'bugs', phase: 'P2', message: 'Null pointer' },
  { severity: 'medium', category: 'smells', phase: 'P3', message: 'Long method' },
  { severity: 'low', category: 'config', phase: 'P8', message: 'Missing env' },
  { severity: 'critical', category: 'security', phase: 'P4', message: 'XSS vulnerability' }
]);

test('--aggregate counts findings correctly', () => {
  const args = `--aggregate --findings "${sampleFindings.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('findings-aggregator.js', args);
  assertTrue(result.success, 'Expected success=true');
  assertEqual(result.total, 5, 'Expected total=5');
  assertEqual(result.severity_counts.critical, 2, 'Expected 2 critical findings');
  assertEqual(result.severity_counts.high, 1, 'Expected 1 high finding');
  assertEqual(result.severity_counts.medium, 1, 'Expected 1 medium finding');
  assertEqual(result.severity_counts.low, 1, 'Expected 1 low finding');
});

const duplicateFindings = JSON.stringify([
  { severity: 'high', category: 'bugs', type: 'null-check', file: 'test.js', line: 10, message: 'Null pointer', confidence: 0.9 },
  { severity: 'high', category: 'bugs', type: 'null-check', file: 'test.js', line: 10, message: 'Null pointer', confidence: 0.7 },
  { severity: 'high', category: 'bugs', type: 'null-check', file: 'test.js', line: 10, message: 'Null pointer', confidence: 0.8 }
]);

test('--dedupe removes duplicate findings', () => {
  const args = `--dedupe --findings "${duplicateFindings.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('findings-aggregator.js', args);
  assertTrue(result.success, 'Expected success=true');
  assertEqual(result.original_count, 3, 'Expected original_count=3');
  assertEqual(result.deduped_count, 1, 'Expected deduped_count=1');
  assertEqual(result.duplicates_removed, 2, 'Expected duplicates_removed=2');
});

const categorizeFindings = JSON.stringify([
  { severity: 'critical', category: 'security', phase: 'P4' },
  { severity: 'high', category: 'bugs', phase: 'P2' },
  { severity: 'medium', category: 'smells', phase: 'P3' }
]);

test('--categorize groups findings correctly', () => {
  const args = `--categorize --findings "${categorizeFindings.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('findings-aggregator.js', args);
  assertTrue(result.success, 'Expected success=true');
  assertTrue(result.categories.security, 'Expected security category to exist');
  assertTrue(result.categories.bugs, 'Expected bugs category to exist');
  assertTrue(result.categories.smells, 'Expected smells category to exist');
  assertEqual(result.categories.security.length, 1, 'Expected 1 security finding');
  assertEqual(result.categories.bugs.length, 1, 'Expected 1 bugs finding');
});

// ========================================
// HEALTH-SCORER TESTS
// ========================================





const severityCounts = JSON.stringify({ critical: 2, high: 5, medium: 10, low: 8, info: 3 });

test('--calculate returns valid health score', () => {
  const args = `--calculate --severity-counts "${severityCounts.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('health-scorer.js', args);
  assertTrue(result.success, 'Expected success=true');
  assertTrue(typeof result.score === 'number', 'Expected score to be a number');
  assertTrue(result.score >= 0 && result.score <= 100, 'Expected score between 0-100');
  assertTrue(['excellent', 'good', 'fair', 'poor', 'critical'].includes(result.health), 'Expected valid health status');
  assertTrue(/^[A-F]$/.test(result.grade), 'Expected grade A-F');
  assertTrue(result.breakdown, 'Expected breakdown to exist');
});

test('--assess returns full assessment', () => {
  const catCounts = JSON.stringify({ security: 1, bugs: 3, smells: 5, performance: 2, config: 8 });
  const args = `--assess --severity-counts "${severityCounts.replace(/"/g, '\\"')}" --category-counts "${catCounts.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('health-scorer.js', args);
  assertTrue(result.success, 'Expected success=true');
  assertTrue(Array.isArray(result.strengths), 'Expected strengths to be an array');
  assertTrue(Array.isArray(result.weaknesses), 'Expected weaknesses to be an array');
  assertTrue(Array.isArray(result.recommendations), 'Expected recommendations to be an array');
  assertTrue(['low', 'medium', 'high', 'critical'].includes(result.risk_level), 'Expected valid risk_level');
});

const excellentCounts = JSON.stringify({ critical: 0, high: 0, medium: 0, low: 1, info: 5 });

test('minimal findings gives excellent or good health', () => {
  const args = `--calculate --severity-counts "${excellentCounts.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('health-scorer.js', args);
  assertTrue(result.health === 'excellent' || result.health === 'good', 'Expected excellent or good health for minimal issues');
  assertTrue(result.grade === 'A' || result.grade === 'B', 'Expected grade A or B for minimal issues');
});

const criticalCounts = JSON.stringify({ critical: 10, high: 15, medium: 20, low: 30, info: 25 });

test('many critical findings gives poor or critical health', () => {
  const args = `--calculate --severity-counts "${criticalCounts.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('health-scorer.js', args);
  assertTrue(result.health === 'poor' || result.health === 'critical', 'Expected poor or critical health for many issues');
});

// ========================================
// TARGET-RESOLVER — CRAPPY/RAINY PATHS
// ========================================





test('[crappy] --validate with empty path returns structured error', () => {
  const result = runScriptJSON('target-resolver.js', '--validate --path "" --output json');
  assertTrue(result.success === false || result.error !== undefined, 'Expected failure or error for empty path');
});

test('[crappy] --resolve with nonexistent directory returns not_found type', () => {
  const result = runScriptJSON('target-resolver.js', '--resolve --path /nonexistent/deeply/nested/dir --output json');
  // --resolve always returns success:true but target_type reflects existence
  assertTrue(result.target_type === 'not_found' || result.success === false,
    `Expected target_type=not_found or success=false, got target_type=${result.target_type}`);
});

test('[rainy] --validate on a directory (not a file) returns type info', () => {
  const result = runScriptJSON('target-resolver.js', '--validate --path .claude --output json');
  assertTrue(result.success !== undefined, 'Expected structured result for directory path');
  assertTrue(result.validation !== undefined || result.error !== undefined,
    'Expected validation or error field in result');
});

// ========================================
// ANALYSIS-ID-GENERATOR — CRAPPY/RAINY PATHS
// ========================================





test('[crappy] --generate produces unique IDs on consecutive calls', () => {
  const r1 = runScriptJSON('analysis-id-generator.js', '--generate --project-path . --output json');
  const r2 = runScriptJSON('analysis-id-generator.js', '--generate --project-path . --output json');
  assertTrue(r1.analysis_id !== r2.analysis_id, 'Consecutive IDs must be unique');
});

test('[crappy] --status returns valid structure (no project context needed)', () => {
  const result = runScriptJSON('analysis-id-generator.js', '--status --output json');
  assertTrue(result.success === true, 'Expected success=true for --status');
  assertTrue(typeof result.last_sequence === 'number', 'Expected numeric last_sequence');
  assertTrue(result.last_sequence >= 0, 'Expected last_sequence >= 0');
});

test('[rainy] --generate with nonexistent project path handles gracefully', () => {
  const result = runScriptJSON('analysis-id-generator.js', '--generate --project-path /nonexistent/path/xyz --output json');
  // Should either succeed (hashing the path) or fail with a structured error
  assertTrue(result.success !== undefined, 'Expected structured result, not crash');
});

// ========================================
// FINDINGS-AGGREGATOR — CRAPPY/RAINY PATHS
// ========================================





test('--aggregate --path reads the findings array of a report file', () => {
  const examplePath = path.join(PROJECT_ROOT, '.claude/skills/mais_analyst_debug/analysis_report.example.json');
  const result = runScriptJSON('findings-aggregator.js', `--aggregate --path "${examplePath}" --output json`);
  assertEqual(result.success, true, 'success');
  assertEqual(result.total, 2, 'total');
  assertEqual(result.severity_counts.critical, 1, 'critical count');
});

test('--dedupe treats nested location and title as the identity of a finding', () => {
  const duplicated = [
    { category: 'bug', type: 'bug', title: 'same', location: { file: 'a.js', line: 3 } },
    { category: 'bug', type: 'bug', title: 'same', location: { file: 'a.js', line: 3 } },
    { category: 'bug', type: 'bug', title: 'same', location: { file: 'a.js', line: 9 } }
  ];
  const findingsJson = JSON.stringify(duplicated);
  const args = `--dedupe --findings "${findingsJson.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('findings-aggregator.js', args);
  assertEqual(result.deduped_count, 2, 'deduped_count');
});

test('[rainy] --aggregate --path on a missing file fails with INVALID-INPUT', () => {
  const output = runScript('findings-aggregator.js', '--aggregate --path /nonexistent/report.json --output json');
  // runScript merges stderr into the output: the diagnostic line comes first, the JSON last.
  const outputLines = output.trim().split('\n');
  const lastLine = outputLines[outputLines.length - 1];
  const result = JSON.parse(lastLine);
  assertEqual(result.error, 'INVALID-INPUT', 'error');
});

test('[crappy] --aggregate with empty array returns total=0', () => {
  const emptyFindings = JSON.stringify([]);
  const args = `--aggregate --findings "${emptyFindings.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('findings-aggregator.js', args);
  assertTrue(result.success === true, 'Expected success=true for empty findings');
  assertEqual(result.total, 0, 'Expected total=0 for empty array');
});

test('[crappy] --dedupe with empty array returns deduped_count=0', () => {
  const emptyFindings = JSON.stringify([]);
  const args = `--dedupe --findings "${emptyFindings.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('findings-aggregator.js', args);
  assertTrue(result.success === true, 'Expected success for empty dedupe');
  assertTrue(result.deduped_count === 0 || result.total === 0, 'Expected zero deduped items');
});

test('[crappy] --categorize with single-category findings returns 1 category', () => {
  const singleCat = JSON.stringify([
    { severity: 'high', category: 'security', phase: 'P4' }
  ]);
  const args = `--categorize --findings "${singleCat.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('findings-aggregator.js', args);
  assertTrue(result.success === true, 'Expected success=true');
  assertTrue(result.categories.security !== undefined, 'Expected security category');
  assertEqual(result.categories.security.length, 1, 'Expected 1 finding in security');
});

test('[rainy] --aggregate handles findings with missing fields gracefully', () => {
  const malformedFindings = JSON.stringify([
    { message: 'missing severity and category' },
    { severity: 'high' }  // missing category
  ]);
  const args = `--aggregate --findings "${malformedFindings.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('findings-aggregator.js', args);
  // Should not crash — either succeeds with default handling or returns structured error
  assertTrue(result.success !== undefined, 'Expected structured result for malformed input');
});

// ========================================
// HEALTH-SCORER — CRAPPY/RAINY PATHS
// ========================================





test('[crappy] all-zero severity counts returns perfect score', () => {
  const zeroCounts = JSON.stringify({ critical: 0, high: 0, medium: 0, low: 0, info: 0 });
  const args = `--calculate --severity-counts "${zeroCounts.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('health-scorer.js', args);
  assertTrue(result.success === true, 'Expected success=true for zero counts');
  assertTrue(result.score === 100 || result.health === 'excellent',
    'Expected perfect score or excellent health for zero findings');
});

test('[crappy] single critical finding scores below excellent', () => {
  const oneCrit = JSON.stringify({ critical: 1, high: 0, medium: 0, low: 0, info: 0 });
  const args = `--calculate --severity-counts "${oneCrit.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('health-scorer.js', args);
  assertTrue(result.success === true, 'Expected success=true');
  assertTrue(result.score < 100, 'Expected score below 100 for 1 critical finding');
});

test('[rainy] --assess with empty category counts returns valid structure', () => {
  const sevCounts = JSON.stringify({ critical: 1, high: 0, medium: 0, low: 0 });
  const emptyCats = JSON.stringify({});
  const args = `--assess --severity-counts "${sevCounts.replace(/"/g, '\\"')}" --category-counts "${emptyCats.replace(/"/g, '\\"')}" --output json`;
  const result = runScriptJSON('health-scorer.js', args);
  assertTrue(result.success === true, 'Expected success=true with empty categories');
  assertTrue(Array.isArray(result.recommendations), 'Expected recommendations array');
});

// ========================================
// SUMMARY
// ========================================

console.log(`Results: ${passed} passed, ${failed} failed`);




if (failed > 0) {
  fs.rmSync(ANALYST_TEST_ROOT, { recursive: true, force: true });
  results.filter(r => r.status === 'FAIL').forEach(r => {
    console.error(`  FAIL: ${r.name}: ${r.error}`);
  });
  process.exit(1);
}


fs.rmSync(ANALYST_TEST_ROOT, { recursive: true, force: true });
process.exit(0);
