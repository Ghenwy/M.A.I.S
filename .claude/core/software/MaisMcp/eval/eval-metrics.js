'use strict';
/**
 * Metricas deterministas (sin LLM) para el eval loop
 */
const { runWithoutMcp } = require('../benchmark/without-mcp');
const { runWithMcp } = require('../benchmark/with-mcp');

/**
 * Collect metrics by running both benchmark modes and computing per-tool efficiency.
 *
 * @returns {Promise<object>}
 */
async function collectMetrics() {
  const withoutResults = await runWithoutMcp();
  const withResults = await runWithMcp();

  const metrics = {
    timestamp: new Date().toISOString(),
    tool_efficiency: {},
    overall: { tool_calls_reduction_pct: 0, success_rate: 0 }
  };

  let totalWithout = 0;
  let totalWith = 0;
  let successCount = 0;

  for (const result of withResults) {
    const without = withoutResults.find(function findMatch(r) {
      return r.id === result.id;
    });

    if (!without) {
      continue;
    }

    const reduction = Math.round(((without.tool_calls - result.tool_calls) / without.tool_calls) * 100);

    metrics.tool_efficiency[result.id] = {
      tool_calls_reduction_pct: reduction,
      latency_ms: result.latency_ms,
      success: result.success || false,
      data_points: result.data_points
    };

    totalWithout += without.tool_calls;
    totalWith += result.tool_calls;
    if (result.success) {
      successCount++;
    }
  }

  const totalCount = withResults.length;
  metrics.overall.tool_calls_reduction_pct = totalCount > 0
    ? Math.round(((totalWithout - totalWith) / totalWithout) * 100)
    : 0;
  metrics.overall.success_rate = totalCount > 0
    ? Math.round((successCount / totalCount) * 100)
    : 0;

  return metrics;
}

module.exports = { collectMetrics };
