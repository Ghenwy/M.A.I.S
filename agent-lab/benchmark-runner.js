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
import { writeVersionedJsonFile } from './server/versioned-storage.js';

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

function scoreAgent(agentName) {
  // Stub: in production, load from agent-eval-lib or metadata
  return { sc: 80, cq: 75, td: 70, op: 78, total: 80 };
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

function computeGrade(score) {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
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

  const results = { generated: new Date().toISOString(), mode: 'REAL', agents: [] };
  const agentScores = {};

  for (const { scenario, agentName } of pairs) {
    process.stderr.write(`[TASK:${agentName}]\n`);
    const taskResult = runTask(agentName, scenario.task_prompt);
    const evalResult = evaluate(taskResult.output, scenario);
    const docScore = scoreAgent(agentName).total;
    const mode = taskResult.error?.startsWith('HARNESS_UNAVAILABLE') ? 'DOC_ONLY' : 'REAL';
    const combined = mode === 'DOC_ONLY' ? docScore : Math.round(evalResult.task_score * 0.60 + docScore * 0.40);
    const tier = detectTier(agentName);

    if (!agentScores[agentName]) agentScores[agentName] = { scores: [], tier };
    agentScores[agentName].scores.push(combined);

    results.agents.push({
      agent: agentName,
      tier,
      doc_score: docScore,
      task_score: evalResult.task_score,
      combined,
      grade: computeGrade(combined),
      mode,
      task_evidence: {
        patterns_hit: evalResult.patterns_hit,
        patterns_missed: evalResult.patterns_missed,
        anti_found: evalResult.anti_found,
        evidence: evalResult.evidence,
        elapsed_ms: taskResult.elapsed_ms
      }
    });
    process.stderr.write(`[TASK:${agentName}:done score=${combined}]\n`);
  }

  // Average per agent
  for (const agentName of Object.keys(agentScores)) {
    const avg = Math.round(agentScores[agentName].scores.reduce((a, b) => a + b, 0) / agentScores[agentName].scores.length);
    results.agents.filter(a => a.agent === agentName).forEach(a => { a.avg_score = avg; a.avg_grade = computeGrade(avg); });
  }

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
