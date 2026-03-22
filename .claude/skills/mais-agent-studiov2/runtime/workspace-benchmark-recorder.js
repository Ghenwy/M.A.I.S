'use strict';

const fs = require('fs');
const path = require('path');
const { CONTRACT, WORKSPACE_DIR, PROJECT_ROOT } = require('./studio-contract');

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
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

function nextIterationNumber(workspaceDir) {
  if (!fs.existsSync(workspaceDir)) return 1;
  const iterations = fs.readdirSync(workspaceDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && /^iteration-\d+$/.test(entry.name))
    .map(entry => parseInt(entry.name.split('-')[1], 10))
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  return (iterations[iterations.length - 1] || 0) + 1;
}

function ensureSuiteManifest(workspaceDir) {
  const suitePath = path.join(workspaceDir, 'suite_manifest.json');
  const existing = readJson(suitePath, null);
  if (existing) {
    if (!existing.skill_version) {
      existing.skill_version = 'v' + CONTRACT.version;
      writeJson(suitePath, existing);
    }
    return existing;
  }

  const suiteManifest = {
    skill_name: CONTRACT.skill_name,
    skill_version: 'v' + CONTRACT.version,
    contract_version: CONTRACT.version,
    baseline_origin: 'v1-import',
    imported_iterations: [],
    native_start_iteration: 1,
    auto_defense_bank: CONTRACT.learning_loop.auto_defense_bank
  };
  writeJson(suitePath, suiteManifest);
  return suiteManifest;
}

function deriveMetrics(report) {
  const score = typeof report.final_score === 'number'
    ? report.final_score
    : (typeof report.phase3_score === 'number' ? report.phase3_score : 0);
  const passRate = Math.max(0, Math.min(1, score / 100));
  const durations = Array.isArray(report.tasks)
    ? report.tasks.map(task => task.durationMs).filter(value => typeof value === 'number')
    : [];
  const totalDurationMs = durations.reduce((sum, value) => sum + value, 0);

  return {
    score,
    passRate,
    timeSeconds: Math.round((totalDurationMs / 1000) * 10) / 10,
    tokens: typeof report.token_estimate === 'number' ? report.token_estimate : 0
  };
}

function canonicalReportFilename(agentName, timestamp) {
  const ts = (typeof timestamp === 'string' ? timestamp : new Date().toISOString())
    .replace(/:/g, '-')
    .replace(/\.\d+Z$/, '')
    .replace(/Z$/, '');
  return `${agentName}-${ts}.json`;
}

function writeCanonicalAgentEvalReport(report) {
  const agentName = report.agent_name
    || (report.metadata && report.metadata.agent_name)
    || null;
  if (!agentName || typeof report.final_score !== 'number') return;
  const timestamp = report.generated_at || report.timestamp || new Date().toISOString();
  const dir = path.join(PROJECT_ROOT, '.claude', 'Framework', 'reports', 'agent-eval');
  ensureDir(dir);
  const canonical = Object.assign({}, report, {
    agent_name: agentName,
    agent_tier: report.agent_tier || (report.metadata && report.metadata.tier) || 'unknown',
    domain: report.domain || (report.metadata && report.metadata.domain) || 'unknown',
    generated_at: timestamp,
  });
  writeJson(path.join(dir, canonicalReportFilename(agentName, timestamp)), canonical);
}

function recordWorkspaceBenchmark({ report, workspaceDir = WORKSPACE_DIR, mode = 'benchmark', evalName = 'native benchmark' }) {
  ensureDir(workspaceDir);
  ensureSuiteManifest(workspaceDir);

  const iteration = nextIterationNumber(workspaceDir);
  const iterationDir = path.join(workspaceDir, 'iteration-' + iteration);
  const testDir = path.join(iterationDir, 'test-1-' + mode);
  const outputsDir = path.join(testDir, 'with_skill', 'outputs');
  const metrics = deriveMetrics(report);
  const timestamp = report.generated_at || report.timestamp || new Date().toISOString();
  const configKey = 'with_skill_v' + CONTRACT.version;

  const benchmark = {
    metadata: {
      skill_name: CONTRACT.skill_name,
      skill_version: 'v' + CONTRACT.version,
      timestamp,
      iteration,
      evals_run: [1],
      runs_per_configuration: 1,
      agents_evaluated: {
        '1': report.agent_name || 'unknown'
      }
    },
    origin: 'v2-native',
    contract_version: CONTRACT.version,
    confidence: report.confidence || null,
    stability: report.stability || null,
    grader_divergence: report.grader_divergence || null,
    learning_events: report.learning_events || [],
    runs: [
      {
        eval_id: 1,
        configuration: configKey,
        run_number: 1,
        agent_name: report.agent_name || 'unknown',
        result: {
          pass_rate: metrics.passRate,
          passed: Math.round(metrics.passRate * 100),
          failed: 100 - Math.round(metrics.passRate * 100),
          total: 100,
          time_seconds: metrics.timeSeconds,
          tokens: metrics.tokens
        },
        expectations: []
      }
    ],
    run_summary: {
      [configKey]: {
        pass_rate: { mean: metrics.passRate, stddev: 0, min: metrics.passRate, max: metrics.passRate },
        time_seconds: { mean: metrics.timeSeconds, stddev: 0, min: metrics.timeSeconds, max: metrics.timeSeconds },
        tokens: { mean: metrics.tokens, stddev: 0, min: metrics.tokens, max: metrics.tokens }
      }
    }
  };

  const runManifest = {
    run_id: 'iteration-' + iteration + '-test-1-' + mode,
    iteration,
    origin: 'v2-native',
    mode,
    eval_id: 1,
    eval_name: evalName,
    agent_name: report.agent_name || 'unknown',
    configurations: ['with_skill'],
    workspace_version: CONTRACT.version
  };

  writeJson(path.join(iterationDir, 'benchmark.json'), benchmark);
  writeJson(path.join(testDir, 'run_manifest.json'), runManifest);
  writeJson(path.join(outputsDir, 'benchmark-report.json'), report);
  writeCanonicalAgentEvalReport(report);

  return {
    iteration,
    benchmarkPath: path.join(iterationDir, 'benchmark.json'),
    runManifestPath: path.join(testDir, 'run_manifest.json')
  };
}

module.exports = {
  recordWorkspaceBenchmark,
  nextIterationNumber,
  deriveMetrics,
  ensureSuiteManifest
};
