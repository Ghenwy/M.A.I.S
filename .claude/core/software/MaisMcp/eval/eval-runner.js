'use strict';
/**
 * Eval loop hibrido: JS metrics + LLM analysis
 * Modos: --mode=quick (solo JS) | --mode=full (JS + LLM analysis)
 */
const fs = require('fs');
const path = require('path');
const { collectMetrics } = require('./eval-metrics');
const { applyImprovements } = require('./eval-improver');

const HISTORY_PATH = path.join(__dirname, 'eval-history.json');

/**
 * Load eval history from disk, returning an empty array on any error.
 *
 * @returns {object[]}
 */
function loadHistory() {
  try {
    const raw = fs.readFileSync(HISTORY_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (_err) {
    return [];
  }
}

/**
 * Persist eval history to disk.
 *
 * @param {object[]} history
 */
function saveHistory(history) {
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(history, null, 2));
}

/**
 * Compute a numeric score (0-100) from collected metrics.
 * 60% weight on tool_calls_reduction, 40% weight on success_rate.
 *
 * @param {object} metrics
 * @returns {number}
 */
function computeScore(metrics) {
  const reductionScore = Math.min(100, metrics.overall.tool_calls_reduction_pct);
  const successScore = metrics.overall.success_rate;
  return Math.round(reductionScore * 0.6 + successScore * 0.4);
}

/**
 * Run the eval loop.
 *
 * @param {{ mode: string }} options
 * @returns {Promise<{ score: number, metrics: object, entry: object }>}
 */
async function runEval(options) {
  const mode = options.mode || 'quick';
  const history = loadHistory();

  process.stdout.write('[EVAL] Mode: ' + mode + '\n');

  // OBSERVE: collect metrics
  process.stdout.write('[EVAL] Phase: OBSERVE\n');
  const metrics = await collectMetrics();
  process.stdout.write('[EVAL] Overall reduction: ' + metrics.overall.tool_calls_reduction_pct + '%\n');
  process.stdout.write('[EVAL] Success rate: ' + metrics.overall.success_rate + '%\n');

  // ANALYZE: compute score JS-based
  const score = computeScore(metrics);
  process.stdout.write('[EVAL] Score: ' + score + '/100\n');

  const entry = {
    date: metrics.timestamp,
    score,
    metrics: metrics.overall,
    improvements: []
  };

  // EVALUATE (LLM) solo en modo full -- no disponible en modo quick
  if (mode === 'full') {
    process.stdout.write('[EVAL] Phase: EVALUATE (LLM-driven) -- requires manual review\n');
    process.stdout.write('[EVAL] Prompt template: eval/eval-prompts/analyze-quality.txt\n');
    process.stdout.write('[EVAL] LLM analysis: deferred to manual or CI invocation\n');
  }

  // Historia
  history.push(entry);
  saveHistory(history);

  process.stdout.write('[EVAL] History entries: ' + history.length + '\n');
  process.stdout.write('[EVAL] Report saved to eval-history.json\n');

  return { score, metrics, entry };
}

module.exports = { runEval, computeScore };

if (require.main === module) {
  const mode = process.argv.includes('--mode=full') ? 'full' : 'quick';
  runEval({ mode }).then(function onDone(r) {
    process.stdout.write('[EVAL DONE] Score: ' + r.score + '\n');
    process.exit(r.score >= 50 ? 0 : 1);
  }).catch(function onError(e) {
    process.stderr.write('[EVAL FAILED] ' + e.message + '\n');
    process.exit(1);
  });
}
