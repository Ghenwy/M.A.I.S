#!/usr/bin/env node

/**
 * RSI Pipeline: Benchmark Runner
 * Runs real-world tasks against eligible agents.
 * Combines task_score (from output evaluation) with doc_score (from agent profile).
 *
 * Usage:
 *   node benchmark-runner.js --agent mais_back_worker_one [--output json]
 *   node benchmark-runner.js --all-eligible [--output json]
 */

import { readdirSync, readFileSync, existsSync, mkdirSync, writeFileSync } from 'fs';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { runTask } from './task-harness.js';
import { evaluate } from './output-evaluator.js';
import { readVersionedJsonFile, writeVersionedJsonFile } from './server/versioned-storage.js';
import {
  averageScore,
  buildBenchmarkRow,
  computeGrade,
  findDocScore,
  isHarnessFailure,
  resolveReportMode,
  totalCost
} from './benchmark-scoring.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Find project root
let projectRoot = __dirname;
while (projectRoot !== '/' && !existsSync(resolve(projectRoot, '.claude'))) {
  projectRoot = dirname(projectRoot);
}

const SCENARIOS_DIR = resolve(__dirname, 'scenarios');
const REPORTS_DIR = resolve(projectRoot, '.claude', 'Framework', 'reports', 'agent-eval');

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

function findScenarios(filter = null) {
  const pairs = [];
  function scanDir(dir) {
    if (!existsSync(dir)) return;
    const items = readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
      const fullPath = join(dir, item.name);
      if (item.isDirectory()) {
        scanDir(fullPath);
      } else if (item.name.startsWith('scenario-') && item.name.endsWith('.json')) {
        try {
          const scenario = JSON.parse(readFileSync(fullPath, 'utf8'));
          if (scenario.task_prompt && scenario.agent_targets) {
            for (const agentName of scenario.agent_targets) {
              if (!filter || filter === agentName) pairs.push({ scenario, agentName });
            }
          }
        } catch { /* skip invalid */ }
      }
    }
  }
  scanDir(SCENARIOS_DIR);
  return pairs;
}

function parseArgs() {
  const args = process.argv.slice(2);
  const get = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : null; };
  return { agent: get('--agent'), allEligible: args.includes('--all-eligible'), outputFormat: get('--output') || 'text' };
}

async function main() {
  const opts = parseArgs();
  if (!opts.agent && !opts.allEligible) {
    process.stderr.write('Usage: node benchmark-runner.js [--agent <name> | --all-eligible] [--output json]\n');
    process.exit(1);
  }

  const pairs = findScenarios(opts.agent || null);
  if (pairs.length === 0) {
    process.stderr.write(`No scenarios found${opts.agent ? ` for ${opts.agent}` : ''}\n`);
    process.exit(1);
  }

  if (!existsSync(REPORTS_DIR)) mkdirSync(REPORTS_DIR, { recursive: true });

  const results = { generated: new Date().toISOString(), mode: 'DOC_ONLY', agents: [] };
  const staticBenchmark = loadStaticBenchmark();
  const agentScores = {};

  for (const { scenario, agentName } of pairs) {
    process.stderr.write(`[TASK:${agentName}]\n`);
    const taskResult = runTask(agentName, scenario.task_prompt);
    const harnessFailed = isHarnessFailure(taskResult);
    const evalResult = harnessFailed ? null : evaluate(taskResult.output, scenario);
    const docScore = findDocScore(staticBenchmark, agentName);
    const tier = detectTier(agentName);
    const row = buildBenchmarkRow({ agentName, tier, taskResult, evalResult, docScore });

    if (!agentScores[agentName]) agentScores[agentName] = [];
    agentScores[agentName].push(row.combined);
    results.agents.push(row);

    if (harnessFailed) {
      process.stderr.write(`[TASK:${agentName}:not-run ${taskResult.error}]\n`);
    } else {
      process.stderr.write(`[TASK:${agentName}:done score=${row.combined}]\n`);
    }
  }

  // Average per agent over the rows that have a score
  for (const agentName of Object.keys(agentScores)) {
    const avg = averageScore(agentScores[agentName]);
    const agentRows = results.agents.filter((row) => row.agent === agentName);
    agentRows.forEach((row) => { row.avg_score = avg; row.avg_grade = computeGrade(avg); });
  }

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
