#!/usr/bin/env node
/**
 * RSI Diagnostician - Infrastructure Adapter
 *
 * Reads eval-benchmark.json + agent .md files, calls domain functions,
 * writes rsi-diagnosis.json.
 *
 * CLI: --agent mais_X | --all-eligible (filters by grade B/C/D/CR)
 *
 * @version 1.0.0
 * @created 2026-03-10
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { readVersionedJsonFile, writeVersionedJsonFile } = require('../shared/versioned-persistence');

// --- Project root ---
let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;

const domain = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-domain'));

const REPORTS_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'reports', 'agent-eval');
const BENCHMARK_PATH = path.join(REPORTS_DIR, 'eval-benchmark.json');
const DIAGNOSIS_PATH = path.join(REPORTS_DIR, 'rsi-diagnosis.json');

const ELIGIBLE_GRADES = ['B', 'C', 'D', 'CR'];

// --- Helpers ---

function readJson(filePath, fallback) {
  try {
    return readVersionedJsonFile(filePath, fallback);
  } catch (e) {
    return fallback !== undefined ? fallback : null;
  }
}

function writeJson(filePath, data) {
  writeVersionedJsonFile(filePath, data, {
    schema: 'rsi-diagnosis.v1',
    producer: 'rsi-diagnostician'
  });
}

function nowIso() {
  return new Date().toISOString();
}

// --- Core logic ---

function loadBenchmark() {
  const benchmark = readJson(BENCHMARK_PATH, null);
  if (!benchmark || (!benchmark.scores && !benchmark.agents)) {
    return { error: 'RSI-DIAG-001', message: 'eval-benchmark.json not found or missing scores/agents' };
  }
  // Normalize: benchmark may use 'agents' or 'scores' key
  if (!benchmark.scores && benchmark.agents) {
    benchmark.scores = benchmark.agents;
  }
  return benchmark;
}

function diagnoseAgent(agentScore) {
  var gaps = domain.computeGapAnalysis(agentScore);
  var ranked = domain.rankGapsBySeverity(gaps);
  var urgency = domain.classifyUrgency(agentScore.grade);
  var reflection = domain.generateReflection(
    { grade: agentScore.grade, gaps: ranked },
    { name: agentScore.agent }
  );

  return {
    agent: agentScore.agent,
    grade: agentScore.grade,
    total: agentScore.total,
    urgency: urgency,
    gaps: ranked,
    reflection: reflection,
    timestamp: nowIso()
  };
}

function runDiagnosis(options) {
  var benchmark = loadBenchmark();
  if (benchmark.error) return benchmark;

  var scores = benchmark.scores || [];
  var targetAgent = options.agent || null;
  var allEligible = options.allEligible || false;

  var candidates = [];
  if (targetAgent) {
    candidates = scores.filter(function(s) { return s.agent === targetAgent; });
    if (candidates.length === 0) {
      return { error: 'RSI-DIAG-002', message: 'Agent not found: ' + targetAgent };
    }
  } else if (allEligible) {
    candidates = scores.filter(function(s) { return ELIGIBLE_GRADES.indexOf(s.grade) >= 0; });
  } else {
    return { error: 'RSI-DIAG-003', message: 'Specify --agent or --all-eligible' };
  }

  var diagnoses = candidates.map(diagnoseAgent);

  var result = {
    generated: nowIso(),
    total_diagnosed: diagnoses.length,
    diagnoses: diagnoses
  };

  writeJson(DIAGNOSIS_PATH, result);
  return result;
}

// --- CLI ---

if (require.main === module) {
  var args = process.argv.slice(2);
  var agentIdx = args.indexOf('--agent');
  var agent = agentIdx >= 0 ? args[agentIdx + 1] : null;
  var allEligible = args.indexOf('--all-eligible') >= 0;

  var result = runDiagnosis({ agent: agent, allEligible: allEligible });
  console.log(JSON.stringify(result, null, 2));

  if (result.error) process.exit(1);
}

module.exports = { runDiagnosis, diagnoseAgent, loadBenchmark };
