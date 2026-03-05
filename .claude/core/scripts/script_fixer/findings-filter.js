#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Framework - Findings Filter Script
 *
 * Deterministic findings filtering and sorting for mais_fixer F0.
 * Filters by priority/severity and sorts findings for fix processing.
 *
 * @created 2026-02-20
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');

// Import shared utilities
const { getProjectRoot } = require('../shared/project-root');
const { readJson } = require('../shared/file-utils');

// Project root detection (using centralized resolver)
const PROJECT_ROOT = getProjectRoot();

// Priority to severity mapping
const PRIORITY_TO_SEVERITY = {
  P0: ['critical'],
  P1: ['critical', 'high'],
  P2: ['critical', 'high', 'medium'],
  P3: ['critical', 'high', 'medium', 'low']
};

// Severity weight for sorting
const SEVERITY_WEIGHT = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1
};

/**
 * @owner mais_tech_one
 * Load findings from analysis report
 * @param {string} reportPath - Path to analysis_report.json
 * @returns {Object} Load result with findings array
 */
function loadFindings(reportPath) {
  const fullPath = path.isAbsolute(reportPath)
    ? reportPath
    : path.join(PROJECT_ROOT, reportPath);

  if (!fs.existsSync(fullPath)) {
    return {
      success: false,
      error: 'REPORT-NOT-FOUND',
      message: `Report not found: ${reportPath}`
    };
  }

  let report;
  try {
    report = readJson(fullPath);
  } catch (e) {
    return {
      success: false,
      error: 'REPORT-INVALID-JSON',
      message: `Cannot parse report: ${e.message}`
    };
  }

  if (!report.findings || !Array.isArray(report.findings)) {
    return {
      success: false,
      error: 'NO-FINDINGS',
      message: 'Report contains no findings array'
    };
  }

  return {
    success: true,
    findings: report.findings,
    total_count: report.findings.length,
    metadata: report.metadata || {}
  };
}

/**
 * @owner mais_tech_one
 * Filter findings by priority
 * @param {Array} findings - Array of findings
 * @param {string} priority - Minimum priority (P0, P1, P2, P3)
 * @returns {Array} Filtered findings
 */
function filterByPriority(findings, priority) {
  const allowedSeverities = PRIORITY_TO_SEVERITY[priority] || PRIORITY_TO_SEVERITY.P1;

  return findings.filter(finding => {
    const severity = (finding.severity || 'low').toLowerCase();
    return allowedSeverities.includes(severity);
  });
}

/**
 * @owner mais_tech_one
 * Filter findings by severity
 * @param {Array} findings - Array of findings
 * @param {string} severity - Severity level (critical, high, medium, low)
 * @returns {Array} Filtered findings
 */
function filterBySeverity(findings, severity) {
  const targetSeverity = severity.toLowerCase();
  return findings.filter(finding => {
    const findingSeverity = (finding.severity || 'low').toLowerCase();
    return findingSeverity === targetSeverity;
  });
}

/**
 * @owner mais_tech_one
 * Filter findings by category
 * @param {Array} findings - Array of findings
 * @param {string} category - Category to filter (security, bug, smell, performance)
 * @returns {Array} Filtered findings
 */
function filterByCategory(findings, category) {
  const targetCategory = category.toLowerCase();
  return findings.filter(finding => {
    const findingCategory = (finding.category || '').toLowerCase();
    return findingCategory === targetCategory;
  });
}

/**
 * @owner mais_tech_one
 * Sort findings by severity (DESC) then confidence (DESC)
 * @param {Array} findings - Array of findings
 * @returns {Array} Sorted findings
 */
function sortFindings(findings) {
  return [...findings].sort((a, b) => {
    // Primary: severity (descending)
    const severityA = SEVERITY_WEIGHT[(a.severity || 'low').toLowerCase()] || 0;
    const severityB = SEVERITY_WEIGHT[(b.severity || 'low').toLowerCase()] || 0;

    if (severityB !== severityA) {
      return severityB - severityA;
    }

    // Secondary: confidence (descending)
    const confA = a.confidence || 0;
    const confB = b.confidence || 0;
    return confB - confA;
  });
}

/**
 * @owner mais_tech_one
 * Count findings by severity
 * @param {Array} findings - Array of findings
 * @returns {Object} Counts by severity
 */
function countBySeverity(findings) {
  const counts = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    total: findings.length
  };

  for (const finding of findings) {
    const severity = (finding.severity || 'low').toLowerCase();
    if (counts[severity] !== undefined) {
      counts[severity]++;
    }
  }

  return counts;
}

/**
 * @owner mais_tech_one
 * Process findings: load, filter, sort
 * @param {Object} options - Processing options
 * @param {string} options.reportPath - Path to analysis report
 * @param {string} [options.priority] - Minimum priority (P0-P3)
 * @param {string} [options.severity] - Filter by specific severity
 * @param {string} [options.category] - Filter by category
 * @param {boolean} [options.sort] - Sort results (default: true)
 * @returns {Object} Processing result
 */
function processFindings(options) {
  const { reportPath, priority, severity, category, sort = true } = options;

  // Load findings
  const loadResult = loadFindings(reportPath);
  if (!loadResult.success) {
    return loadResult;
  }

  let findings = loadResult.findings;
  const originalCount = findings.length;

  // Apply filters
  const filtersApplied = [];

  if (priority) {
    findings = filterByPriority(findings, priority);
    filtersApplied.push(`priority>=${priority}`);
  }

  if (severity) {
    findings = filterBySeverity(findings, severity);
    filtersApplied.push(`severity=${severity}`);
  }

  if (category) {
    findings = filterByCategory(findings, category);
    filtersApplied.push(`category=${category}`);
  }

  // Sort
  if (sort) {
    findings = sortFindings(findings);
  }

  const counts = countBySeverity(findings);

  return {
    success: true,
    findings: findings,
    counts: counts,
    original_count: originalCount,
    filtered_count: findings.length,
    filters_applied: filtersApplied,
    sorted: sort,
    report_path: reportPath
  };
}

// CLI Interface
function printUsage() {
  console.log(`
MAIS+ Findings Filter - Deterministic findings filtering and sorting

Usage:
  node findings-filter.js --process --path <report_path> [options]
  node findings-filter.js --count --path <report_path>
  node findings-filter.js --sort --path <report_path>

Commands:
  --process        Load, filter, and sort findings
  --count          Count findings by severity
  --sort           Load and sort findings (no filter)

Options for --process:
  --path           Path to analysis_report.json (required)
  --priority       Minimum priority: P0|P1|P2|P3 (default: P1)
  --severity       Filter by specific severity: critical|high|medium|low
  --category       Filter by category: security|bug|smell|performance
  --no-sort        Disable sorting
  --brief          Output only finding IDs (one per line)

Exit Codes:
  0 - Success
  1 - Error
`);
}

function parseArgs(args) {
  const result = {
    command: null,
    path: null,
    priority: null,
    severity: null,
    category: null,
    sort: true,
    brief: false,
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
      case '--priority':
        result.priority = args[++i];
        break;
      case '--severity':
        result.severity = args[++i];
        break;
      case '--category':
        result.category = args[++i];
        break;
      case '--no-sort':
        result.sort = false;
        break;
      case '--brief':
        result.brief = true;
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

    case 'count':
      if (!args.path) {
        result = { success: false, error: 'MISSING_PATH', message: '--path required' };
      } else {
        const loadResult = loadFindings(args.path);
        if (!loadResult.success) {
          result = loadResult;
        } else {
          result = {
            success: true,
            counts: countBySeverity(loadResult.findings),
            report_path: args.path
          };
        }
      }
      break;

    case 'sort':
      if (!args.path) {
        result = { success: false, error: 'MISSING_PATH', message: '--path required' };
      } else {
        result = processFindings({ reportPath: args.path, sort: true });
      }
      break;

    case 'process':
    default:
      if (!args.path) {
        result = { success: false, error: 'MISSING_PATH', message: '--path required' };
      } else {
        result = processFindings({
          reportPath: args.path,
          priority: args.priority,
          severity: args.severity,
          category: args.category,
          sort: args.sort
        });
      }
  }

  // Output
  if (args.brief && result.success && result.findings) {
    // Brief mode: output only finding IDs
    for (const finding of result.findings) {
      console.log(finding.id || finding.finding_id || 'UNKNOWN');
    }
  } else if (args.output === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    if (result.success === false) {
      console.log(`[ERROR] ${result.error}`);
      if (result.message) console.log(`  Message: ${result.message}`);
    } else if (args.command === 'count') {
      console.log(`[OK] Findings count:`);
      console.log(`  Critical: ${result.counts.critical}`);
      console.log(`  High: ${result.counts.high}`);
      console.log(`  Medium: ${result.counts.medium}`);
      console.log(`  Low: ${result.counts.low}`);
      console.log(`  Total: ${result.counts.total}`);
    } else {
      console.log(`[OK] Processed ${result.filtered_count}/${result.original_count} findings`);
    }
  }

  process.exit(result.success === false ? 1 : 0);
}

module.exports = {
  loadFindings,
  filterByPriority,
  filterBySeverity,
  filterByCategory,
  sortFindings,
  countBySeverity,
  processFindings
};
