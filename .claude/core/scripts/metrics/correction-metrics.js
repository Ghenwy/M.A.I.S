#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MAIS+ Framework - Correction Metrics
 *
 * Calculates and reports self-correction system metrics.
 *
 * Usage:
 *   node correction-metrics.js
 *   node correction-metrics.js --report
 *   node correction-metrics.js --export json
 *   node correction-metrics.js --period weekly
 *
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../..');
const EXECUTOR_MEMORY_PATH = path.join(PROJECT_ROOT, '.claude/Framework/commands/mais_executor/executor_memory.json');
const METRICS_DIR = path.join(PROJECT_ROOT, '.claude/Framework/metrics/self_correction');
const METRICS_SCHEMA_PATH = path.join(PROJECT_ROOT, '.claude/templates/shared/metrics_schema.json');

// Parse args
const args = process.argv.slice(2);
const showReport = args.includes('--report');
const exportFormat = args[args.indexOf('--export') + 1];
const period = args[args.indexOf('--period') + 1] || 'daily';
const verbose = args.includes('--verbose');

// Ensure metrics directory exists
if (!fs.existsSync(METRICS_DIR)) {
  fs.mkdirSync(METRICS_DIR, { recursive: true });
}

/**
 * @owner mais_tech_excell
 * Load JSON safely
 */
function loadJson(filePath, defaultContent = {}) {
  return readJson(filePath, defaultContent);
}

/**
 * @owner mais_tech_excell
 * Calculate metrics from session history
 */
function calculateMetrics(sessions) {
  if (!sessions || sessions.length === 0) {
    return {
      total_sessions: 0,
      correction_success_rate: 0,
      first_iteration_fix_rate: 0,
      avg_iterations: 0,
      escalation_rate: 0,
      regression_rate: 0,
      avg_time_to_correction_ms: 0
    };
  }

  const totalSessions = sessions.length;
  const successfulSessions = sessions.filter(s => s.status === 'COMPLETED').length;
  const escalatedSessions = sessions.filter(s => s.escalation_triggered).length;
  const regressions = sessions.filter(s => s.regression_occurred).length;
  const firstIterationFixes = sessions.filter(s => s.first_iteration_fix).length;

  const totalIterations = sessions.reduce((sum, s) => sum + (s.iterations_count || 0), 0);
  const totalTime = sessions.reduce((sum, s) => sum + (s.total_time_ms || 0), 0);
  const totalErrorsBefore = sessions.reduce((sum, s) => sum + (s.errors_before || 0), 0);
  const totalErrorsAfter = sessions.reduce((sum, s) => sum + (s.errors_after || 0), 0);
  const correctionsCount = sessions.filter(s => s.corrections_applied > 0).length;

  return {
    total_sessions: totalSessions,
    successful_sessions: successfulSessions,
    correction_success_rate: totalErrorsBefore > 0
      ? (totalErrorsBefore - totalErrorsAfter) / totalErrorsBefore
      : 0,
    first_iteration_fix_rate: correctionsCount > 0
      ? firstIterationFixes / correctionsCount
      : 0,
    avg_iterations: successfulSessions > 0
      ? totalIterations / successfulSessions
      : 0,
    escalation_rate: totalSessions > 0
      ? escalatedSessions / totalSessions
      : 0,
    regression_rate: correctionsCount > 0
      ? regressions / correctionsCount
      : 0,
    avg_time_to_correction_ms: correctionsCount > 0
      ? totalTime / correctionsCount
      : 0,
    p50_time_ms: calculatePercentile(sessions.map(s => s.total_time_ms || 0), 50),
    p95_time_ms: calculatePercentile(sessions.map(s => s.total_time_ms || 0), 95)
  };
}

/**
 * @owner mais_tech_excell
 * Calculate percentile
 */
function calculatePercentile(values, percentile) {
  if (values.length === 0) return 0;
  const sorted = values.filter(v => v > 0).sort((a, b) => a - b);
  if (sorted.length === 0) return 0;
  const index = Math.ceil(sorted.length * percentile / 100) - 1;
  return sorted[Math.max(0, index)] || 0;
}

/**
 * @owner mais_tech_excell
 * Load targets from schema
 */
function loadTargets() {
  const schema = loadJson(METRICS_SCHEMA_PATH, {});
  return schema.targets || {
    correction_success_rate: { target: 0.80 },
    first_iteration_fix_rate: { target: 0.60 },
    average_iterations: { target: 3 },
    escalation_rate: { target: 0.15 },
    regression_rate: { target: 0.05 },
    time_to_correction: { target: 30000 }
  };
}

/**
 * @owner mais_tech_excell
 * Check if metric passes target
 */
function checkTarget(metricName, value, targets) {
  const target = targets[metricName];
  if (!target) return { pass: null, target: null };

  const targetValue = target.target;
  const comparison = target.comparison || 'greater_than';

  let pass;
  if (comparison === 'less_than') {
    pass = value <= targetValue;
  } else {
    pass = value >= targetValue;
  }

  return { pass, target: targetValue, comparison };
}

/**
 * @owner mais_tech_excell
 * Generate ASCII dashboard
 */
function generateDashboard(metrics, targets) {
  const lines = [];
  lines.push('+============================================================================+');
  lines.push('|                    SELF-CORRECTION METRICS DASHBOARD                       |');
  lines.push('+============================================================================+');
  lines.push('|                                                                            |');
  lines.push(`|  Period: ${period.padEnd(25)}              Sessions: ${String(metrics.total_sessions).padEnd(10)}|`);
  lines.push('|                                                                            |');

  // Metrics
  const metricsDisplay = [
    { name: 'Correction Success Rate', value: (metrics.correction_success_rate * 100).toFixed(1) + '%', target: '80%', key: 'correction_success_rate' },
    { name: 'First-Iteration Fix Rate', value: (metrics.first_iteration_fix_rate * 100).toFixed(1) + '%', target: '60%', key: 'first_iteration_fix_rate' },
    { name: 'Average Iterations', value: metrics.avg_iterations.toFixed(1), target: '<3', key: 'average_iterations' },
    { name: 'Escalation Rate', value: (metrics.escalation_rate * 100).toFixed(1) + '%', target: '<15%', key: 'escalation_rate' },
    { name: 'Regression Rate', value: (metrics.regression_rate * 100).toFixed(1) + '%', target: '<5%', key: 'regression_rate' },
    { name: 'Time to Correction', value: (metrics.avg_time_to_correction_ms / 1000).toFixed(1) + 's', target: '<30s', key: 'time_to_correction' }
  ];

  for (const m of metricsDisplay) {
    const check = checkTarget(m.key,
      m.key === 'average_iterations' || m.key === 'time_to_correction'
        ? parseFloat(m.value)
        : parseFloat(m.value) / 100,
      targets);
    const status = check.pass === null ? '----' : (check.pass ? 'PASS' : 'FAIL');
    const statusColor = status === 'PASS' ? '\x1b[32m' : (status === 'FAIL' ? '\x1b[31m' : '');
    const reset = '\x1b[0m';

    lines.push(`|  ${m.name.padEnd(25)} ${m.value.padEnd(8)} [${statusColor}${status}${reset}] Target: ${m.target.padEnd(8)}|`);
  }

  lines.push('|                                                                            |');
  lines.push('+============================================================================+');

  return lines.join('\n');
}

/**
 * @owner mais_tech_excell
 * Save metrics to file
 */
function saveMetrics(metrics) {
  const timestamp = new Date().toISOString();
  const filename = `metrics_${period}_${timestamp.split('T')[0]}.json`;
  const filepath = path.join(METRICS_DIR, filename);

  const data = {
    timestamp,
    period,
    metrics,
    targets: loadTargets()
  };

  fs.writeFileSync(filepath, JSON.stringify(data, null, 2));
  console.log(`Metrics saved to: ${filepath}`);
}

/**
 * @owner mais_tech_excell
 * Export metrics
 */
function exportMetrics(metrics, format) {
  if (format === 'json') {
    console.log(JSON.stringify(metrics, null, 2));
  } else if (format === 'csv') {
    console.log('metric,value,target');
    const targets = loadTargets();
    for (const [key, value] of Object.entries(metrics)) {
      const target = targets[key]?.target || '';
      console.log(`${key},${value},${target}`);
    }
  }
}

/**
 * @owner mais_tech_excell
 * Main function
 */
function run() {
  console.log('=== MAIS+ Correction Metrics ===\n');

  // Load memory
  const memory = loadJson(EXECUTOR_MEMORY_PATH, { session_history: [] });
  const sessions = memory.session_history || [];

  // Calculate metrics
  const metrics = calculateMetrics(sessions);
  const targets = loadTargets();

  // Output
  if (exportFormat) {
    exportMetrics(metrics, exportFormat);
  } else if (showReport) {
    console.log(generateDashboard(metrics, targets));
  } else {
    console.log('Metrics Summary:');
    console.log(`  Total Sessions: ${metrics.total_sessions}`);
    console.log(`  Correction Success Rate: ${(metrics.correction_success_rate * 100).toFixed(1)}%`);
    console.log(`  First-Iteration Fix Rate: ${(metrics.first_iteration_fix_rate * 100).toFixed(1)}%`);
    console.log(`  Average Iterations: ${metrics.avg_iterations.toFixed(1)}`);
    console.log(`  Escalation Rate: ${(metrics.escalation_rate * 100).toFixed(1)}%`);
    console.log(`  Regression Rate: ${(metrics.regression_rate * 100).toFixed(1)}%`);
    console.log(`  Avg Time to Correction: ${(metrics.avg_time_to_correction_ms / 1000).toFixed(1)}s`);
    console.log('\nUse --report for dashboard view, --export json for JSON output.');
  }

  // Save metrics
  saveMetrics(metrics);
}

// Run
if (require.main === module) {
  try {
    run();
  } catch (error) {
    console.error('[ERROR]', error.message);
    process.exit(1);
  }
}
