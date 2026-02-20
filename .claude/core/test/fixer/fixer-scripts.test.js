/**
 * MAIS+ Framework - Fixer Scripts Test Suite
 *
 * Tests for script_fixer scripts: analysis-resolver, fix-id-generator,
 * findings-filter, fix-metrics.
 *
 * @created 2026-02-20
 * @version 1.0.0
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/script_fixer');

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
    console.log(`  [PASS] ${name}`);
  } catch (error) {
    failed++;
    results.push({ name, status: 'FAIL', error: error.message });
    console.log(`  [FAIL] ${name}`);
    console.log(`         Error: ${error.message}`);
  }
}

/**
 * Execute script and return output (handles non-zero exit codes)
 */
function runScript(scriptName, args) {
  const scriptPath = path.join(SCRIPTS_DIR, scriptName);
  const command = `node "${scriptPath}" ${args} 2>&1`;
  try {
    return execSync(command, { encoding: 'utf8', cwd: PROJECT_ROOT });
  } catch (error) {
    // Return stdout/stderr even on non-zero exit code
    return error.stdout || error.stderr || error.message;
  }
}

/**
 * Parse JSON output from script
 */
function parseJsonOutput(output) {
  try {
    return JSON.parse(output);
  } catch (e) {
    throw new Error(`Failed to parse JSON: ${output.substring(0, 100)}`);
  }
}

// ============================================
// TEST SUITE: analysis-resolver.js
// ============================================

function testAnalysisResolver() {
  console.log('\n--- analysis-resolver.js ---\n');

  test('analysis-resolver --help should show usage', () => {
    const output = runScript('analysis-resolver.js', '--help');
    if (!output.includes('MAIS+ Analysis Resolver')) {
      throw new Error('Missing usage header');
    }
    if (!output.includes('--detect')) {
      throw new Error('Missing --detect option');
    }
  });

  test('analysis-resolver --detect should handle missing directory', () => {
    const output = runScript('analysis-resolver.js', '--detect');
    const result = parseJsonOutput(output);
    // Should return success=false with ANALYST-DIR-NOT-FOUND or ANALYSIS-NOT-FOUND
    if (result.success !== false) {
      throw new Error('Expected success=false for missing analysis');
    }
    if (!['ANALYST-DIR-NOT-FOUND', 'ANALYSIS-NOT-FOUND'].includes(result.error)) {
      throw new Error(`Unexpected error: ${result.error}`);
    }
  });

  test('analysis-resolver --validate missing path should error', () => {
    const output = runScript('analysis-resolver.js', '--validate');
    const result = parseJsonOutput(output);
    if (result.success !== false) {
      throw new Error('Expected failure without path');
    }
    if (result.error !== 'MISSING_PATH') {
      throw new Error(`Expected MISSING_PATH, got ${result.error}`);
    }
  });

  test('analysis-resolver --validate non-existent file should error', () => {
    const output = runScript('analysis-resolver.js', '--validate --path /nonexistent/report.json');
    const result = parseJsonOutput(output);
    if (result.valid !== false) {
      throw new Error('Expected valid=false for non-existent file');
    }
    if (result.error !== 'REPORT-FILE-NOT-FOUND') {
      throw new Error(`Expected REPORT-FILE-NOT-FOUND, got ${result.error}`);
    }
  });
}

// ============================================
// TEST SUITE: fix-id-generator.js
// ============================================

function testFixIdGenerator() {
  console.log('\n--- fix-id-generator.js ---\n');

  test('fix-id-generator --help should show usage', () => {
    const output = runScript('fix-id-generator.js', '--help');
    if (!output.includes('MAIS+ Fix ID Generator')) {
      throw new Error('Missing usage header');
    }
    if (!output.includes('--generate')) {
      throw new Error('Missing --generate option');
    }
  });

  test('fix-id-generator --generate should create valid FIX-ID', () => {
    const output = runScript('fix-id-generator.js', '--generate --project-path test-project');
    const result = parseJsonOutput(output);
    if (result.success !== true) {
      throw new Error('Expected success=true');
    }
    if (!result.fix_id || !result.fix_id.startsWith('FIX-')) {
      throw new Error(`Invalid fix_id format: ${result.fix_id}`);
    }
    // Format: FIX-{hash}-{NNNN}
    const parts = result.fix_id.split('-');
    if (parts.length !== 3) {
      throw new Error(`Expected FIX-hash-seq format, got ${result.fix_id}`);
    }
  });

  test('fix-id-generator --status should return sequence info', () => {
    const output = runScript('fix-id-generator.js', '--status');
    const result = parseJsonOutput(output);
    if (result.success !== true) {
      throw new Error('Expected success=true');
    }
    if (typeof result.last_sequence !== 'number') {
      throw new Error('Expected numeric last_sequence');
    }
  });

  test('fix-id-generator --init should initialize sequence', () => {
    const output = runScript('fix-id-generator.js', '--init');
    const result = parseJsonOutput(output);
    if (result.success !== true) {
      throw new Error('Expected success=true');
    }
    if (!result.path) {
      throw new Error('Expected path in response');
    }
  });
}

// ============================================
// TEST SUITE: findings-filter.js
// ============================================

function testFindingsFilter() {
  console.log('\n--- findings-filter.js ---\n');

  test('findings-filter --help should show usage', () => {
    const output = runScript('findings-filter.js', '--help');
    if (!output.includes('MAIS+ Findings Filter')) {
      throw new Error('Missing usage header');
    }
    if (!output.includes('--process')) {
      throw new Error('Missing --process option');
    }
  });

  test('findings-filter --process missing path should error', () => {
    const output = runScript('findings-filter.js', '--process');
    const result = parseJsonOutput(output);
    if (result.success !== false) {
      throw new Error('Expected failure without path');
    }
    if (result.error !== 'MISSING_PATH') {
      throw new Error(`Expected MISSING_PATH, got ${result.error}`);
    }
  });

  test('findings-filter --process non-existent file should error', () => {
    const output = runScript('findings-filter.js', '--process --path /nonexistent/report.json');
    const result = parseJsonOutput(output);
    if (result.success !== false) {
      throw new Error('Expected failure for non-existent file');
    }
    if (result.error !== 'REPORT-NOT-FOUND') {
      throw new Error(`Expected REPORT-NOT-FOUND, got ${result.error}`);
    }
  });

  test('findings-filter --count missing path should error', () => {
    const output = runScript('findings-filter.js', '--count');
    const result = parseJsonOutput(output);
    if (result.success !== false) {
      throw new Error('Expected failure without path');
    }
  });
}

// ============================================
// TEST SUITE: fix-metrics.js
// ============================================

function testFixMetrics() {
  console.log('\n--- fix-metrics.js ---\n');

  test('fix-metrics --help should show usage', () => {
    const output = runScript('fix-metrics.js', '--help');
    if (!output.includes('MAIS+ Fix Metrics')) {
      throw new Error('Missing usage header');
    }
    if (!output.includes('--calculate')) {
      throw new Error('Missing --calculate option');
    }
  });

  test('fix-metrics --calculate with no args should return zero metrics', () => {
    const output = runScript('fix-metrics.js', '--calculate');
    const result = parseJsonOutput(output);
    if (result.success !== true) {
      throw new Error('Expected success=true');
    }
    if (result.rates.overall !== 100) {
      throw new Error('Expected 100% for empty input (no findings)');
    }
  });

  test('fix-metrics --calculate with sample data', () => {
    // Use escaped double quotes for Windows compatibility
    const severityCounts = '{"critical":2,"high":3,"medium":5,"low":10}';
    const fixesApplied = '{"critical":2,"high":2,"medium":3,"low":5}';
    // Escape internal quotes for shell
    const escapedSeverity = severityCounts.replace(/"/g, '\\"');
    const escapedFixes = fixesApplied.replace(/"/g, '\\"');
    const output = runScript('fix-metrics.js', `--calculate --severity-counts "${escapedSeverity}" --fixes-applied "${escapedFixes}"`);
    const result = parseJsonOutput(output);

    if (result.success !== true) {
      throw new Error('Expected success=true');
    }
    // Critical should be 100% (2/2)
    if (result.rates.critical !== 100) {
      throw new Error(`Expected critical rate 100, got ${result.rates.critical}`);
    }
    // High should be 67% (2/3)
    if (result.rates.high !== 67) {
      throw new Error(`Expected high rate 67, got ${result.rates.high}`);
    }
  });

  test('fix-metrics --check-gates with passing rates', () => {
    // Use escaped double quotes for Windows compatibility
    const rates = '{"critical":100,"high":95,"medium":80,"low":50,"overall":80}';
    const escapedRates = rates.replace(/"/g, '\\"');
    const output = runScript('fix-metrics.js', `--check-gates --rates "${escapedRates}"`);
    const result = parseJsonOutput(output);

    if (result.success !== true) {
      throw new Error('Expected success=true');
    }
    if (result.passed !== true) {
      throw new Error('Expected gates to pass');
    }
  });

  test('fix-metrics --check-gates with failing rates', () => {
    // Use escaped double quotes for Windows compatibility
    const rates = '{"critical":80,"high":70,"medium":50,"low":30,"overall":50}';
    const escapedRates = rates.replace(/"/g, '\\"');
    const output = runScript('fix-metrics.js', `--check-gates --rates "${escapedRates}"`);
    const result = parseJsonOutput(output);

    if (result.passed !== false) {
      throw new Error('Expected gates to fail');
    }
  });

  test('fix-metrics determines correct success level', () => {
    // Excellent: >= 95 - Use escaped double quotes for Windows compatibility
    const severityCounts = '{"critical":1,"high":0,"medium":0,"low":0}';
    const fixesApplied = '{"critical":1,"high":0,"medium":0,"low":0}';
    const escapedSeverity = severityCounts.replace(/"/g, '\\"');
    const escapedFixes = fixesApplied.replace(/"/g, '\\"');
    const output1 = runScript('fix-metrics.js', `--calculate --severity-counts "${escapedSeverity}" --fixes-applied "${escapedFixes}"`);
    const result1 = parseJsonOutput(output1);
    if (result1.assessment.success_level !== 'excellent') {
      throw new Error(`Expected excellent, got ${result1.assessment.success_level}`);
    }
  });
}

// ============================================
// RUN ALL TESTS
// ============================================

function runAllTests() {
  console.log('\n========================================');
  console.log('  MAIS+ FIXER SCRIPTS TEST SUITE');
  console.log('========================================\n');

  testAnalysisResolver();
  testFixIdGenerator();
  testFindingsFilter();
  testFixMetrics();

  console.log('\n========================================');
  console.log(`  RESULTS: ${passed} passed, ${failed} failed`);
  console.log('========================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

// Execute
runAllTests();
