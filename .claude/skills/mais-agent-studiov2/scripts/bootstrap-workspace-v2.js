#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const { CONTRACT, SKILL_DIR, WORKSPACE_DIR } = require('../runtime/studio-contract');
const { computeConfidence } = require('../runtime/confidence-scoring');

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function readJson(filePath, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (_error) {
    return fallback;
  }
}

function writeJson(filePath, data) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function copyDir(src, dest) {
  if (!fs.existsSync(src) || fs.existsSync(dest)) return;
  fs.cpSync(src, dest, { recursive: true });
}

function detectModeFromDirName(dirName) {
  const parts = dirName.split('-');
  return parts.length >= 3 ? parts[2] : 'benchmark';
}

function detectAgentName(prompt) {
  const match = String(prompt || '').match(/\bmais_[a-z_]+\b/);
  return match ? match[0] : 'unknown';
}

function extractWithSkillScore(runSummary) {
  if (!runSummary || typeof runSummary !== 'object') return null;
  for (const [key, value] of Object.entries(runSummary)) {
    if (!key.startsWith('with_skill')) continue;
    if (value && value.pass_rate && typeof value.pass_rate.mean === 'number') {
      return value.pass_rate.mean;
    }
  }
  return null;
}

function buildRunManifest(iteration, testDirName, metadata) {
  const configurations = fs.readdirSync(path.join(WORKSPACE_DIR, 'iteration-' + iteration, testDirName), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name);
  return {
    run_id: 'iteration-' + iteration + '-' + testDirName,
    iteration,
    origin: 'v1-import',
    mode: detectModeFromDirName(testDirName),
    eval_id: metadata.eval_id || null,
    eval_name: metadata.eval_name || testDirName,
    agent_name: detectAgentName(metadata.prompt),
    configurations,
    workspace_version: CONTRACT.version
  };
}

function enrichBenchmark(iterationDirName) {
  const benchmarkPath = path.join(WORKSPACE_DIR, iterationDirName, 'benchmark.json');
  const benchmark = readJson(benchmarkPath, null);
  if (!benchmark) return;
  const currentScore = extractWithSkillScore(benchmark.run_summary);

  benchmark.origin = 'v1-import';
  benchmark.contract_version = CONTRACT.version;
  benchmark.learning_events = benchmark.learning_events || [];
  benchmark.metadata = benchmark.metadata || {};
  benchmark.metadata.imported_into_skill = CONTRACT.skill_name;
  benchmark.metadata.import_origin = 'v1-import';

  const confidence = computeConfidence({
    currentScore: typeof currentScore === 'number' ? Math.round(currentScore * 100) : null,
    previousScore: null,
    deltas: [],
    taskGradings: [],
    validationErrorsCount: 0,
    report: { agent_name: CONTRACT.skill_name, tasks: benchmark.runs || [], contract_version: CONTRACT.version, confidence: true },
    runManifestPresent: true,
    suiteManifestPresent: true
  });

  benchmark.confidence = confidence;
  benchmark.stability = confidence.factors.stability;
  benchmark.grader_divergence = confidence.factors.grader_divergence;
  writeJson(benchmarkPath, benchmark);
}

function bootstrap() {
  ensureDir(WORKSPACE_DIR);
  const suiteManifest = {
    skill_name: CONTRACT.skill_name,
    skill_version: 'v' + CONTRACT.version,
    contract_version: CONTRACT.version,
    baseline_origin: 'v1-import',
    imported_iterations: [],
    native_start_iteration: null,
    auto_defense_bank: CONTRACT.learning_loop.auto_defense_bank
  };

  const entries = fs.readdirSync(WORKSPACE_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory() || !/^iteration-\d+$/.test(entry.name)) continue;
    const iteration = parseInt(entry.name.split('-')[1], 10);
    suiteManifest.imported_iterations.push(iteration);
    enrichBenchmark(entry.name);

    const iterDir = path.join(WORKSPACE_DIR, entry.name);
    const iterEntries = fs.readdirSync(iterDir, { withFileTypes: true });
    for (const iterEntry of iterEntries) {
      if (!iterEntry.isDirectory() || !iterEntry.name.startsWith('test-')) continue;
      const metaPath = path.join(iterDir, iterEntry.name, 'eval_metadata.json');
      const metadata = readJson(metaPath, {});
      const runManifest = buildRunManifest(iteration, iterEntry.name, metadata);
      writeJson(path.join(iterDir, iterEntry.name, 'run_manifest.json'), runManifest);
    }
  }

  suiteManifest.imported_iterations.sort((a, b) => a - b);
  suiteManifest.native_start_iteration = (suiteManifest.imported_iterations[suiteManifest.imported_iterations.length - 1] || 0) + 1;
  writeJson(path.join(WORKSPACE_DIR, 'suite_manifest.json'), suiteManifest);

  const evalsPath = path.join(WORKSPACE_DIR, 'evals', 'evals.json');
  const evals = readJson(evalsPath, { evals: [] });
  evals.skill_name = CONTRACT.skill_name;
  evals.skill_version = 'v' + CONTRACT.version;
  writeJson(evalsPath, evals);

  copyDir(path.join(WORKSPACE_DIR, 'skill-snapshot'), path.join(WORKSPACE_DIR, 'skill-snapshot-v1-import'));
  copyDir(SKILL_DIR, path.join(WORKSPACE_DIR, 'skill-snapshot-v2'));
}

bootstrap();
