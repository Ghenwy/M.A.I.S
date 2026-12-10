'use strict';

const path = require('path');
const fs = require('fs');
const os = require('os');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude', 'skills', 'mais-agent-studiov2', 'scripts');
const WORKSPACE_DIR = path.join(PROJECT_ROOT, '.claude', 'skills', 'mais-agent-studio-workspacev2');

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
  detectAgentTier,
  computeGrade,
  buildAgentStats,
  computeModeUsage,
  buildDashboardData
} = require(path.join(SCRIPTS_DIR, 'dashboard-parser.js'));

const { generateDashboardHTML } = require(path.join(SCRIPTS_DIR, 'dashboard-template.js'));
const { parseArgs, autoDetectWorkspace } = require(path.join(SCRIPTS_DIR, 'dashboard-gen.js'));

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
  assert(actual === expected, `${description} | expected=${JSON.stringify(expected)} got=${JSON.stringify(actual)}`);
}

function section(name) {
  process.stdout.write(`\n--- ${name} ---\n`);
}

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'mais-dashboard-v2-'));
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function writeBenchmark(dir, iteration, content) {
  writeJson(path.join(dir, `iteration-${iteration}`, 'benchmark.json'), content);
}

function writeRunManifest(dir, iteration, testDirName, manifest) {
  writeJson(path.join(dir, `iteration-${iteration}`, testDirName, 'run_manifest.json'), manifest);
}

function mockBenchmark(iteration, passRate, version, origin, agentName) {
  const skillVersion = version || `v2.${iteration}.0`;
  const currentOrigin = origin || 'v2-native';
  const currentAgent = agentName || 'mais_back_one';

  return {
    metadata: {
      skill_name: 'mais-agent-studiov2',
      skill_version: skillVersion,
      timestamp: `2026-03-${10 + iteration}T00:00:00Z`,
      iteration,
      evals_run: [1],
      runs_per_configuration: 1,
      agents_evaluated: {
        '1': currentAgent
      }
    },
    origin: currentOrigin,
    contract_version: '2.0.0',
    confidence: {
      score: currentOrigin === 'v1-import' ? 72 : 88,
      band: currentOrigin === 'v1-import' ? 'medium' : 'high'
    },
    stability: {
      score: currentOrigin === 'v1-import' ? 60 : 91
    },
    grader_divergence: {
      score: 84
    },
    learning_events: [],
    runs: [
      {
        eval_id: 1,
        configuration: `with_skill_${skillVersion}`,
        result: {
          pass_rate: passRate,
          passed: Math.round(passRate * 10),
          failed: 10 - Math.round(passRate * 10),
          total: 10,
          time_seconds: 240,
          tokens: 64000
        },
        expectations: []
      }
    ],
    run_summary: {
      [`with_skill_${skillVersion}`]: {
        pass_rate: { mean: passRate, stddev: 0.03, min: passRate - 0.02, max: passRate + 0.01 },
        time_seconds: { mean: 240, stddev: 10, min: 230, max: 250 },
        tokens: { mean: 64000, stddev: 2000, min: 62000, max: 66000 }
      }
    }
  };
}

section('parseWorkspaceIterations');

{
  const result = parseWorkspaceIterations('/tmp/does-not-exist-mais-studio-v2');
  assert(Array.isArray(result), '1a: returns array for non-existent workspace');
  assertEqual(result.length, 0, '1b: returns empty array for non-existent workspace');
}

{
  const tempDir = makeTempDir();
  writeBenchmark(tempDir, 2, mockBenchmark(2, 0.91, 'v2.0.1', 'v2-native', 'mais_back_one'));
  writeBenchmark(tempDir, 1, mockBenchmark(1, 0.84, 'v1.2.2', 'v1-import', 'mais_back_one'));
  writeRunManifest(tempDir, 1, 'test-1-benchmark-baseline', {
    run_id: 'iteration-1-test-1-benchmark-baseline',
    iteration: 1,
    origin: 'v1-import',
    mode: 'benchmark',
    eval_id: 1,
    eval_name: 'baseline',
    agent_name: 'mais_back_one',
    configurations: ['with_skill'],
    workspace_version: '2.0.0'
  });

  const result = parseWorkspaceIterations(tempDir);
  assertEqual(result.length, 2, '1c: returns 2 iterations from temp workspace');
  assertEqual(result[0].iteration, 1, '1d: sorted ascending by iteration');
  assertEqual(result[0].origin, 'v1-import', '1e: preserves imported origin');
  assert(result[1].confidence && result[1].confidence.score === 88, '1f: loads confidence object');
  assert(result[0].runManifests instanceof Map, '1g: exposes run manifests map');

  fs.rmSync(tempDir, { recursive: true, force: true });
}

section('parseBenchmarkFile');

{
  const result = parseBenchmarkFile('/tmp/nonexistent-mais-benchmark-v2.json');
  assertEqual(result, null, '2a: returns null for missing file');
}

{
  const tempFile = path.join(os.tmpdir(), 'mais-v2-invalid.json');
  fs.writeFileSync(tempFile, '{ invalid json', 'utf8');
  const result = parseBenchmarkFile(tempFile);
  assertEqual(result, null, '2b: returns null for invalid JSON');
  fs.unlinkSync(tempFile);
}

{
  const tempFile = path.join(os.tmpdir(), 'mais-v2-valid.json');
  fs.writeFileSync(tempFile, JSON.stringify(mockBenchmark(1, 0.92, 'v2.0.0', 'v2-native', 'mais_back_one')), 'utf8');
  const result = parseBenchmarkFile(tempFile);
  assert(result !== null, '2c: returns parsed benchmark for valid JSON');
  assertEqual(result.metadata.skill_name, 'mais-agent-studiov2', '2d: parses v2 skill name');
  fs.unlinkSync(tempFile);
}

section('detectAgentTier');

assertEqual(detectAgentTier('mais_back_worker_one'), 'emerald', '3a: emerald worker detected');
assertEqual(detectAgentTier('mais_back_one'), 'diamond', '3b: diamond agent detected');
assertEqual(detectAgentTier('mais_qa_master'), 'master', '3c: master agent detected');
assertEqual(detectAgentTier('mais_cto'), 'challenger', '3d: challenger detected');
assertEqual(detectAgentTier('unknown_agent_name'), 'unknown', '3e: unknown name returns unknown');

section('computeGrade');

assertEqual(computeGrade(0.96), 'S+', '4a: 0.96 -> S+');
assertEqual(computeGrade(0.90), 'S', '4b: 0.90 -> S');
assertEqual(computeGrade(0.80), 'A', '4c: 0.80 -> A');
assertEqual(computeGrade(0.70), 'B', '4d: 0.70 -> B');
assertEqual(computeGrade(0.50), 'C', '4e: 0.50 -> C');
assertEqual(computeGrade(0.10), 'D', '4f: 0.10 -> D');

section('buildAgentStats');

{
  const tempDir = makeTempDir();
  writeBenchmark(tempDir, 1, mockBenchmark(1, 0.82, 'v1.2.2', 'v1-import', 'mais_back_one'));
  writeBenchmark(tempDir, 2, mockBenchmark(2, 0.94, 'v2.0.0', 'v2-native', 'mais_back_one'));
  writeRunManifest(tempDir, 1, 'test-1-benchmark-baseline', {
    run_id: 'iteration-1-test-1-benchmark-baseline',
    iteration: 1,
    origin: 'v1-import',
    mode: 'benchmark',
    eval_id: 1,
    eval_name: 'baseline',
    agent_name: 'mais_back_one',
    configurations: ['with_skill'],
    workspace_version: '2.0.0'
  });
  writeRunManifest(tempDir, 2, 'test-1-benchmark-native', {
    run_id: 'iteration-2-test-1-benchmark-native',
    iteration: 2,
    origin: 'v2-native',
    mode: 'benchmark',
    eval_id: 1,
    eval_name: 'native',
    agent_name: 'mais_back_one',
    configurations: ['with_skill'],
    workspace_version: '2.0.0'
  });

  const iterations = parseWorkspaceIterations(tempDir);
  const stats = buildAgentStats(iterations, tempDir);

  assert(Array.isArray(stats) && stats.length === 1, '5a: one agent stat entry produced');
  assertEqual(stats[0].name, 'mais_back_one', '5b: resolves agent via run manifest');
  assertEqual(stats[0].lastOrigin, 'v2-native', '5c: tracks last origin');
  assertEqual(stats[0].lastConfidence, 88, '5d: tracks confidence from latest iteration');

  fs.rmSync(tempDir, { recursive: true, force: true });
}

section('computeModeUsage');

{
  const tempDir = makeTempDir();
  writeBenchmark(tempDir, 1, mockBenchmark(1, 0.9, 'v2.0.0', 'v2-native', 'mais_back_one'));
  writeRunManifest(tempDir, 1, 'test-1-weird-folder-name', {
    run_id: 'run-benchmark',
    iteration: 1,
    origin: 'v2-native',
    mode: 'benchmark',
    eval_id: 1,
    eval_name: 'benchmark run',
    agent_name: 'mais_back_one',
    configurations: ['with_skill'],
    workspace_version: '2.0.0'
  });
  writeRunManifest(tempDir, 1, 'test-2-other-folder', {
    run_id: 'run-create',
    iteration: 1,
    origin: 'v2-native',
    mode: 'create',
    eval_id: 2,
    eval_name: 'create run',
    agent_name: 'mais_front_one',
    configurations: ['with_skill'],
    workspace_version: '2.0.0'
  });
  writeRunManifest(tempDir, 1, 'test-3-another-folder', {
    run_id: 'run-correct',
    iteration: 1,
    origin: 'v2-native',
    mode: 'correct',
    eval_id: 3,
    eval_name: 'correct run',
    agent_name: 'mais_qa_one',
    configurations: ['with_skill'],
    workspace_version: '2.0.0'
  });

  const usage = computeModeUsage(tempDir, parseWorkspaceIterations(tempDir));
  assertEqual(usage.benchmark, 1, '6a: counts benchmark from manifest');
  assertEqual(usage.create, 1, '6b: counts create from manifest');
  assertEqual(usage.correct, 1, '6c: counts correct from manifest');
  assertEqual(usage.migrate, 0, '6d: migrate remains zero');

  fs.rmSync(tempDir, { recursive: true, force: true });
}

section('buildDashboardData');

{
  const tempDir = makeTempDir();
  writeBenchmark(tempDir, 1, mockBenchmark(1, 0.84, 'v1.2.2', 'v1-import', 'mais_back_one'));
  writeBenchmark(tempDir, 2, mockBenchmark(2, 0.93, 'v2.0.0', 'v2-native', 'mais_back_one'));
  writeJson(path.join(tempDir, 'suite_manifest.json'), {
    skill_name: 'mais-agent-studiov2',
    skill_version: 'v2.0.0',
    contract_version: '2.0.0',
    baseline_origin: 'v1-import',
    imported_iterations: [1],
    native_start_iteration: 2,
    auto_defense_bank: 'references/auto-defense-tasks.json'
  });
  writeJson(path.join(tempDir, 'evals', 'evals.json'), {
    skill_name: 'mais-agent-studiov2',
    evals: [{ id: 1, agent_name: 'mais_back_one', prompt: 'Benchmark mais_back_one' }]
  });
  writeRunManifest(tempDir, 1, 'test-1-benchmark-baseline', {
    run_id: 'iteration-1-baseline',
    iteration: 1,
    origin: 'v1-import',
    mode: 'benchmark',
    eval_id: 1,
    eval_name: 'baseline',
    agent_name: 'mais_back_one',
    configurations: ['with_skill'],
    workspace_version: '2.0.0'
  });
  writeRunManifest(tempDir, 2, 'test-1-benchmark-native', {
    run_id: 'iteration-2-native',
    iteration: 2,
    origin: 'v2-native',
    mode: 'benchmark',
    eval_id: 1,
    eval_name: 'native',
    agent_name: 'mais_back_one',
    configurations: ['with_skill'],
    workspace_version: '2.0.0'
  });

  const data = buildDashboardData(tempDir);
  assertEqual(data.skillName, 'mais-agent-studiov2', '7a: keeps v2 skill name');
  assertEqual(data.currentVersion, 'v2.0.0', '7b: current version comes from workspace identity');
  assertEqual(data.totalIterations, 2, '7c: totalIterations is 2');
  assertEqual(data.originStats.imported, 1, '7d: imported iteration count tracked');
  assertEqual(data.originStats.native, 1, '7e: native iteration count tracked');
  assertEqual(data.meanConfidence, 80, '7f: mean confidence is rounded mean');

  fs.rmSync(tempDir, { recursive: true, force: true });
}

if (hasRecordedIterations(WORKSPACE_DIR)) {
  const data = buildDashboardData(WORKSPACE_DIR);
  assert(data.totalIterations >= 1, '7-INT-a: real v2 workspace has iterations');
  assert(typeof data.globalPassRate === 'number', '7-INT-b: real v2 workspace computes global pass rate');
}

section('generateDashboardHTML');

{
  const html = generateDashboardHTML({
    skillName: 'mais-agent-studiov2',
    currentVersion: 'v2.0.0',
    totalIterations: 2,
    totalEvals: 2,
    agents: [{
      name: 'mais_back_one',
      tier: 'diamond',
      evalCount: 2,
      passRateHistory: [0.84, 0.93],
      lastPassRate: 0.93,
      lastGrade: 'S',
      iterationsEvaluated: [1, 2],
      lastOrigin: 'v2-native',
      lastConfidence: 88
    }],
    iterations: [{
      iteration: 2,
      skillName: 'mais-agent-studiov2',
      skillVersion: 'v2.0.0',
      runs: [{
        eval_id: 1,
        configuration: 'with_skill_v2.0.0',
        result: { pass_rate: 0.93, tokens: 64000, time_seconds: 240 }
      }],
      runManifests: new Map([['1', { agent_name: 'mais_back_one' }]]),
      origin: 'v2-native',
      confidence: { score: 88 }
    }],
    modeUsage: { benchmark: 2, create: 1, correct: 1, migrate: 0 },
    globalPassRate: 0.885,
    originStats: { imported: 1, native: 1, unknown: 0 },
    meanConfidence: 80,
    generatedAt: '2026-03-13T00:00:00Z'
  });

  assert(typeof html === 'string' && html.length > 0, '8a: generates non-empty HTML');
  assert(html.includes('mais-agent-studiov2'), '8b: includes v2 skill name');
  assert(html.includes('Imported/Native'), '8c: includes imported/native hero metric');
  assert(html.includes('Mean Confidence'), '8d: includes mean confidence hero metric');
  assert(html.includes('v2-native'), '8e: includes origin pill');
  assert(html.includes('conf 88'), '8f: includes confidence pill');
  assert(html.includes('Generated by mais-agent-studiov2'), '8g: footer identifies v2');
}

section('parseArgs and autoDetectWorkspace');

{
  const parsed = parseArgs(['--workspace', '/tmp/ws', '--output', '/tmp/out.html']);
  assertEqual(parsed.workspace, path.resolve('/tmp/ws'), '9a: parseArgs resolves workspace');
  assertEqual(parsed.output, path.resolve('/tmp/out.html'), '9b: parseArgs resolves output');
}

{
  const tempDir = makeTempDir();
  fs.mkdirSync(path.join(tempDir, '.claude', 'skills', 'mais-agent-studio-workspacev2'), { recursive: true });
  const detected = autoDetectWorkspace(tempDir);
  assertEqual(detected, path.join(tempDir, '.claude', 'skills', 'mais-agent-studio-workspacev2'),
    '9c: autoDetectWorkspace prefers workspacev2 only');
  fs.rmSync(tempDir, { recursive: true, force: true });
}

process.stdout.write('\n=== DASHBOARD TEST RESULTS ===\n');
process.stdout.write(`Total: ${total} | Passed: ${passed} | Failed: ${failed}\n`);

if (failed > 0) {
  process.exit(1);
}

process.stdout.write('All tests passed.\n');
