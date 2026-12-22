/**
 * Pure scoring helpers for the real benchmark (no I/O).
 *
 * A harness failure (claude binary missing, not signed in, timeout, an error
 * result, empty output) is NOT an agent result: the row is marked DOC_ONLY, it
 * gets no task score and it reports no missed patterns, so nothing downstream
 * can "fix" the agent for something the agent never did.
 */

import { summarizeSamples } from './check-scoring.js';

export const HARNESS_ERROR_PREFIX = 'HARNESS_UNAVAILABLE';
export const UNKNOWN_TIER = 'unknown';
const TASK_WEIGHT = 0.6;
const DOC_WEIGHT = 0.4;
// Enough of each final message to see why a report check failed, small enough
// to keep a report of 10 scenarios x 3 samples readable.
export const REPORT_EXCERPT_CHARS = 4000;

/**
 * Turn a claude-runner outcome into the harness contract.
 *
 * @param {{ok: boolean, output: string, failure: string|null, exit_code: number, elapsed_ms: number, cost_usd: number|null, num_turns: number|null}} run
 * @returns {{output: string, elapsed_ms: number, exit_code: number, error: string|null, cost_usd: number|null, num_turns: number|null}}
 */
export function toHarnessResult(run) {
  const error = run.ok ? null : `${HARNESS_ERROR_PREFIX}: ${run.failure}`;
  return {
    output: run.ok ? run.output : '',
    elapsed_ms: run.elapsed_ms,
    exit_code: run.exit_code,
    error,
    cost_usd: run.cost_usd ?? null,
    num_turns: run.num_turns ?? null
  };
}

/**
 * Harness result for a run that could not even be attempted.
 *
 * @param {string} reason
 * @param {number} exitCode
 * @returns {{output: string, elapsed_ms: number, exit_code: number, error: string, cost_usd: null, num_turns: null}}
 */
export function harnessUnavailable(reason, exitCode) {
  return {
    output: '',
    elapsed_ms: 0,
    exit_code: exitCode,
    error: `${HARNESS_ERROR_PREFIX}: ${reason}`,
    cost_usd: null,
    num_turns: null
  };
}

/**
 * @param {{error?: string|null}} taskResult
 * @returns {boolean} True when the task never produced an agent answer.
 */
export function isHarnessFailure(taskResult) {
  const error = taskResult?.error;
  return typeof error === 'string' && error.startsWith(HARNESS_ERROR_PREFIX);
}

/**
 * Static (document) score of an agent, taken from eval-benchmark.json.
 *
 * The file lists the agents under `agents` (current autopilot) or `scores` (older reports).
 *
 * @param {{agents?: Array<{agent: string, total: number}>, scores?: Array<{agent: string, total: number}>}|null} staticBenchmark
 * @param {string} agentName
 * @returns {number|null} The static total, or null when it was never measured.
 */
export function findDocScore(staticBenchmark, agentName) {
  const scores = staticBenchmark?.agents ?? staticBenchmark?.scores;
  if (!Array.isArray(scores)) return null;
  const entry = scores.find((score) => score.agent === agentName);
  const total = entry?.total;
  return typeof total === 'number' ? total : null;
}

/**
 * Tier of an agent as the agent index (.claude/core/index/agents.json) records it.
 *
 * The tier is a property of the agent definition, so it is read from the index and never
 * guessed from the agent name.
 *
 * @param {{agents?: Array<{name: string, tier?: string}>}|null} agentIndex
 * @param {string} agentName
 * @returns {string} The indexed tier, or UNKNOWN_TIER when the agent is not in the index.
 */
export function findAgentTier(agentIndex, agentName) {
  const entries = agentIndex?.agents;
  if (!Array.isArray(entries)) return UNKNOWN_TIER;
  const entry = entries.find((candidate) => candidate.name === agentName);
  const tier = entry?.tier;
  return typeof tier === 'string' && tier.length > 0 ? tier : UNKNOWN_TIER;
}

export function computeGrade(score) {
  if (typeof score !== 'number') return null;
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

function combineScores(taskScore, docScore) {
  if (docScore === null) return taskScore;
  const weighted = taskScore * TASK_WEIGHT + docScore * DOC_WEIGHT;
  return Math.round(weighted);
}

/**
 * Build one row of eval-real-benchmark.json.
 *
 * @param {{agentName: string, tier: string, taskResult: object, evalResult: object|null, docScore: number|null}} input
 *   evalResult is the output-evaluator result; it is ignored when the harness failed.
 * @returns {object} Row with mode REAL (agent answered) or DOC_ONLY (harness failed).
 */
export function buildBenchmarkRow({ agentName, tier, taskResult, evalResult, docScore }) {
  const elapsedMs = taskResult.elapsed_ms;

  if (isHarnessFailure(taskResult)) {
    return {
      agent: agentName,
      tier,
      doc_score: docScore,
      task_score: null,
      combined: docScore,
      grade: computeGrade(docScore),
      mode: 'DOC_ONLY',
      harness_error: taskResult.error,
      cost_usd: taskResult.cost_usd ?? null,
      num_turns: taskResult.num_turns ?? null,
      task_evidence: {
        patterns_hit: [],
        patterns_missed: [],
        anti_found: [],
        evidence: `[NOT RUN] ${taskResult.error}`,
        elapsed_ms: elapsedMs
      }
    };
  }

  const combined = combineScores(evalResult.task_score, docScore);
  return {
    agent: agentName,
    tier,
    doc_score: docScore,
    task_score: evalResult.task_score,
    combined,
    grade: computeGrade(combined),
    mode: 'REAL',
    cost_usd: taskResult.cost_usd ?? null,
    num_turns: taskResult.num_turns ?? null,
    task_evidence: {
      patterns_hit: evalResult.patterns_hit,
      patterns_missed: evalResult.patterns_missed,
      anti_found: evalResult.anti_found,
      evidence: evalResult.evidence,
      elapsed_ms: elapsedMs
    }
  };
}

function weakestSample(samples) {
  const byScore = [...samples].sort((a, b) => a.evalResult.task_score - b.evalResult.task_score);
  return byScore[0];
}

/**
 * How many samples passed each check, so two runs can be compared check by check.
 *
 * @param {Array<{id: string, weight?: number}>} checks
 * @param {Array<{evalResult: {patterns_hit: string[]}}>} samples
 * @returns {Array<{id: string, weight: number, passed: number}>}
 */
export function countCheckPasses(checks, samples) {
  return checks.map((check) => {
    const passingSamples = samples.filter((sample) => sample.evalResult.patterns_hit.includes(check.id));
    return { id: check.id, weight: check.weight ?? 1, passed: passingSamples.length };
  });
}

/**
 * Build one report row from the samples of one agent on one scenario.
 *
 * The task score is the mean of the samples and the evidence shown is the one
 * of the weakest sample. agent_reports keeps the start of each sample's final
 * message, in sample order, so a failed report check can be read afterwards. If any sample could not run, the whole row is not run:
 * a mean over fewer samples than asked for would not be comparable.
 *
 * @param {{agentName: string, tier: string, scenario: {id: string, role?: string, version?: number}, samples: Array<{taskResult: object, evalResult: object|null}>, docScore: number|null}} input
 * @returns {object} Row of eval-real-benchmark.json.
 */
export function buildSampledRow({ agentName, tier, scenario, samples, docScore }) {
  const sampleCosts = samples.map((sample) => sample.taskResult.cost_usd ?? null);
  const scenarioFields = {
    scenario_id: scenario.id,
    role: scenario.role ?? 'propose',
    scoring: scenario.version === 2 ? 'checks' : 'patterns',
    cost_usd: totalCost(sampleCosts),
  };

  const failedSample = samples.find((sample) => isHarnessFailure(sample.taskResult));
  if (failedSample) {
    const notRunRow = buildBenchmarkRow({ agentName, tier, taskResult: failedSample.taskResult, evalResult: null, docScore });
    return { ...notRunRow, ...scenarioFields, sample_scores: [], task_score_spread: null };
  }

  const sampleScores = samples.map((sample) => sample.evalResult.task_score);
  const checkPasses = countCheckPasses(scenario.checks ?? [], samples);
  const summary = summarizeSamples(sampleScores);
  const weakest = weakestSample(samples);
  const meanEval = { ...weakest.evalResult, task_score: summary.mean };
  const row = buildBenchmarkRow({ agentName, tier, taskResult: weakest.taskResult, evalResult: meanEval, docScore });
  const agentReports = samples.map((sample) => sample.taskResult.output.slice(0, REPORT_EXCERPT_CHARS));
  return { ...row, ...scenarioFields, sample_scores: sampleScores, task_score_spread: summary.spread, check_passes: checkPasses, agent_reports: agentReports };
}

/**
 * Report-level mode: REAL only when every row ran for real.
 *
 * @param {Array<{mode: string}>} rows
 * @returns {'REAL'|'DOC_ONLY'|'MIXED'}
 */
export function resolveReportMode(rows) {
  const realCount = rows.filter((row) => row.mode === 'REAL').length;
  if (realCount === rows.length && realCount > 0) return 'REAL';
  if (realCount === 0) return 'DOC_ONLY';
  return 'MIXED';
}

/**
 * Average of the numeric values; null when there is none.
 *
 * @param {Array<number|null>} values
 * @returns {number|null}
 */
export function averageScore(values) {
  const numeric = values.filter((value) => typeof value === 'number');
  if (numeric.length === 0) return null;
  const sum = numeric.reduce((acc, value) => acc + value, 0);
  return Math.round(sum / numeric.length);
}

/**
 * Sum of the known costs; null when no row reported one.
 *
 * @param {Array<number|null>} values
 * @returns {number|null}
 */
export function totalCost(values) {
  const numeric = values.filter((value) => typeof value === 'number');
  if (numeric.length === 0) return null;
  return numeric.reduce((acc, value) => acc + value, 0);
}
