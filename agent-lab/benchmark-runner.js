#!/usr/bin/env node

/**
 * RSI Pipeline: Benchmark Runner
 * Runs the scenarios of the eligible agents and writes eval-real-benchmark.json.
 *
 * Version 1 scenarios score the text of the answer against word patterns.
 * Version 2 scenarios run the agent in a throwaway sandbox and score what it
 * left behind with executable checks.
 *
 * Usage:
 *   node benchmark-runner.js --agent mais_back_worker_one [--output json]
 *   node benchmark-runner.js --all-eligible [--output json]
 * Options:
 *   --samples <n>        Runs per scenario (1-10, default 1). The score is their mean.
 *   --role <split>       propose | holdout | all (default all).
 *   --agent-file <path>  Measure this agent definition instead of the installed one
 *                        (needs --agent; version 2 scenarios only).
 */

import { readdirSync, readFileSync, existsSync, mkdirSync } from 'fs';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { runSandboxTask, runTask } from './task-harness.js';
import { evaluate } from './output-evaluator.js';
import { readVersionedJsonFile, writeVersionedJsonFile } from './server/versioned-storage.js';
import {
  averageScore,
  buildSampledRow,
  computeGrade,
  findDocScore,
  isHarnessFailure,
  resolveReportMode,
  totalCost
} from './benchmark-scoring.js';
import { scoreChecks } from './check-scoring.js';
import { matchesRole, scenarioVersion, validateScenarioV2, withScenarioDefaults } from './scenario-format.js';
import { createSandbox, disposeSandbox, installChecks, runChecks } from './scenario-sandbox.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Find project root
let projectRoot = __dirname;
while (projectRoot !== '/' && !existsSync(resolve(projectRoot, '.claude'))) {
  projectRoot = dirname(projectRoot);
}

const SCENARIOS_DIR = resolve(__dirname, 'scenarios');
const REPORTS_DIR = resolve(projectRoot, '.claude', 'Framework', 'reports', 'agent-eval');
const V2_SCENARIO_FILE = 'scenario.json';
const MAX_SAMPLES = 10;
const ROLE_CHOICES = ['propose', 'holdout', 'all'];

function detectTier(agentName) {
  if (agentName.includes('_cto')) return 'challenger';
  if (agentName.includes('_master')) return 'master';
  if (agentName.includes('_worker_')) return 'emerald'; // must precede _one/_two check
  if (agentName.includes('_one') || agentName.includes('_two')) return 'diamond';
  return 'unknown';
}

function loadStaticBenchmark() {
  // Static (document) scores come from agent-eval-autopilot. Missing file = not measured.
  const staticBenchmarkPath = resolve(REPORTS_DIR, 'eval-benchmark.json');
  return readVersionedJsonFile(staticBenchmarkPath);
}

function isScenarioFile(fileName) {
  const legacyFile = fileName.startsWith('scenario-') && fileName.endsWith('.json');
  return legacyFile || fileName === V2_SCENARIO_FILE;
}

/** Read one scenario file; null (with a note on stderr) when it cannot be used. */
function loadScenario(fullPath) {
  let scenario;
  try {
    const text = readFileSync(fullPath, 'utf8');
    scenario = JSON.parse(text);
  } catch (error) {
    process.stderr.write(`[SCENARIO:skipped ${fullPath}: ${error.message}]\n`);
    return null;
  }

  if (scenarioVersion(scenario) === 1) {
    // Version 1 files without a task or a target are templates, not scenarios.
    const runnable = scenario.task_prompt && scenario.agent_targets;
    return runnable ? { scenario, scenarioDir: dirname(fullPath) } : null;
  }

  const problems = validateScenarioV2(scenario);
  if (problems.length > 0) {
    process.stderr.write(`[SCENARIO:skipped ${fullPath}: ${problems.join('; ')}]\n`);
    return null;
  }
  return { scenario: withScenarioDefaults(scenario), scenarioDir: dirname(fullPath) };
}

function findScenarios(agentFilter, role) {
  const pairs = [];
  function scanDir(dir) {
    if (!existsSync(dir)) return;
    const items = readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
      const fullPath = join(dir, item.name);
      if (item.isDirectory()) {
        scanDir(fullPath);
        continue;
      }
      if (!isScenarioFile(item.name)) continue;
      const loaded = loadScenario(fullPath);
      if (!loaded || !matchesRole(loaded.scenario, role)) continue;
      for (const agentName of loaded.scenario.agent_targets) {
        if (!agentFilter || agentFilter === agentName) pairs.push({ ...loaded, agentName });
      }
    }
  }
  scanDir(SCENARIOS_DIR);
  return pairs;
}

function parseArgs() {
  const args = process.argv.slice(2);
  const get = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : null; };
  return {
    agent: get('--agent'),
    allEligible: args.includes('--all-eligible'),
    outputFormat: get('--output') || 'text',
    samples: get('--samples') ?? '1',
    role: get('--role') ?? 'all',
    agentFile: get('--agent-file')
  };
}

/** Validate the options; returns the problems found (empty when they are usable). */
function optionProblems(opts) {
  const problems = [];
  if (!opts.agent && !opts.allEligible) problems.push('give --agent <name> or --all-eligible');
  const samples = Number(opts.samples);
  const validSamples = Number.isInteger(samples) && samples >= 1 && samples <= MAX_SAMPLES;
  if (!validSamples) problems.push(`--samples must be an integer from 1 to ${MAX_SAMPLES}`);
  if (!ROLE_CHOICES.includes(opts.role)) problems.push(`--role must be one of: ${ROLE_CHOICES.join(', ')}`);
  if (opts.agentFile && !opts.agent) problems.push('--agent-file needs --agent');
  if (opts.agentFile && !existsSync(resolve(opts.agentFile))) problems.push(`--agent-file not found: ${opts.agentFile}`);
  return problems;
}

function runLegacySample(pair) {
  const taskResult = runTask(pair.agentName, pair.scenario.task_prompt);
  const evalResult = isHarnessFailure(taskResult) ? null : evaluate(taskResult.output, pair.scenario);
  return { taskResult, evalResult };
}

function runSandboxSample(pair, agentFilePath) {
  const { scenario, scenarioDir, agentName } = pair;
  const sandboxDir = createSandbox({ scenarioDir, scenario, agentName, agentFilePath });
  try {
    const taskResult = runSandboxTask({
      agentName,
      taskPrompt: scenario.task_prompt,
      sandboxDir,
      timeoutMs: scenario.limits.timeout_ms
    });
    if (isHarnessFailure(taskResult)) return { taskResult, evalResult: null };
    installChecks(sandboxDir, scenarioDir, scenario);
    const checkResults = runChecks(sandboxDir, scenario.checks);
    const evalResult = scoreChecks(checkResults);
    return { taskResult, evalResult };
  } finally {
    disposeSandbox(sandboxDir);
  }
}

function runSamples(pair, sampleCount, agentFileOverride) {
  const installedAgentFile = resolve(projectRoot, '.claude', 'agents', `${pair.agentName}.md`);
  const agentFilePath = agentFileOverride ? resolve(agentFileOverride) : installedAgentFile;
  const sandboxed = scenarioVersion(pair.scenario) === 2;
  const samples = [];
  for (let index = 0; index < sampleCount; index += 1) {
    const sample = sandboxed ? runSandboxSample(pair, agentFilePath) : runLegacySample(pair);
    samples.push(sample);
    // The remaining samples would fail the same way: do not spend them.
    if (isHarnessFailure(sample.taskResult)) break;
  }
  return samples;
}

function addAgentAverages(rows) {
  const agentNames = [...new Set(rows.map((row) => row.agent))];
  for (const agentName of agentNames) {
    const agentRows = rows.filter((row) => row.agent === agentName);
    const combinedScores = agentRows.map((row) => row.combined);
    const avg = averageScore(combinedScores);
    agentRows.forEach((row) => { row.avg_score = avg; row.avg_grade = computeGrade(avg); });
  }
}

async function main() {
  const opts = parseArgs();
  const problems = optionProblems(opts);
  if (problems.length > 0) {
    process.stderr.write(`${problems.join('\n')}\n`);
    process.stderr.write('Usage: node benchmark-runner.js [--agent <name> | --all-eligible] [--samples <n>] [--role propose|holdout|all] [--agent-file <path>] [--output json]\n');
    process.exit(1);
  }

  const pairs = findScenarios(opts.agent || null, opts.role);
  if (pairs.length === 0) {
    process.stderr.write(`No scenarios found${opts.agent ? ` for ${opts.agent}` : ''}\n`);
    process.exit(1);
  }

  if (!existsSync(REPORTS_DIR)) mkdirSync(REPORTS_DIR, { recursive: true });

  const sampleCount = Number(opts.samples);
  const results = { generated: new Date().toISOString(), mode: 'DOC_ONLY', samples_per_scenario: sampleCount, agents: [] };
  const staticBenchmark = loadStaticBenchmark();

  for (const pair of pairs) {
    const { scenario, agentName } = pair;
    process.stderr.write(`[TASK:${agentName}]\n`);
    const samples = runSamples(pair, sampleCount, opts.agentFile);
    const docScore = findDocScore(staticBenchmark, agentName);
    const tier = detectTier(agentName);
    const row = buildSampledRow({ agentName, tier, scenario, samples, docScore });
    results.agents.push(row);

    if (row.mode === 'REAL') {
      process.stderr.write(`[TASK:${agentName}:done score=${row.combined}]\n`);
    } else {
      process.stderr.write(`[TASK:${agentName}:not-run ${row.harness_error}]\n`);
    }
  }

  addAgentAverages(results.agents);
  results.mode = resolveReportMode(results.agents);
  const rowCosts = results.agents.map((row) => row.cost_usd);
  results.total_cost_usd = totalCost(rowCosts);

  const reportPath = resolve(REPORTS_DIR, 'eval-real-benchmark.json');
  writeVersionedJsonFile(reportPath, results, {
    schema: 'eval-real-benchmark.v1',
    producer: 'benchmark-runner'
  });

  if (opts.outputFormat === 'json') {
    process.stdout.write(JSON.stringify(results, null, 2) + '\n');
  } else {
    process.stdout.write(`Benchmark complete: ${results.agents.length} agent(s)\nReport: ${reportPath}\n`);
  }
  process.exit(0);
}

main().catch(err => { process.stderr.write(`Fatal: ${err.message}\n`); process.exit(1); });
