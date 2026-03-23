#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * MAIS+ Framework - Fix Metrics Script
 *
 * Calculate fix rates, check quality gates, and generate fix reports.
 * Analyzes severity-based fix coverage and success metrics.
 *
 * @created 2026-02-20
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');

// Import shared utilities
const { readJson, fileExists } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');
const logger = require('../../utils/logger');

// Project root detection
const PROJECT_ROOT = getProjectRoot();

/**
 * @owner mais_tech_one
 * Calculate fix rates by severity
 * @param {Object} severityCounts - Counts by severity: { critical, high, medium, low }
 * @param {Object} fixesApplied - Fixes applied by severity: { critical, high, medium, low }
 * @returns {Object} Rates object with overall rate
 */
function calculateRates(severityCounts, fixesApplied) {
  const rates = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    overall: 100
  };

  // If no findings at all, 100% (no work needed)
  const totalFindings = (severityCounts.critical || 0) + (severityCounts.high || 0) +
                        (severityCounts.medium || 0) + (severityCounts.low || 0);

  if (totalFindings === 0) {
    return rates;
  }

  // Calculate rate per severity
  if (severityCounts.critical > 0) {
    rates.critical = Math.round((fixesApplied.critical || 0) / severityCounts.critical * 100);
  }
  if (severityCounts.high > 0) {
    rates.high = Math.round((fixesApplied.high || 0) / severityCounts.high * 100);
  }
  if (severityCounts.medium > 0) {
    rates.medium = Math.round((fixesApplied.medium || 0) / severityCounts.medium * 100);
  }
  if (severityCounts.low > 0) {
    rates.low = Math.round((fixesApplied.low || 0) / severityCounts.low * 100);
  }

  // Calculate overall rate
  const totalFixed = (fixesApplied.critical || 0) + (fixesApplied.high || 0) +
                     (fixesApplied.medium || 0) + (fixesApplied.low || 0);
  rates.overall = Math.round(totalFixed / totalFindings * 100);

  return rates;
}

/**
 * @owner mais_tech_one
 * Determine success level from overall rate
 * @param {number} overallRate - Overall fix rate (0-100)
 * @returns {string} Success level: 'excellent', 'good', 'fair', 'poor'
 */
function getSuccessLevel(overallRate) {
  if (overallRate >= 95) return 'excellent';
  if (overallRate >= 80) return 'good';
  if (overallRate >= 60) return 'fair';
  return 'poor';
}

/**
 * @owner mais_tech_one
 * Check quality gates
 * @param {Object} rates - Rates object with rates per severity and overall
 * @returns {Object} Gate check results
 */
function checkGates(rates) {
  const gates = [
    {
      name: 'critical-coverage',
      required: 100,
      actual: rates.critical || 0,
      pass: (rates.critical || 0) === 100
    },
    {
      name: 'high-coverage',
      required: 90,
      actual: rates.high || 0,
      pass: (rates.high || 0) >= 90
    },
    {
      name: 'overall-quality',
      required: 60,
      actual: rates.overall || 0,
      pass: (rates.overall || 0) >= 60
    }
  ];

  const passed = gates.every(g => g.pass);

  return {
    success: true,
    passed: passed,
    gates: gates
  };
}

// CLI Interface
function printUsage() {
  console.log(`
MAIS+ Fix Metrics - Calculate fix rates and check quality gates

Usage:
  node fix-metrics.js --help
  node fix-metrics.js --calculate [--severity-counts <json>] [--fixes-applied <json>] [--files-modified <n>]
  node fix-metrics.js --check-gates --rates <json>
  node fix-metrics.js --report --fix-id <id>

Commands:
  --calculate     Calculate fix rates from severity counts
  --check-gates   Check quality gates against rates
  --report        Generate fix report (requires --fix-id)

Options:
  --severity-counts  JSON object: {"critical": n, "high": n, "medium": n, "low": n}
  --fixes-applied    JSON object: {"critical": n, "high": n, "medium": n, "low": n}
  --rates            JSON object: {"critical": n, "high": n, "medium": n, "low": n, "overall": n}
  --fix-id           Fix ID for report
  --files-modified   Number of files modified (optional)
  --output json      Output as JSON (default)
  --output text      Output as human-readable text

Exit Codes:
  0 - Success
  1 - Error (see error code in output)
`);
}

function parseArgs(args) {
  const result = {
    command: null,
    severityCounts: null,
    fixesApplied: null,
    rates: null,
    fixId: null,
    filesModified: null,
    output: 'json'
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
      case '--severity-counts':
        try {
          result.severityCounts = JSON.parse(args[++i]);
        } catch (e) {
          result.severityCounts = null;
        }
        break;
      case '--fixes-applied':
        try {
          result.fixesApplied = JSON.parse(args[++i]);
        } catch (e) {
          result.fixesApplied = null;
        }
        break;
      case '--rates':
        try {
          result.rates = JSON.parse(args[++i]);
        } catch (e) {
          result.rates = null;
        }
        break;
      case '--fix-id':
        result.fixId = args[++i];
        break;
      case '--files-modified':
        result.filesModified = parseInt(args[++i], 10);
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
      break;

    case 'calculate':
      {
        const severityCounts = args.severityCounts || { critical: 0, high: 0, medium: 0, low: 0 };
        const fixesApplied = args.fixesApplied || { critical: 0, high: 0, medium: 0, low: 0 };

        const rates = calculateRates(severityCounts, fixesApplied);
        const successLevel = getSuccessLevel(rates.overall);

        result = {
          success: true,
          rates: rates,
          assessment: {
            success_level: successLevel
          }
        };

        // Include files_modified if provided
        if (args.filesModified !== null && !isNaN(args.filesModified)) {
          result.files_modified = args.filesModified;
        }
      }
      break;

    case 'check-gates':
      if (!args.rates) {
        result = {
          success: true,
          passed: false,
          gates: []
        };
      } else {
        result = checkGates(args.rates);
      }
      break;

    case 'report':
      if (!args.fixId) {
        result = {
          success: false,
          error: 'MISSING_FIX_ID',
          message: '--fix-id required for report'
        };
      } else {
        result = {
          success: true,
          fix_id: args.fixId,
          report_type: 'fix-report',
          generated_at: new Date().toISOString()
        };
      }
      break;

    default:
      result = {
        success: false,
        error: 'INVALID_COMMAND',
        message: 'Use --help for usage information'
      };
  }

  if (args.output === 'json') {
    console.log(JSON.stringify(result));
  } else {
    if (result.success === false) {
      logger.error(`[ERROR] ${result.error}: ${result.message || ''}`);
    } else {
      logger.info(`[OK] ${JSON.stringify(result)}`);
    }
  }

  process.exit(result.success === false ? 1 : 0);
}

module.exports = {
  calculateRates,
  getSuccessLevel,
  checkGates
};
