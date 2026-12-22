/**
 * MAIS+ Framework - Fixer Scripts Test Suite
 *
 * Tests for script_fixer scripts: analysis-resolver, fix-id-generator,
 * findings-filter, fix-metrics.
 *
 * @created 2026-02-20
 * @version 1.0.0
 */

const { execSync, spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/script_fixer');
const FIXER_TEST_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-fixer-suite-'));
const FIXER_SEQUENCE_FILE = path.join(FIXER_TEST_ROOT, 'fixer.sequence.json');

function getTempFile(name) {
  return path.join(FIXER_TEST_ROOT, name);
}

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
        MAIS_FIXER_SEQUENCE_FILE: FIXER_SEQUENCE_FILE
      }
    });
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
    // Use a fake project-id that cannot exist to ensure deterministic result
    const output = runScript('analysis-resolver.js', '--detect --project-id FAKE-TEST-NONEXISTENT-XYZ-999');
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

  // --- CRAPPY / RAINY ---

  test('[rainy] --validate valid JSON but wrong report structure returns REPORT-VALIDATION-FAILED', () => {
    const tmpPath = getTempFile('fake-report.json');
    fs.writeFileSync(tmpPath, JSON.stringify({ version: '1.0', not_a_report: true }));
    const output = runScript('analysis-resolver.js', `--validate --path ${tmpPath}`);
    const result = parseJsonOutput(output);
    if (result.valid !== false) {
      throw new Error('Expected valid=false for wrong-structure JSON');
    }
    if (result.error !== 'REPORT-VALIDATION-FAILED') {
      throw new Error(`Expected REPORT-VALIDATION-FAILED, got ${result.error}`);
    }
  });

  test('[crappy] --detect with nonexistent project-id returns ANALYSIS-NOT-FOUND', () => {
    const output = runScript('analysis-resolver.js', '--detect --project-id NONEXISTENT_PROJECT_XYZ_999');
    const result = parseJsonOutput(output);
    if (result.success !== false) {
      throw new Error('Expected success=false for nonexistent project-id');
    }
    if (!['ANALYSIS-NOT-FOUND', 'ANALYST-DIR-NOT-FOUND'].includes(result.error)) {
      throw new Error(`Expected ANALYSIS-NOT-FOUND or ANALYST-DIR-NOT-FOUND, got ${result.error}`);
    }
  });

  test('[rainy] --resolve with empty file (invalid JSON) returns structured error', () => {
    const output = runScript('analysis-resolver.js', '--resolve --path /dev/null');
    const result = parseJsonOutput(output);
    // /dev/null is empty → should fail with REPORT-INVALID-JSON or valid=false
    if (result.valid !== false && result.success !== false) {
      throw new Error('Expected failure for empty file, got: ' + JSON.stringify(result));
    }
  });
}

// ============================================
// TEST SUITE: fix-id-generator.js
// ============================================

function testFixIdGenerator() {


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

  // --- CRAPPY / RAINY ---

  test('[crappy] --generate without --project-path still succeeds with default hash', () => {
    const output = runScript('fix-id-generator.js', '--generate');
    const result = parseJsonOutput(output);
    if (result.success !== true) {
      throw new Error('Expected success=true without project-path');
    }
    if (!result.fix_id || !result.fix_id.startsWith('FIX-')) {
      throw new Error(`Expected FIX-xxx format, got: ${result.fix_id}`);
    }
    if (result.analysis_id !== null && result.analysis_id !== undefined) {
      // analysis_id must be null when not provided
      if (result.analysis_id !== null) {
        throw new Error(`Expected analysis_id=null, got: ${result.analysis_id}`);
      }
    }
  });

  test('[rainy] --generate with --analysis-id links it in output', () => {
    const output = runScript('fix-id-generator.js', '--generate --analysis-id TEST-ANAL-001');
    const result = parseJsonOutput(output);
    if (result.success !== true) {
      throw new Error('Expected success=true with analysis-id');
    }
    if (result.analysis_id !== 'TEST-ANAL-001') {
      throw new Error(`Expected analysis_id=TEST-ANAL-001, got: ${result.analysis_id}`);
    }
  });

  test('[rainy] two consecutive --generate calls produce strictly increasing sequence numbers', () => {
    const out1 = parseJsonOutput(runScript('fix-id-generator.js', '--generate'));
    const out2 = parseJsonOutput(runScript('fix-id-generator.js', '--generate'));
    if (out1.success !== true || out2.success !== true) {
      throw new Error('Both generate calls must succeed');
    }
    const seq1 = out1.sequence;
    const seq2 = out2.sequence;
    if (typeof seq1 !== 'number' || typeof seq2 !== 'number') {
      throw new Error('Expected numeric sequence values');
    }
    if (seq2 <= seq1) {
      throw new Error(`Expected seq2 > seq1, got seq1=${seq1}, seq2=${seq2}`);
    }
  });
}

// ============================================
// TEST SUITE: findings-filter.js
// ============================================

function testFindingsFilter() {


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

  // --- CRAPPY / RAINY ---

  test('[crappy] --sort missing path should return MISSING_PATH', () => {
    const output = runScript('findings-filter.js', '--sort');
    const result = parseJsonOutput(output);
    if (result.success !== false) {
      throw new Error('Expected success=false without path');
    }
    if (result.error !== 'MISSING_PATH') {
      throw new Error(`Expected MISSING_PATH, got: ${result.error}`);
    }
  });

  test('[rainy] --sort on minimal valid report preserves findings array', () => {
    const tmpPath = getTempFile('sort-findings.json');
    fs.writeFileSync(tmpPath, JSON.stringify({ findings: [{ severity: 'critical', id: 'F-001' }] }));
    const output = runScript('findings-filter.js', `--sort --path ${tmpPath}`);
    const result = parseJsonOutput(output);
    if (result.success !== true) {
      throw new Error('Expected success=true for sort on valid report');
    }
    if (!Array.isArray(result.findings)) {
      throw new Error('Expected findings array in sort output');
    }
  });

  test('--process --priority P1 keeps critical and high only, most severe first', () => {
    const tmpPath = getTempFile('priority-findings.json');
    const report = {
      findings: [
        { severity: 'low', id: 'FIND-0001' },
        { severity: 'high', id: 'FIND-0002' },
        { severity: 'medium', id: 'FIND-0003' },
        { severity: 'critical', id: 'FIND-0004' }
      ]
    };
    fs.writeFileSync(tmpPath, JSON.stringify(report));
    const output = runScript('findings-filter.js', `--process --path ${tmpPath} --priority P1`);
    const result = parseJsonOutput(output);
    const ids = result.findings.map((finding) => finding.id);
    if (ids.join(',') !== 'FIND-0004,FIND-0002') {
      throw new Error(`Expected FIND-0004,FIND-0002, got ${ids.join(',')}`);
    }
  });

  test('[rainy] --process with an unknown --priority fails with INVALID_PRIORITY', () => {
    const tmpPath = getTempFile('priority-invalid.json');
    fs.writeFileSync(tmpPath, JSON.stringify({ findings: [{ severity: 'critical', id: 'FIND-0001' }] }));
    const output = runScript('findings-filter.js', `--process --path ${tmpPath} --priority P9`);
    const result = parseJsonOutput(output);
    if (result.success !== false || result.error !== 'INVALID_PRIORITY') {
      throw new Error(`Expected INVALID_PRIORITY, got ${JSON.stringify(result)}`);
    }
  });

  test('the example report shipped with mais_analyst_debug passes --validate', () => {
    const examplePath = path.join(PROJECT_ROOT, '.claude/skills/mais_analyst_debug/analysis_report.example.json');
    const output = runScript('analysis-resolver.js', `--validate --path ${examplePath}`);
    const result = parseJsonOutput(output);
    if (result.valid !== true) {
      throw new Error(`Example report is not valid: ${JSON.stringify(result)}`);
    }
    if (result.findings_count !== 2) {
      throw new Error(`Expected 2 findings, got ${result.findings_count}`);
    }
  });

  test('[rainy] --process with invalid severity filter returns empty findings, no crash', () => {
    const tmpPath = getTempFile('process-findings.json');
    fs.writeFileSync(tmpPath, JSON.stringify({ findings: [{ severity: 'critical', id: 'F-001' }] }));
    const output = runScript('findings-filter.js', `--process --path ${tmpPath} --severity nonexistent_level`);
    const result = parseJsonOutput(output);
    if (result.success !== true) {
      throw new Error('Expected success=true (empty match, not error) for invalid severity filter');
    }
    if (!Array.isArray(result.findings)) {
      throw new Error('Expected findings array even for unrecognized severity');
    }
    if (result.findings.length !== 0) {
      throw new Error(`Expected 0 findings for unrecognized severity, got ${result.findings.length}`);
    }
  });

  test('[rainy] --count on valid report returns counts with total field', () => {
    const tmpPath = getTempFile('count-findings.json');
    fs.writeFileSync(tmpPath, JSON.stringify({ findings: [{ severity: 'critical', id: 'F-001' }] }));
    const output = runScript('findings-filter.js', `--count --path ${tmpPath}`);
    const result = parseJsonOutput(output);
    if (result.success !== true) {
      throw new Error('Expected success=true for count on valid report');
    }
    if (typeof result.counts !== 'object' || typeof result.counts.total !== 'number') {
      throw new Error('Expected counts.total as number');
    }
    if (result.counts.critical !== 1) {
      throw new Error(`Expected counts.critical=1, got ${result.counts.critical}`);
    }
  });

  // --- CLI dispatch contract (exit codes, error codes per command) ---

  function runFilterWithStatus(cliArgs) {
    const scriptPath = path.join(SCRIPTS_DIR, 'findings-filter.js');
    const spawned = spawnSync('node', [scriptPath, ...cliArgs], {
      encoding: 'utf8',
      cwd: PROJECT_ROOT
    });
    return spawned;
  }

  function assertFailure(cliArgs, expectedError, expectedMessage) {
    const spawned = runFilterWithStatus(cliArgs);
    const result = parseJsonOutput(spawned.stdout.trim());
    if (spawned.status !== 1) {
      throw new Error(`Expected exit 1, got ${spawned.status}`);
    }
    if (result.success !== false || result.error !== expectedError) {
      throw new Error(`Expected ${expectedError}, got ${result.error}`);
    }
    if (result.message !== expectedMessage) {
      throw new Error(`Unexpected message: ${result.message}`);
    }
  }

  test('[cli] missing path message names the command', () => {
    assertFailure(['--process'], 'MISSING_PATH', '--path required for process');
    assertFailure(['--count'], 'MISSING_PATH', '--path required for count');
    assertFailure(['--sort'], 'MISSING_PATH', '--path required for sort');
  });

  test('[cli] non-existent report is REPORT-NOT-FOUND for every command', () => {
    const missing = '/nonexistent/report.json';
    const expectedMessage = `Report file not found: ${missing}`;
    assertFailure(['--process', '--path', missing], 'REPORT-NOT-FOUND', expectedMessage);
    assertFailure(['--count', '--path', missing], 'REPORT-NOT-FOUND', expectedMessage);
    assertFailure(['--sort', '--path', missing], 'REPORT-NOT-FOUND', expectedMessage);
  });

  test('[cli] no command is INVALID_COMMAND with exit 1', () => {
    assertFailure([], 'INVALID_COMMAND', 'Use --help for usage information');
  });

  test('[cli] invalid priority is INVALID_PRIORITY with exit 1', () => {
    const tmpPath = getTempFile('cli-priority.json');
    fs.writeFileSync(tmpPath, JSON.stringify({ findings: [] }));
    assertFailure(
      ['--process', '--path', tmpPath, '--priority', 'P9'],
      'INVALID_PRIORITY',
      '--priority must be P0, P1, P2 or P3 (got P9)'
    );
  });

  test('[cli] unreadable report maps to REPORT-VALIDATION-FAILED for sort', () => {
    const tmpPath = getTempFile('cli-null-report.json');
    fs.writeFileSync(tmpPath, 'null');
    const spawned = runFilterWithStatus(['--sort', '--path', tmpPath]);
    const result = parseJsonOutput(spawned.stdout.trim());
    if (spawned.status !== 1 || result.error !== 'REPORT-VALIDATION-FAILED') {
      throw new Error(`Expected REPORT-VALIDATION-FAILED exit 1, got ${result.error} / ${spawned.status}`);
    }
  });

  test('[cli] successful commands exit 0 and --help exits 0', () => {
    const tmpPath = getTempFile('cli-ok.json');
    fs.writeFileSync(tmpPath, JSON.stringify({ findings: [{ severity: 'low', id: 'F-1' }] }));
    const processed = runFilterWithStatus(['--process', '--path', tmpPath]);
    const counted = runFilterWithStatus(['--count', '--path', tmpPath]);
    const sorted = runFilterWithStatus(['--sort', '--path', tmpPath]);
    const helped = runFilterWithStatus(['--help']);
    if (processed.status !== 0 || counted.status !== 0 || sorted.status !== 0 || helped.status !== 0) {
      throw new Error('Expected exit 0 for successful commands and --help');
    }
    const processedResult = parseJsonOutput(processed.stdout.trim());
    if (processedResult.findings.length !== 1) {
      throw new Error('Expected 1 finding from --process');
    }
  });
}

// ============================================
// TEST SUITE: fix-metrics.js
// ============================================

function testFixMetrics() {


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

  // --- CRAPPY / RAINY ---

  test('[crappy] --report without --fix-id returns MISSING_FIX_ID', () => {
    const output = runScript('fix-metrics.js', '--report');
    const result = parseJsonOutput(output);
    if (result.success !== false) {
      throw new Error('Expected success=false without fix-id');
    }
    if (result.error !== 'MISSING_FIX_ID') {
      throw new Error(`Expected MISSING_FIX_ID, got: ${result.error}`);
    }
  });

  test('[crappy] --check-gates with empty rates {} has passed=false (all gates fail)', () => {
    const emptyRates = '{}';
    const escaped = emptyRates.replace(/"/g, '\\"');
    const output = runScript('fix-metrics.js', `--check-gates --rates "${escaped}"`);
    const result = parseJsonOutput(output);
    if (result.success !== true) {
      throw new Error('Expected success=true even for empty rates');
    }
    if (result.passed !== false) {
      throw new Error('Expected passed=false for empty rates (all gates fail)');
    }
  });

  test('[rainy] --calculate with partial fix coverage returns rates below 100', () => {
    const sevCounts = '{"critical":0,"high":3,"medium":5,"low":0}';
    const fixApplied = '{"critical":0,"high":1,"medium":2,"low":0}';
    const esc1 = sevCounts.replace(/"/g, '\\"');
    const esc2 = fixApplied.replace(/"/g, '\\"');
    const output = runScript('fix-metrics.js', `--calculate --severity-counts "${esc1}" --fixes-applied "${esc2}"`);
    const result = parseJsonOutput(output);
    if (result.success !== true) {
      throw new Error('Expected success=true for valid partial coverage');
    }
    if (result.rates.high === 100) {
      throw new Error('Expected high rate < 100 for 1/3 fixed');
    }
    if (result.rates.medium === 100) {
      throw new Error('Expected medium rate < 100 for 2/5 fixed');
    }
  });

  test('[rainy] --calculate with no critical or high findings passes their gates', () => {
    const sevCounts = '{"critical":0,"high":0,"medium":4,"low":0}';
    const fixApplied = '{"critical":0,"high":0,"medium":3,"low":0}';
    const esc1 = sevCounts.replace(/"/g, '\\"');
    const esc2 = fixApplied.replace(/"/g, '\\"');
    const calcOutput = runScript('fix-metrics.js', `--calculate --severity-counts "${esc1}" --fixes-applied "${esc2}"`);
    const calc = parseJsonOutput(calcOutput);
    if (calc.rates.critical !== 100 || calc.rates.high !== 100) {
      throw new Error(`Expected critical and high 100 with 0 findings, got ${calc.rates.critical}/${calc.rates.high}`);
    }
    const ratesJson = JSON.stringify(calc.rates);
    const escRates = ratesJson.replace(/"/g, '\\"');
    const gateOutput = runScript('fix-metrics.js', `--check-gates --rates "${escRates}"`);
    const gates = parseJsonOutput(gateOutput);
    if (gates.passed !== true) {
      throw new Error('Expected gates to pass when 3 of 4 medium findings are fixed and nothing else exists');
    }
  });

  test('[rainy] --calculate with files-modified parameter includes it in output', () => {
    const sevCounts = '{"critical":0,"high":0,"medium":0,"low":0}';
    const esc = sevCounts.replace(/"/g, '\\"');
    const output = runScript('fix-metrics.js', `--calculate --severity-counts "${esc}" --files-modified 5`);
    const result = parseJsonOutput(output);
    if (result.success !== true) {
      throw new Error('Expected success=true with files-modified');
    }
    // files_modified should appear in output (structure check)
    if (result.files_modified === undefined && result.counts === undefined) {
      throw new Error('Expected structured output with counts or files_modified');
    }
  });
}

// ============================================
// RUN ALL TESTS
// ============================================

function runAllTests() {




  testAnalysisResolver();
  testFixIdGenerator();
  testFindingsFilter();
  testFixMetrics();

  if (failed > 0) {
    fs.rmSync(FIXER_TEST_ROOT, { recursive: true, force: true });
    process.exit(1);
  }

  fs.rmSync(FIXER_TEST_ROOT, { recursive: true, force: true });
}

// Execute
runAllTests();
