#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MAIS+ Framework - Scheduled Metrics System
 *
 * Sistema de métricas programadas para self-correction.
 * Puede ejecutarse manualmente o configurarse como scheduler.
 *
 * Usage:
 *   node scheduled-metrics.js              # Generar reporte ahora
 *   node scheduled-metrics.js --schedule   # Iniciar scheduler (requiere node-cron)
 *   node scheduled-metrics.js --weekly     # Reporte semanal
 *   node scheduled-metrics.js --alert      # Verificar umbrales y alertar
 *
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const METRICS_DIR = path.join(PROJECT_ROOT, '.claude/Framework/metrics/self_correction');
const EXECUTOR_MEMORY_PATH = path.join(PROJECT_ROOT, '.claude/Framework/commands/mais_executor/executor_memory.json');
const METRICS_SCHEMA_PATH = path.join(PROJECT_ROOT, '.claude/templates/shared/metrics_schema.json');

// Colors
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  dim: '\x1b[2m'
};

// Parse args
const args = process.argv.slice(2);
const runSchedule = args.includes('--schedule');
const runWeekly = args.includes('--weekly');
const runAlert = args.includes('--alert');
const verbose = args.includes('--verbose');

// Ensure metrics directory exists
if (!fs.existsSync(METRICS_DIR)) {
  fs.mkdirSync(METRICS_DIR, { recursive: true });
}

/**
 * @owner mais_tech_excell
 * Load all metrics from JSONL files
 */
function loadMetrics(period = 'daily') {
  const metrics = [];
  const now = new Date();
  const cutoff = period === 'weekly'
    ? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    : new Date(now.getTime() - 24 * 60 * 60 * 1000);

  if (!fs.existsSync(METRICS_DIR)) return metrics;

  const files = fs.readdirSync(METRICS_DIR).filter(f => f.endsWith('.jsonl'));

  for (const file of files) {
    const content = fs.readFileSync(path.join(METRICS_DIR, file), 'utf8');
    const lines = content.trim().split('\n');

    for (const line of lines) {
      try {
        const metric = JSON.parse(line);
        const metricDate = new Date(metric.timestamp);

        if (metricDate >= cutoff) {
          metrics.push(metric);
        }
      } catch (e) {
        // Skip invalid lines
      }
    }
  }

  return metrics;
}

/**
 * @owner mais_tech_excell
 * Calculate aggregate metrics
 */
function calculateAggregateMetrics(metrics) {
  if (metrics.length === 0) {
    return {
      total_sessions: 0,
      correction_success_rate: 0,
      first_iteration_fix_rate: 0,
      avg_iterations: 0,
      escalation_rate: 0,
      regression_rate: 0,
      avg_time_to_correction_ms: 0,
      p50_time_ms: 0,
      p95_time_ms: 0
    };
  }

  const totalSessions = metrics.length;
  const successfulCorrections = metrics.filter(m => m.correction_success_rate >= 0.8).length;
  const firstIterationFixes = metrics.filter(m => m.first_iteration_fix).length;
  const escalatedSessions = metrics.filter(m => m.escalation_triggered).length;
  const regressions = metrics.filter(m => m.regression_occurred).length;
  const sessionsWithCorrections = metrics.filter(m => m.iterations_count > 0).length;

  const totalIterations = metrics.reduce((sum, m) => sum + (m.iterations_count || 0), 0);
  const totalTime = metrics.reduce((sum, m) => sum + (m.time_to_correction_ms || 0), 0);

  const times = metrics.map(m => m.time_to_correction_ms || 0).filter(t => t > 0).sort((a, b) => a - b);

  return {
    total_sessions: totalSessions,
    successful_sessions: metrics.filter(m => m.status === 'COMPLETED').length,
    correction_success_rate: sessionsWithCorrections > 0
      ? metrics.reduce((sum, m) => sum + m.correction_success_rate, 0) / sessionsWithCorrections
      : 0,
    first_iteration_fix_rate: sessionsWithCorrections > 0
      ? firstIterationFixes / sessionsWithCorrections
      : 0,
    avg_iterations: sessionsWithCorrections > 0
      ? totalIterations / sessionsWithCorrections
      : 0,
    escalation_rate: totalSessions > 0
      ? escalatedSessions / totalSessions
      : 0,
    regression_rate: sessionsWithCorrections > 0
      ? regressions / sessionsWithCorrections
      : 0,
    avg_time_to_correction_ms: sessionsWithCorrections > 0
      ? totalTime / sessionsWithCorrections
      : 0,
    p50_time_ms: times.length > 0 ? times[Math.floor(times.length * 0.5)] : 0,
    p95_time_ms: times.length > 0 ? times[Math.floor(times.length * 0.95)] : 0,
    total_errors_before: metrics.reduce((sum, m) => sum + (m.errors_before || 0), 0),
    total_errors_after: metrics.reduce((sum, m) => sum + (m.errors_after || 0), 0),
    total_rollbacks: metrics.reduce((sum, m) => sum + (m.rollback_count || 0), 0)
  };
}

/**
 * @owner mais_tech_excell
 * Load targets from schema
 */
function loadTargets() {
  try {
    const schema = readJson(METRICS_SCHEMA_PATH);
    return schema.targets || {};
  } catch (e) {
    return {
      correction_success_rate: { target: 0.80, description: '>80%' },
      first_iteration_fix_rate: { target: 0.60, description: '>60%' },
      average_iterations: { target: 3, description: '<3', comparison: 'less_than' },
      escalation_rate: { target: 0.15, description: '<15%' },
      regression_rate: { target: 0.05, description: '<5%' },
      time_to_correction: { target: 30000, description: '<30s', comparison: 'less_than' }
    };
  }
}

/**
 * @owner mais_tech_excell
 * Check if metric passes target
 */
function checkTarget(metricName, value, targets) {
  const target = targets[metricName];
  if (!target) return { pass: null, target: null, comparison: 'greater_than' };

  const targetValue = target.target;
  const comparison = target.comparison || 'greater_than';

  let pass;
  if (comparison === 'less_than') {
    pass = value <= targetValue;
  } else {
    pass = value >= targetValue;
  }

  return { pass, target: targetValue, comparison, description: target.description };
}

/**
 * @owner mais_tech_excell
 * Generate ASCII dashboard
 */
function generateDashboard(metrics, targets, period = 'daily') {
  const lines = [];

  lines.push(colors.cyan + '+============================================================================+');
  lines.push('|                    SELF-CORRECTION METRICS DASHBOARD                       |');
  lines.push('+============================================================================+');
  lines.push('|                                                                            |');
  lines.push(`|  Period: ${(period === 'weekly' ? 'Last 7 days' : 'Last 24 hours').padEnd(25)}         Sessions: ${String(metrics.total_sessions).padEnd(10)}|`);
  lines.push('|                                                                            |');

  const metricsDisplay = [
    { name: 'Correction Success Rate', value: (metrics.correction_success_rate * 100).toFixed(1) + '%', target: '>80%', key: 'correction_success_rate' },
    { name: 'First-Iteration Fix Rate', value: (metrics.first_iteration_fix_rate * 100).toFixed(1) + '%', target: '>60%', key: 'first_iteration_fix_rate' },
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

    const statusIcon = check.pass === null ? '[----]' : (check.pass ? `${colors.green}[PASS]${colors.reset}` : `${colors.red}[FAIL]${colors.reset}`);
    const statusPlain = check.pass === null ? '----' : (check.pass ? 'PASS' : 'FAIL');

    lines.push(`|  ${m.name.padEnd(25)} ${m.value.padEnd(10)} ${statusIcon}  Target: ${m.target.padEnd(8)}|`);
  }

  lines.push('|                                                                            |');
  lines.push('+============================================================================+');
  lines.push('|                            ADDITIONAL METRICS                              |');
  lines.push('+============================================================================+');
  lines.push(`|  Total Errors Before:     ${String(metrics.total_errors_before || 0).padEnd(10)}                             |`);
  lines.push(`|  Total Errors After:      ${String(metrics.total_errors_after || 0).padEnd(10)}                             |`);
  lines.push(`|  Total Rollbacks:         ${String(metrics.total_rollbacks || 0).padEnd(10)}                             |`);
  lines.push(`|  P50 Time:                ${String((metrics.p50_time_ms / 1000).toFixed(1) + 's').padEnd(10)}                             |`);
  lines.push(`|  P95 Time:                ${String((metrics.p95_time_ms / 1000).toFixed(1) + 's').padEnd(10)}                             |`);
  lines.push('|                                                                            |');
  lines.push('+============================================================================+' + colors.reset);

  return lines.join('\n');
}

/**
 * @owner mais_tech_excell
 * Check alert thresholds
 */
function checkAlerts(metrics, targets) {
  const alerts = [];

  const checks = [
    { key: 'correction_success_rate', value: metrics.correction_success_rate, threshold: 0.70, comparison: 'below', message: 'Correction success rate below 70%' },
    { key: 'escalation_rate', value: metrics.escalation_rate, threshold: 0.20, comparison: 'above', message: 'Escalation rate above 20%' },
    { key: 'regression_rate', value: metrics.regression_rate, threshold: 0.10, comparison: 'above', message: 'Regression rate above 10%' },
    { key: 'avg_iterations', value: metrics.avg_iterations, threshold: 4, comparison: 'above', message: 'Average iterations above 4' }
  ];

  for (const check of checks) {
    const isAlert = check.comparison === 'below'
      ? check.value < check.threshold
      : check.value > check.threshold;

    if (isAlert) {
      alerts.push({
        metric: check.key,
        value: check.value,
        threshold: check.threshold,
        message: check.message
      });
    }
  }

  return alerts;
}

/**
 * @owner mais_tech_excell
 * Save aggregated metrics
 */
function saveAggregatedMetrics(metrics, period) {
  const timestamp = new Date().toISOString();
  const filename = `aggregate_${period}_${timestamp.split('T')[0]}.json`;
  const filepath = path.join(METRICS_DIR, filename);

  const data = {
    timestamp,
    period,
    metrics,
    targets: loadTargets()
  };

  fs.writeFileSync(filepath, JSON.stringify(data, null, 2));
  console.log(`Saved: ${filepath}`);
}

/**
 * @owner mais_tech_excell
 * Start scheduler (if node-cron available)
 */
function startScheduler() {
  console.log(colors.cyan + '[SCHEDULER] Starting metrics scheduler...' + colors.reset);

  try {
    const cron = require('node-cron');

    // Daily at 00:00
    cron.schedule('0 0 * * *', () => {
      console.log('\n[SCHEDULER] Running daily metrics...');
      const metrics = loadMetrics('daily');
      const aggregate = calculateAggregateMetrics(metrics);
      const targets = loadTargets();
      console.log(generateDashboard(aggregate, targets, 'daily'));
      saveAggregatedMetrics(aggregate, 'daily');
    });

    // Weekly on Monday at 00:05
    cron.schedule('5 0 * * 1', () => {
      console.log('\n[SCHEDULER] Running weekly metrics...');
      const metrics = loadMetrics('weekly');
      const aggregate = calculateAggregateMetrics(metrics);
      const targets = loadTargets();
      console.log(generateDashboard(aggregate, targets, 'weekly'));
      saveAggregatedMetrics(aggregate, 'weekly');
    });

    console.log(colors.green + '[SCHEDULER] Scheduler started successfully' + colors.reset);
    console.log('  - Daily metrics: 00:00');
    console.log('  - Weekly metrics: Monday 00:05');
    console.log('\nPress Ctrl+C to stop...');

  } catch (e) {
    console.log(colors.red + '[ERROR] node-cron not installed' + colors.reset);
    console.log('Install with: npm install node-cron');
    console.log('\nRunning once instead...\n');
    runOnce('daily');
  }
}

/**
 * @owner mais_tech_excell
 * Run once
 */
function runOnce(period = 'daily') {
  const metrics = loadMetrics(period);
  const aggregate = calculateAggregateMetrics(metrics);
  const targets = loadTargets();

  console.log(generateDashboard(aggregate, targets, period));

  if (verbose) {
    console.log('\nRaw metrics count:', metrics.length);
  }

  saveAggregatedMetrics(aggregate, period);

  return aggregate;
}

/**
 * @owner mais_tech_excell
 * Run alerts check
 */
function runAlerts() {
  console.log(colors.yellow + '\n[ALERTS] Checking alert thresholds...\n' + colors.reset);

  const metrics = loadMetrics('daily');
  const aggregate = calculateAggregateMetrics(metrics);
  const alerts = checkAlerts(aggregate, loadTargets());

  if (alerts.length === 0) {
    console.log(colors.green + '[ALERTS] All metrics within acceptable ranges' + colors.reset);
    return [];
  }

  console.log(colors.red + `[ALERTS] ${alerts.length} alert(s) triggered:\n` + colors.reset);

  for (const alert of alerts) {
    const valueDisplay = typeof alert.value === 'number' && alert.value < 1
      ? (alert.value * 100).toFixed(1) + '%'
      : alert.value.toFixed(1);
    const thresholdDisplay = typeof alert.threshold === 'number' && alert.threshold < 1
      ? (alert.threshold * 100) + '%'
      : alert.threshold;

    console.log(`  ${colors.red}[ALERT]${colors.reset} ${alert.message}`);
    console.log(`         Current: ${valueDisplay}, Threshold: ${thresholdDisplay}\n`);
  }

  return alerts;
}

// Main
if (require.main === module) {
  try {
    if (runSchedule) {
      startScheduler();
    } else if (runAlert) {
      const alerts = runAlerts();
      process.exit(alerts.length > 0 ? 1 : 0);
    } else {
      const period = runWeekly ? 'weekly' : 'daily';
      runOnce(period);
    }
  } catch (error) {
    console.error('[ERROR]', error.message);
    process.exit(1);
  }
}

module.exports = {
  loadMetrics,
  calculateAggregateMetrics,
  checkAlerts,
  generateDashboard
};
