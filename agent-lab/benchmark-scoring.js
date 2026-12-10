/**
 * Pure scoring helpers for the real benchmark (no I/O).
 *
 * A harness failure (claude binary missing, not signed in, timeout, non-zero
 * exit, empty output) is NOT an agent result: the row is marked DOC_ONLY, it
 * gets no task score and it reports no missed patterns, so nothing downstream
 * can "fix" the agent for something the agent never did.
 */

export const HARNESS_ERROR_PREFIX = 'HARNESS_UNAVAILABLE';
const TASK_WEIGHT = 0.6;
const DOC_WEIGHT = 0.4;
const MAX_DETAIL_CHARS = 200;

/**
 * Turn a spawnSync result into the harness contract.
 *
 * @param {{error?: {code?: string, message?: string}, status?: number|null, stdout?: string, stderr?: string}} spawnResult
 * @param {number} elapsedMs - Wall time of the run.
 * @param {number} timeoutMs - Timeout the run was given.
 * @returns {{output: string, elapsed_ms: number, exit_code: number, error: string|null}}
 */
export function classifyHarnessResult(spawnResult, elapsedMs, timeoutMs) {
  const stdout = spawnResult.stdout || '';
  const stderr = (spawnResult.stderr || '').trim();

  if (spawnResult.error) {
    const timedOut = spawnResult.error.code === 'ETIMEDOUT';
    const reason = timedOut ? `timed out after ${timeoutMs}ms` : spawnResult.error.message;
    const exitCode = spawnResult.status ?? 1;
    return failedRun(elapsedMs, exitCode, reason);
  }

  const exitCode = spawnResult.status ?? 0;
  if (exitCode !== 0) {
    const detailSource = stderr || stdout.trim();
    const detail = detailSource.slice(0, MAX_DETAIL_CHARS);
    const reason = detail
      ? `claude exited with status ${exitCode}: ${detail}`
      : `claude exited with status ${exitCode}`;
    return failedRun(elapsedMs, exitCode, reason);
  }

  if (stdout.trim() === '') {
    return failedRun(elapsedMs, exitCode, 'claude returned empty output');
  }

  return { output: stdout, elapsed_ms: elapsedMs, exit_code: exitCode, error: stderr || null };
}

function failedRun(elapsedMs, exitCode, reason) {
  return {
    output: '',
    elapsed_ms: elapsedMs,
    exit_code: exitCode,
    error: `${HARNESS_ERROR_PREFIX}: ${reason}`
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
    task_evidence: {
      patterns_hit: evalResult.patterns_hit,
      patterns_missed: evalResult.patterns_missed,
      anti_found: evalResult.anti_found,
      evidence: evalResult.evidence,
      elapsed_ms: elapsedMs
    }
  };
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
