#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Framework - Fix Metrics Script
 *
 * Deterministic fix metrics calculation for mais_fixer F6.
 * Calculates fix rates, quality improvements, and success levels.
 *
 * @created 2026-02-20
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');

// Import shared utilities
const { getProjectRoot } = require('../shared/project-root');

// Project root detection (using centralized resolver)
const PROJECT_ROOT = getProjectRoot();

/**
 * @owner mais_tech_one
 * Calculate fix rate percentage
 * @param {number} fixed - Number of fixed findings
 * @param {number} total - Total findings
 * @returns {number} Fix rate percentage
 */
function calculateFixRate(fixed, total) {
  if (total === 0) return 100; // No findings = 100% by default
  return Math.round((fixed / total) * 100);
}

/**
 * @owner mais_tech_one
 * Determine success level from overall rate
 * @param {number} overallRate - Overall fix rate percentage
 * @returns {string} Success level
 */
function determineSuccessLevel(overallRate) {
  if (overallRate >= 95) return 'excellent';
  if (overallRate >= 80) return 'good';
  if (overallRate >= 60) return 'fair';
  return 'poor';
}

/**
 * @owner mais_tech_one
 * Determine remaining risk from counts
 * @param {Object} counts - Severity counts with remaining
 * @returns {string} Risk level
 */
function determineRemainingRisk(counts) {
  if (counts.criticalRemaining > 0) return 'critical';
  if (counts.highRemaining > 0) return 'high';
  if (counts.mediumRemaining > 0) return 'medium';
  if (counts.lowRemaining > 0) return 'low';
  return 'none';
}

/**
 * @owner mais_tech_one
 * Calculate comprehensive fix metrics
 * @param {Object} options - Metrics options
 * @param {Object} [options.severityCounts] - Original severity counts
 * @param {Object} [options.fixesApplied] - Fixes applied by severity
 * @param {Object} [options.fixesRemaining] - Fixes remaining by severity
 * @param {number} [options.filesModified] - Number of files modified
 * @param {number} [options.complexityBefore] - Complexity before fixes
 * @param {number} [options.complexityAfter] - Complexity after fixes
 * @param {number} [options.coverageBefore] - Coverage before fixes
 * @param {number} [options.coverageAfter] - Coverage after fixes
 * @returns {Object} Calculated metrics
 */
function calculateMetrics(options) {
  const {
    severityCounts = { critical: 0, high: 0, medium: 0, low: 0 },
    fixesApplied = { critical: 0, high: 0, medium: 0, low: 0 },
    fixesRemaining = { critical: 0, high: 0, medium: 0, low: 0 },
    filesModified = 0,
    complexityBefore = null,
    complexityAfter = null,
    coverageBefore = null,
    coverageAfter = null
  } = options;

  // Calculate totals
  const totalOriginal = severityCounts.critical + severityCounts.high +
                        severityCounts.medium + severityCounts.low;
  const totalFixed = fixesApplied.critical + fixesApplied.high +
                     fixesApplied.medium + fixesApplied.low;
  const totalRemaining = fixesRemaining.critical + fixesRemaining.high +
                         fixesRemaining.medium + fixesRemaining.low;

  // Calculate rates by severity
  const rates = {
    critical: calculateFixRate(fixesApplied.critical, severityCounts.critical),
    high: calculateFixRate(fixesApplied.high, severityCounts.high),
    medium: calculateFixRate(fixesApplied.medium, severityCounts.medium),
    low: calculateFixRate(fixesApplied.low, severityCounts.low)
  };

  // Calculate overall rate
  const overallRate = calculateFixRate(totalFixed, totalOriginal);

  // Determine success level and risk
  const successLevel = determineSuccessLevel(overallRate);
  const remainingRisk = determineRemainingRisk({
    criticalRemaining: fixesRemaining.critical,
    highRemaining: fixesRemaining.high,
    mediumRemaining: fixesRemaining.medium,
    lowRemaining: fixesRemaining.low
  });

  // Calculate quality improvements
  const quality = {};

  if (complexityBefore !== null && complexityAfter !== null) {
    quality.complexityReduction = complexityBefore - complexityAfter;
    quality.complexityReductionPercent = complexityBefore > 0
      ? Math.round(((complexityBefore - complexityAfter) / complexityBefore) * 100)
      : 0;
  }

  if (coverageBefore !== null && coverageAfter !== null) {
    quality.coverageIncrease = coverageAfter - coverageBefore;
  }

  return {
    success: true,
    rates: {
      critical: rates.critical,
      high: rates.high,
      medium: rates.medium,
      low: rates.low,
      overall: overallRate
    },
    counts: {
      total_original: totalOriginal,
      total_fixed: totalFixed,
      total_remaining: totalRemaining
    },
    by_severity: {
      critical: { fixed: fixesApplied.critical, total: severityCounts.critical, rate: rates.critical },
      high: { fixed: fixesApplied.high, total: severityCounts.high, rate: rates.high },
      medium: { fixed: fixesApplied.medium, total: severityCounts.medium, rate: rates.medium },
      low: { fixed: fixesApplied.low, total: severityCounts.low, rate: rates.low }
    },
    quality: quality,
    assessment: {
      success_level: successLevel,
      remaining_risk: remainingRisk,
      files_modified: filesModified
    },
    calculated_at: new Date().toISOString()
  };
}

/**
 * @owner mais_tech_one
 * Check quality gates
 * @param {Object} metrics - Metrics object from calculateMetrics
 * @returns {Object} Quality gate check results
 */
function checkQualityGates(metrics) {
  const gates = [];

  // Critical: 100% required
  const criticalPass = metrics.rates.critical === 100;
  gates.push({
    name: 'critical_100_percent',
    required: 100,
    actual: metrics.rates.critical,
    pass: criticalPass,
    severity: 'critical'
  });

  // High: >= 90% required
  const highPass = metrics.rates.high >= 90;
  gates.push({
    name: 'high_90_percent',
    required: 90,
    actual: metrics.rates.high,
    pass: highPass,
    severity: 'high'
  });

  // Overall assessment
  const allPassed = gates.every(g => g.pass);

  return {
    success: true,
    passed: allPassed,
    gates: gates,
    summary: allPassed
      ? 'All quality gates passed'
      : 'Some quality gates failed'
  };
}

/**
 * @owner mais_tech_one
 * Generate metrics report
 * @param {Object} options - Report options
 * @param {string} options.fixId - Fix ID
 * @param {string} options.outputPath - Output path for report
 * @param {Object} options.metrics - Metrics data
 * @returns {Object} Generation result
 */
function generateMetricsReport(options) {
  const { fixId, outputPath, metrics } = options;

  const report = {
    metadata: {
      fix_id: fixId,
      generated_at: new Date().toISOString(),
      version: '1.0'
    },
    metrics: metrics,
    quality_gates: checkQualityGates(metrics)
  };

  if (outputPath) {
    const fullPath = path.isAbsolute(outputPath)
      ? outputPath
      : path.join(PROJECT_ROOT, outputPath);

    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(fullPath, JSON.stringify(report, null, 2));

    return {
      success: true,
      report_path: path.relative(PROJECT_ROOT, fullPath).replace(/\\/g, '/'),
      fix_id: fixId
    };
  }

  return {
    success: true,
    report: report,
    fix_id: fixId
  };
}

/**
 * @owner mais_tech_one
 * Prepare auto-reentry for fixer loop (F-022 fix)
 * @param {Object} options - Reentry options
 * @param {string} options.fixId - Current fix ID
 * @param {number} options.loopsCompleted - Loops completed so far
 * @param {number} options.maxLoops - Maximum loops allowed
 * @param {number} options.coverage - Current coverage percentage
 * @param {number} options.targetCoverage - Target coverage (default 80)
 * @param {Object} options.remainingCounts - Remaining findings by severity
 * @returns {Object} Reentry decision and state
 */
function prepareAutoReentry(options) {
  const {
    fixId,
    loopsCompleted = 0,
    maxLoops = 5,
    coverage = 0,
    targetCoverage = 80,
    remainingCounts = { critical: 0, high: 0, medium: 0, low: 0 }
  } = options;

  const openBlockers = remainingCounts.critical + remainingCounts.high;
  const shouldReentry = openBlockers > 0 || coverage < targetCoverage;
  const canReentry = loopsCompleted < maxLoops;

  const decision = {
    fix_id: fixId,
    timestamp: new Date().toISOString(),
    coverage: coverage,
    target_coverage: targetCoverage,
    open_blockers: openBlockers,
    loops_completed: loopsCompleted,
    max_loops: maxLoops,
    should_reentry: shouldReentry && canReentry,
    can_reentry: canReentry,
    reason: null,
    next_command: null
  };

  if (!canReentry) {
    decision.reason = 'MAX_LOOPS_REACHED';
    decision.should_reentry = false;
  } else if (openBlockers > 0) {
    decision.reason = 'BLOCKERS_REMAINING';
    decision.next_command = `/mais_fixer --reentry --fix-id=${fixId}`;
  } else if (coverage < targetCoverage) {
    decision.reason = 'COVERAGE_BELOW_TARGET';
    decision.next_command = `/mais_fixer --reentry --fix-id=${fixId}`;
  } else {
    decision.reason = 'COVERAGE_TARGET_MET';
    decision.should_reentry = false;
  }

  // Write reentry state file
  const statePath = path.join(
    PROJECT_ROOT,
    '.claude/Framework/commands/mais_fixer',
    fixId,
    'reentry_state.json'
  );

  const dir = path.dirname(statePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(statePath, JSON.stringify(decision, null, 2));

  return {
    success: true,
    decision: decision,
    state_path: path.relative(PROJECT_ROOT, statePath).replace(/\\/g, '/')
  };
}

// CLI Interface
function printUsage() {
  console.log(`
MAIS+ Fix Metrics - Deterministic fix metrics calculation

Usage:
  node fix-metrics.js --calculate [options]
  node fix-metrics.js --check-gates --rates <json>
  node fix-metrics.js --report --fix-id <id> [options]
  node fix-metrics.js --auto-reentry --fix-id <id> [options]  # F-022

Commands:
  --calculate      Calculate metrics from counts
  --check-gates    Check quality gates against rates
  --report         Generate full metrics report
  --auto-reentry   Prepare auto-reentry decision (F-022 fix)

Options for --calculate:
  --severity-counts    JSON with {critical, high, medium, low}
  --fixes-applied      JSON with {critical, high, medium, low}
  --fixes-remaining    JSON with {critical, high, medium, low}
  --files-modified     Number of files modified

Options for --report:
  --fix-id             Fix ID for report
  --output-path        Path to write report JSON
  --metrics-json       Pre-calculated metrics as JSON

Options for --auto-reentry:
  --fix-id             Fix ID (required)
  --loops-completed    Number of loops completed (default: 0)
  --max-loops          Maximum loops allowed (default: 5)
  --coverage           Current coverage percentage (default: 0)
  --target-coverage    Target coverage percentage (default: 80)
  --fixes-remaining    JSON with remaining counts by severity

Exit Codes:
  0 - Success
  1 - Error
`);
}

function parseArgs(args) {
  const result = {
    command: null,
    severityCounts: null,
    fixesApplied: null,
    fixesRemaining: null,
    filesModified: 0,
    fixId: null,
    outputPath: null,
    metricsJson: null,
    ratesJson: null,
    output: 'json',
    // Auto-reentry options (F-022)
    loopsCompleted: 0,
    maxLoops: 5,
    coverage: 0,
    targetCoverage: 80
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '--calculate':
        result.command = 'calculate';
        break;
      case '--check-gates':
        result.command = 'check-gates';
        break;
      case '--report':
        result.command = 'report';
        break;
      case '--auto-reentry':
        result.command = 'auto-reentry';
        break;
      case '--severity-counts':
        try {
          result.severityCounts = JSON.parse(args[++i]);
        } catch (e) {
          console.error('[fix-metrics] Failed to parse --severity-counts JSON:', e.message);
        }
        break;
      case '--fixes-applied':
        try {
          result.fixesApplied = JSON.parse(args[++i]);
        } catch (e) {
          console.error('[fix-metrics] Failed to parse --fixes-applied JSON:', e.message);
        }
        break;
      case '--fixes-remaining':
        try {
          result.fixesRemaining = JSON.parse(args[++i]);
        } catch (e) {
          console.error('[fix-metrics] Failed to parse --fixes-remaining JSON:', e.message);
        }
        break;
      case '--files-modified':
        result.filesModified = parseInt(args[++i], 10) || 0;
        break;
      case '--fix-id':
        result.fixId = args[++i];
        break;
      case '--output-path':
        result.outputPath = args[++i];
        break;
      case '--metrics-json':
        try {
          result.metricsJson = JSON.parse(args[++i]);
        } catch (e) {
          console.error('[fix-metrics] Failed to parse --metrics-json JSON:', e.message);
        }
        break;
      case '--rates':
        try {
          result.ratesJson = JSON.parse(args[++i]);
        } catch (e) {
          console.error('[fix-metrics] Failed to parse --rates JSON:', e.message);
        }
        break;
      case '--loops-completed':
        result.loopsCompleted = parseInt(args[++i], 10) || 0;
        break;
      case '--max-loops':
        result.maxLoops = parseInt(args[++i], 10) || 5;
        break;
      case '--coverage':
        result.coverage = parseInt(args[++i], 10) || 0;
        break;
      case '--target-coverage':
        result.targetCoverage = parseInt(args[++i], 10) || 80;
        break;
      case '--output':
        result.output = args[++i];
        break;
      case '--help':
      case '-h':
        result.command = 'help';
        break;
    }
  }

  return result;
}

// Main CLI
if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  let result;

  switch (args.command) {
    case 'help':
      printUsage();
      process.exit(0);

    case 'check-gates':
      if (!args.ratesJson) {
        result = { success: false, error: 'MISSING_RATES', message: '--rates JSON required' };
      } else {
        const metrics = { rates: args.ratesJson };
        result = checkQualityGates(metrics);
      }
      break;

    case 'report':
      if (!args.fixId) {
        result = { success: false, error: 'MISSING_FIX_ID', message: '--fix-id required' };
      } else {
        const metrics = args.metricsJson || calculateMetrics({
          severityCounts: args.severityCounts || {},
          fixesApplied: args.fixesApplied || {},
          fixesRemaining: args.fixesRemaining || {},
          filesModified: args.filesModified
        });
        result = generateMetricsReport({
          fixId: args.fixId,
          outputPath: args.outputPath,
          metrics: metrics
        });
      }
      break;

    case 'auto-reentry':
      // F-022: Auto-reentry until coverage met
      if (!args.fixId) {
        result = { success: false, error: 'MISSING_FIX_ID', message: '--fix-id required for auto-reentry' };
      } else {
        result = prepareAutoReentry({
          fixId: args.fixId,
          loopsCompleted: args.loopsCompleted,
          maxLoops: args.maxLoops,
          coverage: args.coverage,
          targetCoverage: args.targetCoverage,
          remainingCounts: args.fixesRemaining || { critical: 0, high: 0, medium: 0, low: 0 }
        });
      }
      break;

    case 'calculate':
    default:
      result = calculateMetrics({
        severityCounts: args.severityCounts || { critical: 0, high: 0, medium: 0, low: 0 },
        fixesApplied: args.fixesApplied || { critical: 0, high: 0, medium: 0, low: 0 },
        fixesRemaining: args.fixesRemaining || { critical: 0, high: 0, medium: 0, low: 0 },
        filesModified: args.filesModified
      });
  }

  if (args.output === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    if (result.success === false) {
      console.log(`[ERROR] ${result.error}`);
      if (result.message) console.log(`  Message: ${result.message}`);
    } else if (result.rates) {
      console.log(`[OK] Metrics calculated:`);
      console.log(`  Overall: ${result.rates.overall}%`);
      console.log(`  Critical: ${result.rates.critical}%`);
      console.log(`  High: ${result.rates.high}%`);
      console.log(`  Level: ${result.assessment.success_level}`);
      console.log(`  Risk: ${result.assessment.remaining_risk}`);
    } else {
      console.log(`[OK] ${result.summary || 'Done'}`);
    }
  }

  process.exit(result.success === false ? 1 : 0);
}

module.exports = {
  calculateMetrics,
  calculateFixRate,
  determineSuccessLevel,
  determineRemainingRisk,
  checkQualityGates,
  generateMetricsReport,
  prepareAutoReentry
};
