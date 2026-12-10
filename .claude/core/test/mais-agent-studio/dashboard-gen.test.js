'use strict';
/**
 * Test suite: Agent Studio Dashboard
 * @module mais-agent-studio/dashboard-gen.test
 * @group mais-agent-studio
 *
 * Tests: dashboard-parser.js (unit + integration) and dashboard-template.js (unit)
 * Total assertions: >= 25
 */

const path = require('path');
const fs = require('fs');
const os = require('os');

// Resolve absolute paths (agent threads reset cwd between bash calls)
// __dirname = .claude/core/test/mais-agent-studio -> 4 levels up = project root
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude', 'skills', 'mais-agent-studio', 'scripts');
const WORKSPACE_DIR = path.join(PROJECT_ROOT, '.claude', 'skills', 'mais-agent-studio-workspace');

// The workspace is local, git-ignored data: it only counts as "real" once it holds an iteration.
function hasRecordedIterations(workspaceDir) {
  if (!fs.existsSync(workspaceDir)) {
    return false;
  }
  const entryNames = fs.readdirSync(workspaceDir);
  return entryNames.some((entryName) => entryName.startsWith('iteration-'));
}

const {
  parseWorkspaceIterations,
  parseBenchmarkFile,
  detectAgentName,
  detectAgentTier,
  computeGrade,
  buildAgentStats,
  computeModeUsage,
  buildDashboardData
} = require(path.join(SCRIPTS_DIR, 'dashboard-parser.js'));

const { generateDashboardHTML } = require(path.join(SCRIPTS_DIR, 'dashboard-template.js'));

// --- Test helpers ---
let passed = 0;
let failed = 0;
let total = 0;

function assert(condition, description) {
  total++;
  if (condition) {
    passed++;
    process.stdout.write(`  [PASS] ${description}\n`);
  } else {
    failed++;
    process.stdout.write(`  [FAIL] ${description}\n`);
  }
}

function assertEqual(actual, expected, description) {
  const ok = actual === expected;
  total++;
  if (ok) {
    passed++;
    process.stdout.write(`  [PASS] ${description}\n`);
  } else {
    failed++;
    process.stdout.write(`  [FAIL] ${description} | expected: ${JSON.stringify(expected)}, got: ${JSON.stringify(actual)}\n`);
  }
}

function section(name) {
  process.stdout.write(`\n--- ${name} ---\n`);
}

// --- Mock data helpers ---
function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'mais-dashboard-test-'));
}

function writeBenchmark(dir, iteration, content) {
  const iterDir = path.join(dir, `iteration-${iteration}`);
  fs.mkdirSync(iterDir, { recursive: true });
  fs.writeFileSync(path.join(iterDir, 'benchmark.json'), JSON.stringify(content), 'utf8');
}

/**
 * Builds a minimal valid benchmark.json content object.
 */
function mockBenchmark(iteration, passRate, version) {
  return {
    metadata: {
      skill_name: 'mais-agent-studio',
      skill_version: version || `v1.${iteration}.0`,
      timestamp: `2026-03-${10 + iteration}T00:00:00Z`,
      iteration: iteration,
      evals_run: [1, 2, 3],
      runs_per_configuration: 1
    },
    runs: [
      {
        eval_id: 1,
        configuration: `with_skill_${version || 'v1.' + iteration + '.0'}`,
        run_number: 1,
        result: { pass_rate: passRate, passed: Math.round(passRate * 7), failed: 7 - Math.round(passRate * 7), total: 7, time_seconds: 300, tokens: 80000 },
        expectations: []
      },
      {
        eval_id: 1,
        configuration: 'old_skill_v1.0.0',
        run_number: 1,
        result: { pass_rate: 0.7, passed: 5, failed: 2, total: 7, time_seconds: 260, tokens: 75000 },
        expectations: []
      }
    ],
    run_summary: {
      [`with_skill_${version || 'v1.' + iteration + '.0'}`]: {
        pass_rate: { mean: passRate, stddev: 0.05, min: passRate - 0.05, max: passRate + 0.02 },
        time_seconds: { mean: 300, stddev: 50, min: 250, max: 350 },
        tokens: { mean: 80000, stddev: 5000, min: 75000, max: 85000 }
      },
      'old_skill_v1.0.0': {
        pass_rate: { mean: 0.7, stddev: 0.05, min: 0.65, max: 0.75 },
        time_seconds: { mean: 260, stddev: 40, min: 220, max: 300 },
        tokens: { mean: 75000, stddev: 3000, min: 72000, max: 78000 }
      }
    }
  };
}

// =============================================================================
// SECTION 1: parseWorkspaceIterations
// =============================================================================
section('parseWorkspaceIterations');

// 1a. Non-existent workspace returns []
{
  const result = parseWorkspaceIterations('/tmp/does-not-exist-mais-studio-abc123xyz');
  assert(Array.isArray(result), '1a: returns array for non-existent workspace');
  assertEqual(result.length, 0, '1b: returns empty array for non-existent workspace');
}

// 1c. Returns sorted IterationData[] for real workspace
{
  const tempDir = makeTempDir();
  writeBenchmark(tempDir, 2, mockBenchmark(2, 0.9524, 'v1.2.2'));
  writeBenchmark(tempDir, 1, mockBenchmark(1, 0.9444, 'v1.2.1'));

  const result = parseWorkspaceIterations(tempDir);
  assert(Array.isArray(result) && result.length === 2, '1c: returns 2 iterations from temp workspace');
  assertEqual(result[0].iteration, 1, '1d: first iteration is iteration 1 (sorted ascending)');
  assertEqual(result[1].iteration, 2, '1e: second iteration is iteration 2');
  assert(typeof result[0].timestamp === 'string', '1f: timestamp is a string');
  assert(Array.isArray(result[0].runs), '1g: runs is an array');

  // Cleanup
  fs.rmSync(tempDir, { recursive: true, force: true });
}

// =============================================================================
// SECTION 2: parseBenchmarkFile
// =============================================================================
section('parseBenchmarkFile');

// 2a. Missing file returns null
{
  const result = parseBenchmarkFile('/tmp/nonexistent-mais-benchmark-xyz.json');
  assertEqual(result, null, '2a: returns null for missing file');
}

// 2b. Invalid JSON returns null
{
  const tempFile = path.join(os.tmpdir(), 'mais-test-invalid.json');
  fs.writeFileSync(tempFile, '{ invalid json @@@ }', 'utf8');
  const result = parseBenchmarkFile(tempFile);
  assertEqual(result, null, '2b: returns null for invalid JSON');
  fs.unlinkSync(tempFile);
}

// 2c. Valid benchmark file returns parsed object
{
  const tempFile = path.join(os.tmpdir(), 'mais-test-valid.json');
  const content = mockBenchmark(1, 0.9444, 'v1.2.1');
  fs.writeFileSync(tempFile, JSON.stringify(content), 'utf8');
  const result = parseBenchmarkFile(tempFile);
  assert(result !== null, '2c: returns non-null for valid benchmark file');
  assert(result && Array.isArray(result.runs), '2d: parsed object has runs array');
  assert(result && result.metadata && typeof result.metadata.iteration === 'number', '2e: parsed object has metadata.iteration');
  fs.unlinkSync(tempFile);
}

// =============================================================================
// SECTION 3: detectAgentTier
// =============================================================================
section('detectAgentTier');

assertEqual(detectAgentTier('mais_back_worker_one'), 'emerald', '3a: mais_back_worker_one is emerald');
assertEqual(detectAgentTier('mais_front_worker_two'), 'emerald', '3b: mais_front_worker_two is emerald');
assertEqual(detectAgentTier('mais_back_one'), 'diamond', '3c: mais_back_one is diamond');
assertEqual(detectAgentTier('mais_front_two'), 'diamond', '3d: mais_front_two is diamond');
assertEqual(detectAgentTier('mais_back_master'), 'master', '3e: mais_back_master is master');
assertEqual(detectAgentTier('mais_qa_master'), 'master', '3f: mais_qa_master is master');
assertEqual(detectAgentTier('mais_cto'), 'challenger', '3g: mais_cto is challenger');
assertEqual(detectAgentTier('unknown_agent_name'), 'unknown', '3h: unrecognized name is unknown');
assertEqual(detectAgentTier(''), 'unknown', '3i: empty string is unknown');

// =============================================================================
// SECTION 4: computeGrade
// =============================================================================
section('computeGrade');

assertEqual(computeGrade(0.96), 'S+', '4a: 0.96 -> S+');
assertEqual(computeGrade(0.95), 'S+', '4b: 0.95 -> S+');
assertEqual(computeGrade(0.90), 'S', '4c: 0.90 -> S');
assertEqual(computeGrade(0.88), 'S', '4d: 0.88 -> S');
assertEqual(computeGrade(0.80), 'A', '4e: 0.80 -> A');
assertEqual(computeGrade(0.78), 'A', '4f: 0.78 -> A');
assertEqual(computeGrade(0.70), 'B', '4g: 0.70 -> B');
assertEqual(computeGrade(0.65), 'B', '4h: 0.65 -> B');
assertEqual(computeGrade(0.55), 'C', '4i: 0.55 -> C');
assertEqual(computeGrade(0.50), 'C', '4j: 0.50 -> C');
assertEqual(computeGrade(0.30), 'D', '4k: 0.30 -> D');
assertEqual(computeGrade(0.0), 'D', '4l: 0.0 -> D');

// =============================================================================
// SECTION 5: buildAgentStats
// =============================================================================
section('buildAgentStats');

{
  const tempDir = makeTempDir();
  writeBenchmark(tempDir, 1, mockBenchmark(1, 0.9444, 'v1.2.1'));
  writeBenchmark(tempDir, 2, mockBenchmark(2, 0.9524, 'v1.2.2'));

  const iterations = parseWorkspaceIterations(tempDir);
  const stats = buildAgentStats(iterations);

  assert(Array.isArray(stats), '5a: buildAgentStats returns array');
  assert(stats.length > 0, '5b: at least one agent stat entry found');

  if (stats.length > 0) {
    const agent = stats[0];
    assert(typeof agent.name === 'string' && agent.name.length > 0, '5c: agent has non-empty name');
    assert(typeof agent.tier === 'string', '5d: agent has tier string');
    assert(Array.isArray(agent.passRateHistory), '5e: agent has passRateHistory array');
    assert(Array.isArray(agent.iterationsEvaluated), '5f: agent has iterationsEvaluated array');
    assert(agent.passRateHistory.length >= 1, '5g: passRateHistory has at least 1 entry from 2 iterations');
    assert(typeof agent.lastGrade === 'string', '5h: agent has lastGrade string');
  }

  fs.rmSync(tempDir, { recursive: true, force: true });
}

// =============================================================================
// SECTION 6: computeModeUsage
// =============================================================================
section('computeModeUsage');

{
  const tempDir = makeTempDir();
  writeBenchmark(tempDir, 1, mockBenchmark(1, 0.9, 'v1.1.0'));

  // Create test dirs to simulate mode usage
  const iterDir = path.join(tempDir, 'iteration-1');
  fs.mkdirSync(path.join(iterDir, 'test-1-benchmark-phase1'), { recursive: true });
  fs.mkdirSync(path.join(iterDir, 'test-2-create-newagent'), { recursive: true });
  fs.mkdirSync(path.join(iterDir, 'test-3-correct-existing'), { recursive: true });

  const iterations = parseWorkspaceIterations(tempDir);
  const usage = computeModeUsage(tempDir, iterations);

  assert(typeof usage === 'object' && usage !== null, '6a: computeModeUsage returns object');
  assertEqual(usage.benchmark, 1, '6b: benchmark count is 1');
  assertEqual(usage.create, 1, '6c: create count is 1');
  assertEqual(usage.correct, 1, '6d: correct count is 1');
  assertEqual(usage.migrate, 0, '6e: migrate count is 0 when no migrate dirs');

  fs.rmSync(tempDir, { recursive: true, force: true });
}

// =============================================================================
// SECTION 7: buildDashboardData (integration)
// =============================================================================
section('buildDashboardData');

{
  const tempDir = makeTempDir();
  writeBenchmark(tempDir, 1, mockBenchmark(1, 0.9444, 'v1.2.1'));
  writeBenchmark(tempDir, 2, mockBenchmark(2, 0.9524, 'v1.2.2'));

  const data = buildDashboardData(tempDir);

  assert(typeof data === 'object' && data !== null, '7a: buildDashboardData returns object');
  assert(typeof data.skillName === 'string', '7b: data.skillName is string');
  assert(typeof data.currentVersion === 'string', '7c: data.currentVersion is string');
  assert(typeof data.totalIterations === 'number', '7d: data.totalIterations is number');
  assert(typeof data.totalEvals === 'number', '7e: data.totalEvals is number');
  assert(Array.isArray(data.agents), '7f: data.agents is array');
  assert(Array.isArray(data.iterations), '7g: data.iterations is array');
  assert(typeof data.modeUsage === 'object', '7h: data.modeUsage is object');
  assert(typeof data.globalPassRate === 'number', '7i: data.globalPassRate is number');
  assert(typeof data.generatedAt === 'string', '7j: data.generatedAt is ISO string');
  assertEqual(data.totalIterations, 2, '7k: totalIterations equals 2');

  fs.rmSync(tempDir, { recursive: true, force: true });
}

// INTEGRATION: real workspace (if available)
{
  if (hasRecordedIterations(WORKSPACE_DIR)) {
    const data = buildDashboardData(WORKSPACE_DIR);
    assert(data.totalIterations >= 1, '7-INT-a: real workspace has >= 1 iteration');
    assert(typeof data.globalPassRate === 'number', '7-INT-b: real workspace globalPassRate is number');
    assert(data.globalPassRate >= 0 && data.globalPassRate <= 1, '7-INT-c: globalPassRate is in [0,1]');
    process.stdout.write(`  [INFO] Real workspace: ${data.totalIterations} iterations, globalPassRate=${(data.globalPassRate * 100).toFixed(1)}%\n`);
  } else {
    process.stdout.write(`  [SKIP] No recorded iterations in ${WORKSPACE_DIR}\n`);
  }
}

// =============================================================================
// SECTION 8: generateDashboardHTML
// =============================================================================
section('generateDashboardHTML');

{
  const mockData = {
    skillName: 'mais-agent-studio',
    currentVersion: 'v1.2.2',
    totalIterations: 2,
    totalEvals: 6,
    agents: [
      {
        name: 'mais-agent-studio',
        tier: 'unknown',
        evalCount: 6,
        passRateHistory: [0.9444, 0.9524],
        lastPassRate: 0.9524,
        lastGrade: 'S+',
        iterationsEvaluated: [1, 2]
      }
    ],
    iterations: [
      {
        iteration: 1, timestamp: '2026-03-11T00:00:00Z', skillVersion: 'v1.2.1',
        runs: [{ eval_id: 1, configuration: 'with_skill_v1.2.1', result: { pass_rate: 0.9444, tokens: 79851, time_seconds: 402.9 }, expectations: [] }],
        runSummary: { 'with_skill_v1.2.1': { pass_rate: { mean: 0.9444 } } }
      },
      {
        iteration: 2, timestamp: '2026-03-12T00:00:00Z', skillVersion: 'v1.2.2',
        runs: [{ eval_id: 1, configuration: 'with_skill_v1.2.2', result: { pass_rate: 0.9524, tokens: 87535, time_seconds: 509.8 }, expectations: [] }],
        runSummary: { 'with_skill_v1.2.2': { pass_rate: { mean: 0.9524 } } }
      }
    ],
    modeUsage: { benchmark: 2, create: 2, correct: 2, migrate: 0 },
    globalPassRate: 0.9484,
    generatedAt: '2026-03-12T00:00:00Z'
  };

  const html = generateDashboardHTML(mockData);

  assert(typeof html === 'string' && html.length > 0, '8a: generateDashboardHTML returns non-empty string');
  assert(html.includes('Montserrat'), '8b: includes Montserrat font reference');
  assert(html.includes('fonts.googleapis.com'), '8c: includes Google Fonts CDN link');
  assert(html.includes('chart.js'), '8d: includes Chart.js CDN link');
  assert(html.includes('mais-agent-studio'), '8e: includes agent name in output');
  assert(html.includes('S+'), '8f: includes grade badge S+ for the mock agent');
  assert(html.includes('<!DOCTYPE html>'), '8g: output is a full HTML document');
  assert(html.includes('<canvas id="evolutionChart"'), '8h: evolution chart canvas present');
  assert(html.includes('<canvas id="usageDonut"'), '8i: usage donut chart canvas present');
  assert(html.includes('v1.2.2'), '8j: version badge included');
  assert(html.includes('JetBrains Mono'), '8k: JetBrains Mono font referenced for mono data');
  assert(!html.includes('undefined'), '8l: no undefined values leaked into output');
}

// =============================================================================
// SECTION 9: parseArgs from dashboard-gen
// =============================================================================
section('parseArgs (dashboard-gen CLI)');

{
  const { parseArgs } = require(path.join(SCRIPTS_DIR, 'dashboard-gen.js'));

  const r1 = parseArgs(['--workspace', '/tmp/ws', '--output', '/tmp/out.html']);
  assertEqual(path.resolve('/tmp/ws'), r1.workspace, '9a: --workspace arg resolved correctly');
  assertEqual(path.resolve('/tmp/out.html'), r1.output, '9b: --output arg resolved correctly');

  const r2 = parseArgs([]);
  assertEqual(r2.workspace, null, '9c: no args gives null workspace');
  assertEqual(r2.output, null, '9d: no args gives null output');
}

// =============================================================================
// Final report
// =============================================================================
process.stdout.write('\n=== DASHBOARD TEST RESULTS ===\n');
process.stdout.write(`Total: ${total} | Passed: ${passed} | Failed: ${failed}\n`);

if (failed > 0) {
  process.exit(1);
} else {
  process.stdout.write('All tests passed.\n');
  process.exit(0);
}
