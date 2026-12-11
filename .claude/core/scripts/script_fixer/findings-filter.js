#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * MAIS+ Framework - Findings Filter Script
 *
 * Filter, count, and sort findings from analysis reports.
 * Processes findings.json structures with severity-based filtering.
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
 * Process findings - filter by severity
 * @param {Object} report - Report object with findings array
 * @param {string} severity - Severity level to filter ('critical', 'high', 'medium', 'low', or null for all)
 * @returns {Array} Filtered findings
 */
function processFindings(report, severity) {
  if (!report || !Array.isArray(report.findings)) {
    return [];
  }

  if (!severity) {
    return report.findings;
  }

  return report.findings.filter(f => (f.severity || 'low').toLowerCase() === severity.toLowerCase());
}

const PRIORITY_TO_SEVERITIES = {
  P0: ['critical'],
  P1: ['critical', 'high'],
  P2: ['critical', 'high', 'medium'],
  P3: ['critical', 'high', 'medium', 'low']
};

/**
 * @owner mais_tech_one
 * Keep the findings at or above a minimum priority (P0 = critical only ... P3 = everything
 * down to low), most severe first.
 * @param {Object} report - Report object with findings array
 * @param {string} priority - P0 | P1 | P2 | P3
 * @returns {Array|null} Filtered and sorted findings, or null when the priority is unknown
 */
function filterByPriority(report, priority) {
  const priorityKey = String(priority || '').toUpperCase();
  const allowed = PRIORITY_TO_SEVERITIES[priorityKey];
  if (!allowed) {
    return null;
  }
  if (!report || !Array.isArray(report.findings)) {
    return [];
  }
  const kept = report.findings.filter((finding) => {
    const severity = (finding.severity || 'low').toLowerCase();
    return allowed.includes(severity);
  });
  return sortFindings(kept);
}

/**
 * @owner mais_tech_one
 * Count findings by severity
 * @param {Object} report - Report object with findings array
 * @returns {Object} Counts by severity
 */
function countFindings(report) {
  const counts = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    total: 0
  };

  if (!report || !Array.isArray(report.findings)) {
    return counts;
  }

  for (const finding of report.findings) {
    const severity = (finding.severity || 'low').toLowerCase();
    if (counts[severity] !== undefined) {
      counts[severity]++;
    }
    counts.total++;
  }

  return counts;
}

/**
 * @owner mais_tech_one
 * Sort findings by severity (critical > high > medium > low)
 * @param {Array} findings - Array of findings
 * @returns {Array} Sorted findings
 */
function sortFindings(findings) {
  if (!Array.isArray(findings)) {
    return [];
  }

  const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };

  return findings.slice().sort((a, b) => {
    const aSev = severityOrder[(a.severity || 'low').toLowerCase()] ?? 4;
    const bSev = severityOrder[(b.severity || 'low').toLowerCase()] ?? 4;
    return aSev - bSev;
  });
}

// CLI Interface
function printUsage() {
  console.log(`
MAIS+ Findings Filter - Process and filter findings from analysis reports

Usage:
  node findings-filter.js --help
  node findings-filter.js --process --path <path> [--severity <level> | --priority <P0-P3>]
  node findings-filter.js --count --path <path>
  node findings-filter.js --sort --path <path>

Commands:
  --process       Filter findings by severity
  --count         Count findings by severity
  --sort          Sort findings by severity

Options:
  --path          Path to findings report JSON file (REQUIRED)
  --severity      Severity filter: critical, high, medium, low (optional for --process)
  --priority      Minimum priority for --process: P0 (critical), P1 (+high), P2 (+medium),
                  P3 (+low). Result is sorted, most severe first
  --output json   Output as JSON (default)
  --output text   Output as human-readable text

Exit Codes:
  0 - Success
  1 - Error (see error code in output)
`);
}

function parseArgs(args) {
  const result = {
    command: null,
    path: null,
    severity: null,
    priority: null,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '--process':
        result.command = 'process';
        break;
      case '--count':
        result.command = 'count';
        break;
      case '--sort':
        result.command = 'sort';
        break;
      case '--path':
        result.path = args[++i];
        break;
      case '--severity':
        result.severity = args[++i];
        break;
      case '--priority':
        result.priority = args[++i];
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

    case 'process':
      if (!args.path) {
        result = {
          success: false,
          error: 'MISSING_PATH',
          message: '--path required for process'
        };
      } else if (!fileExists(args.path)) {
        result = {
          success: false,
          error: 'REPORT-NOT-FOUND',
          message: `Report file not found: ${args.path}`
        };
      } else {
        try {
          const report = readJson(args.path);
          const findings = args.priority
            ? filterByPriority(report, args.priority)
            : processFindings(report, args.severity);
          if (findings === null) {
            result = {
              success: false,
              error: 'INVALID_PRIORITY',
              message: `--priority must be P0, P1, P2 or P3 (got ${args.priority})`
            };
          } else {
            result = {
              success: true,
              findings: findings
            };
          }
        } catch (e) {
          result = {
            success: false,
            error: 'REPORT-VALIDATION-FAILED',
            message: e.message
          };
        }
      }
      break;

    case 'count':
      if (!args.path) {
        result = {
          success: false,
          error: 'MISSING_PATH',
          message: '--path required for count'
        };
      } else if (!fileExists(args.path)) {
        result = {
          success: false,
          error: 'REPORT-NOT-FOUND',
          message: `Report file not found: ${args.path}`
        };
      } else {
        try {
          const report = readJson(args.path);
          const counts = countFindings(report);
          result = {
            success: true,
            counts: counts
          };
        } catch (e) {
          result = {
            success: false,
            error: 'REPORT-VALIDATION-FAILED',
            message: e.message
          };
        }
      }
      break;

    case 'sort':
      if (!args.path) {
        result = {
          success: false,
          error: 'MISSING_PATH',
          message: '--path required for sort'
        };
      } else if (!fileExists(args.path)) {
        result = {
          success: false,
          error: 'REPORT-NOT-FOUND',
          message: `Report file not found: ${args.path}`
        };
      } else {
        try {
          const report = readJson(args.path);
          const sorted = sortFindings(report.findings || []);
          result = {
            success: true,
            findings: sorted
          };
        } catch (e) {
          result = {
            success: false,
            error: 'REPORT-VALIDATION-FAILED',
            message: e.message
          };
        }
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
  processFindings,
  filterByPriority,
  countFindings,
  sortFindings
};
