/**
 * Comparison of two benchmark reports of the same agent: one run with the
 * installed definition and one with a baseline definition (pure, no I/O).
 *
 * The bench is useful for the RSI only if it ranks definitions: a definition
 * that adds nothing must score clearly lower than the installed one, by more
 * than the noise between samples, and the installed one must still have room
 * to improve. acceptBench() states that test with fixed thresholds.
 */

/** Checks on the agent's final message: format, not task work. */
export const REPORT_CHECK_PREFIX = 'report-';
export const MIN_SAMPLES = 3;
export const MIN_MEAN_DELTA = 15;
export const MIN_TASK_ONLY_DELTA = 10;
export const NOISE_FACTOR = 2;
const PERFECT_SCORE = 100;
const BASELINE_BODY = 'Do the task you are given.';
const FRONTMATTER_PATTERN = /^---\r?\n[\s\S]*?\r?\n---\r?\n/;

/**
 * The baseline definition: the same frontmatter (name, tools, model) with a
 * one-line body, so only the instructions differ.
 *
 * @param {string} definitionText Installed agent definition.
 * @returns {string}
 */
export function minimalDefinition(definitionText) {
  const match = definitionText.match(FRONTMATTER_PATTERN);
  if (!match) throw new Error('the agent definition has no frontmatter');
  return `${match[0]}\n${BASELINE_BODY}\n`;
}

function roundOne(value) {
  return Math.round(value * 10) / 10;
}

/**
 * Weighted pass rate (0-100) over the checks a filter keeps.
 *
 * @param {Array<{id: string, weight: number, passed: number}>} checkPasses
 * @param {number} sampleCount
 * @param {(id: string) => boolean} keep
 * @returns {number|null} null when no check is kept or there were no samples.
 */
export function weightedPassRate(checkPasses, sampleCount, keep) {
  const kept = checkPasses.filter((check) => keep(check.id));
  const totalWeight = kept.reduce((acc, check) => acc + check.weight, 0);
  if (totalWeight === 0 || sampleCount === 0) return null;
  const passedWeight = kept.reduce((acc, check) => acc + check.weight * (check.passed / sampleCount), 0);
  return roundOne((passedWeight / totalWeight) * 100);
}

function isTaskCheck(id) {
  return !id.startsWith(REPORT_CHECK_PREFIX);
}

function keepAll() {
  return true;
}

function rowKey(row) {
  return `${row.agent}::${row.scenario_id}`;
}

function rowNumbers(row) {
  const sampleCount = row.sample_scores?.length ?? 0;
  const checkPasses = row.check_passes ?? [];
  return {
    mean: weightedPassRate(checkPasses, sampleCount, keepAll),
    task_only: weightedPassRate(checkPasses, sampleCount, isTaskCheck),
    spread: row.task_score_spread ?? null,
    samples: sampleCount,
  };
}

function checkRates(agentRow, baselineRow) {
  const agentSamples = agentRow.sample_scores.length;
  const baselineSamples = baselineRow.sample_scores.length;
  const baselineById = new Map(baselineRow.check_passes.map((check) => [check.id, check]));
  return agentRow.check_passes.map((check) => {
    const baselineCheck = baselineById.get(check.id);
    const baselinePassed = baselineCheck ? baselineCheck.passed : 0;
    return {
      id: check.id,
      weight: check.weight,
      agent_rate: roundOne(check.passed / agentSamples),
      baseline_rate: roundOne(baselinePassed / baselineSamples),
    };
  });
}

function isComparable(row) {
  return row.mode === 'REAL' && Array.isArray(row.check_passes) && row.sample_scores.length > 0;
}

/**
 * Pair the rows of both reports by agent and scenario.
 *
 * @param {{agents: object[]}} agentReport Run with the installed definition.
 * @param {{agents: object[]}} baselineReport Run with the baseline definition.
 * @returns {{scenarios: object[], unmatched: string[]}}
 */
export function compareReports(agentReport, baselineReport) {
  const baselineRows = new Map(baselineReport.agents.map((row) => [rowKey(row), row]));
  const scenarios = [];
  const unmatched = [];
  for (const agentRow of agentReport.agents) {
    const key = rowKey(agentRow);
    const baselineRow = baselineRows.get(key);
    const comparable = baselineRow && isComparable(agentRow) && isComparable(baselineRow);
    if (!comparable) {
      unmatched.push(key);
      continue;
    }
    const agentNumbers = rowNumbers(agentRow);
    const baselineNumbers = rowNumbers(baselineRow);
    scenarios.push({
      agent: agentRow.agent,
      scenario_id: agentRow.scenario_id,
      agent_run: agentNumbers,
      baseline_run: baselineNumbers,
      delta: roundOne(agentNumbers.mean - baselineNumbers.mean),
      task_only_delta: roundOne(agentNumbers.task_only - baselineNumbers.task_only),
      checks: checkRates(agentRow, baselineRow),
    });
  }
  return { scenarios, unmatched };
}

function mean(values) {
  const sum = values.reduce((acc, value) => acc + value, 0);
  return roundOne(sum / values.length);
}

/**
 * The acceptance test of the bench.
 *
 * @param {{scenarios: object[], unmatched: string[]}} comparison
 * @returns {{passed: boolean, mean_delta: number|null, task_only_delta: number|null, noise: number|null, scenarios_below_100: number, failures: string[]}}
 */
export function acceptBench(comparison) {
  const { scenarios, unmatched } = comparison;
  const failures = [];
  if (scenarios.length === 0) {
    return { passed: false, mean_delta: null, task_only_delta: null, noise: null, scenarios_below_100: 0, failures: ['no scenario ran in both reports'] };
  }
  if (unmatched.length > 0) failures.push(`rows missing or not run in one of the reports: ${unmatched.join(', ')}`);

  const sampleCounts = scenarios.flatMap((item) => [item.agent_run.samples, item.baseline_run.samples]);
  const fewestSamples = Math.min(...sampleCounts);
  if (fewestSamples < MIN_SAMPLES) failures.push(`each row needs at least ${MIN_SAMPLES} samples, the fewest was ${fewestSamples}`);

  const meanDelta = mean(scenarios.map((item) => item.delta));
  if (meanDelta < MIN_MEAN_DELTA) failures.push(`mean delta ${meanDelta} is under ${MIN_MEAN_DELTA}`);

  const taskOnlyDeltas = scenarios.map((item) => item.task_only_delta).filter((value) => typeof value === 'number');
  const taskOnlyDelta = taskOnlyDeltas.length > 0 ? mean(taskOnlyDeltas) : null;
  const taskOnlyShort = taskOnlyDelta === null || taskOnlyDelta < MIN_TASK_ONLY_DELTA;
  if (taskOnlyShort) failures.push(`delta without report checks ${taskOnlyDelta} is under ${MIN_TASK_ONLY_DELTA}`);

  const spreads = scenarios.flatMap((item) => [item.agent_run.spread, item.baseline_run.spread]);
  const noise = Math.max(...spreads.map((spread) => spread ?? 0));
  if (meanDelta <= NOISE_FACTOR * noise) failures.push(`mean delta ${meanDelta} is not above ${NOISE_FACTOR} x the widest sample spread (${noise})`);

  const belowPerfect = scenarios.filter((item) => item.agent_run.mean < PERFECT_SCORE).length;
  if (belowPerfect === 0) failures.push('the installed definition scores 100 everywhere: nothing left to improve');

  return { passed: failures.length === 0, mean_delta: meanDelta, task_only_delta: taskOnlyDelta, noise, scenarios_below_100: belowPerfect, failures };
}
