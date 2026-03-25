'use strict';
/**
 * Genera report comparativo SIN MCP vs CON MCP
 * Guarda JSON + texto legible
 */
const fs = require('fs');
const path = require('path');
const { runWithoutMcp } = require('./without-mcp');
const { runWithMcp } = require('./with-mcp');

const REPORTS_DIR = path.join(__dirname, 'reports');

/**
 * Compute comparison delta between a without-mcp result and a with-mcp result.
 *
 * @param {object} without - without-mcp scenario result
 * @param {object} with_ - with-mcp scenario result
 * @returns {object}
 */
function buildComparison(without, with_) {
  const tool_calls_saved = without.tool_calls - with_.tool_calls;
  const tool_calls_reduction_pct = Math.round((tool_calls_saved / without.tool_calls) * 100);
  const latency_delta_ms = with_.latency_ms - without.latency_ms;

  return {
    id: without.id,
    name: without.name,
    without_mcp: {
      tool_calls: without.tool_calls,
      latency_ms: without.latency_ms,
      data_points: without.data_points
    },
    with_mcp: {
      tool_calls: with_.tool_calls,
      latency_ms: with_.latency_ms,
      data_points: with_.data_points,
      success: with_.success
    },
    delta: {
      tool_calls_saved,
      tool_calls_reduction_pct,
      latency_delta_ms,
      regression: tool_calls_saved < 0
    }
  };
}

/**
 * Assign a letter grade based on tool calls reduction percentage.
 *
 * @param {number} reductionPct
 * @returns {string}
 */
function assignGrade(reductionPct) {
  if (reductionPct >= 50) {
    return 'S';
  }
  if (reductionPct >= 30) {
    return 'A';
  }
  if (reductionPct >= 10) {
    return 'B';
  }
  return 'C';
}

async function generateReport() {
  process.stdout.write('[BENCHMARK] Starting comparison...\n');

  const withoutResults = await runWithoutMcp();
  process.stdout.write('[BENCHMARK] Without-MCP baseline captured\n');

  const withResults = await runWithMcp();
  process.stdout.write('[BENCHMARK] With-MCP results captured\n');

  // Compute delta por scenario
  const comparisons = withoutResults
    .map(function buildEach(without) {
      const with_ = withResults.find(function findMatch(r) {
        return r.id === without.id;
      });
      if (!with_) {
        return null;
      }
      return buildComparison(without, with_);
    })
    .filter(Boolean);

  // Summary
  const totalWithout = comparisons.reduce(function sumWithout(s, c) {
    return s + c.without_mcp.tool_calls;
  }, 0);
  const totalWith = comparisons.reduce(function sumWith(s, c) {
    return s + c.with_mcp.tool_calls;
  }, 0);
  const totalSaved = totalWithout - totalWith;
  const totalReduction = Math.round((totalSaved / totalWithout) * 100);
  const regressions = comparisons.filter(function isRegression(c) {
    return c.delta.regression;
  }).length;

  const report = {
    generated: new Date().toISOString(),
    summary: {
      scenarios: comparisons.length,
      total_tool_calls_without: totalWithout,
      total_tool_calls_with: totalWith,
      tool_calls_saved: totalSaved,
      tool_calls_reduction_pct: totalReduction,
      regressions,
      grade: assignGrade(totalReduction)
    },
    comparisons
  };

  // Guardar
  if (!fs.existsSync(REPORTS_DIR)) {
    fs.mkdirSync(REPORTS_DIR, { recursive: true });
  }
  const dateStamp = new Date().toISOString().split('T')[0];
  const reportPath = path.join(REPORTS_DIR, 'benchmark-' + dateStamp + '.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  process.stdout.write('\n[BENCHMARK REPORT]\n');
  process.stdout.write('Scenarios: ' + report.summary.scenarios + '\n');
  process.stdout.write('Tool calls SIN MCP: ' + report.summary.total_tool_calls_without + '\n');
  process.stdout.write('Tool calls CON MCP: ' + report.summary.total_tool_calls_with + '\n');
  process.stdout.write('Saved: ' + report.summary.tool_calls_saved + ' (' + report.summary.tool_calls_reduction_pct + '%)\n');
  process.stdout.write('Grade: ' + report.summary.grade + '\n');
  process.stdout.write('Regressions: ' + report.summary.regressions + '\n');
  process.stdout.write('Report: ' + reportPath + '\n');

  return report;
}

module.exports = { generateReport };

if (require.main === module) {
  generateReport().then(function onDone(r) {
    process.stdout.write('Done. Grade: ' + r.summary.grade + '\n');
    process.exit(r.summary.regressions > 0 ? 1 : 0);
  }).catch(function onError(e) {
    process.stderr.write('BENCHMARK FAILED: ' + e.message + '\n');
    process.exit(1);
  });
}
