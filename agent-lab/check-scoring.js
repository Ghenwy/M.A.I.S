/**
 * Scoring of executable checks and of repeated samples (pure, no I/O).
 */

/**
 * @param {Array<{id: string, passed: boolean, weight: number, detail?: string}>} checkResults
 * @returns {{task_score: number, patterns_hit: string[], patterns_missed: string[], anti_found: string[], evidence: string}}
 *   Same shape as the pattern evaluator, so reports and the UI read both alike:
 *   passed check ids are the "hits" and failed check ids are the "misses".
 */
export function scoreChecks(checkResults) {
  const totalWeight = checkResults.reduce((acc, check) => acc + check.weight, 0);
  const passedChecks = checkResults.filter((check) => check.passed);
  const failedChecks = checkResults.filter((check) => !check.passed);
  const passedWeight = passedChecks.reduce((acc, check) => acc + check.weight, 0);
  const ratio = totalWeight > 0 ? passedWeight / totalWeight : 0;
  const failureLines = failedChecks.map((check) => `[FAIL] ${check.id}: ${check.detail || 'check failed'}`);
  const summary = `${passedChecks.length}/${checkResults.length} checks passed`;
  return {
    task_score: Math.round(ratio * 100),
    patterns_hit: passedChecks.map((check) => check.id),
    patterns_missed: failedChecks.map((check) => check.id),
    anti_found: [],
    evidence: [summary, ...failureLines].join('\n'),
  };
}

/**
 * @param {number[]} scores One task score per sample.
 * @returns {{n: number, mean: number, min: number, max: number, spread: number}}
 *   spread is max - min: with a handful of samples it says more than a deviation.
 */
export function summarizeSamples(scores) {
  if (scores.length === 0) {
    throw new Error('summarizeSamples needs at least one score');
  }
  const sum = scores.reduce((acc, score) => acc + score, 0);
  const min = Math.min(...scores);
  const max = Math.max(...scores);
  return {
    n: scores.length,
    mean: Math.round(sum / scores.length),
    min,
    max,
    spread: max - min,
  };
}
