#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Framework - Analysis Resolver Script
 *
 * Deterministic analysis report detection and validation for mais_fixer F0.
 * Auto-detects latest analysis_report.json and validates structure.
 *
 * @created 2026-02-20
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');

// Import shared utilities
const { readJson, fileExists } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');

// Project root detection (using centralized resolver)
const PROJECT_ROOT = getProjectRoot();

/**
 * @owner mais_tech_one
 * Detect latest analysis report from mais_analyst_debug output
 * @param {Object} options - Detection options
 * @param {string} [options.projectId] - Filter by project ID
 * @returns {Object} Detection result
 */
function detectLatestAnalysis(options = {}) {
  const { projectId } = options;
  const searchDir = '.claude/Framework/commands/mais_analyst_debug';

  const fullPath = path.join(PROJECT_ROOT, searchDir);

  if (!fs.existsSync(fullPath)) {
    return {
      success: false,
      error: 'ANALYST-DIR-NOT-FOUND',
      message: 'mais_analyst_debug directory not found',
      searched: searchDir
    };
  }

  const subdirs = fs.readdirSync(fullPath, { withFileTypes: true })
    .filter(d => d.isDirectory());

  const candidates = [];

  for (const subdir of subdirs) {
    const reportPath = path.join(fullPath, subdir.name, 'analysis_report.json');

    if (fs.existsSync(reportPath)) {
      // Filter by projectId if specified
      if (projectId && !subdir.name.includes(projectId)) {
        continue;
      }

      try {
        const stat = fs.statSync(reportPath);
        candidates.push({
          report_path: path.relative(PROJECT_ROOT, reportPath).replace(/\\/g, '/'),
          directory: subdir.name,
          mtime: stat.mtime.getTime(),
          mtime_iso: stat.mtime.toISOString()
        });
      } catch (e) {
        // Skip unreadable files
      }
    }
  }

  if (candidates.length === 0) {
    return {
      success: false,
      error: 'ANALYSIS-NOT-FOUND',
      message: 'No analysis_report.json found',
      searched: searchDir
    };
  }

  // Sort by modification time (descending)
  candidates.sort((a, b) => b.mtime - a.mtime);

  const latest = candidates[0];

  return {
    success: true,
    report_path: latest.report_path,
    directory: latest.directory,
    detected_at: new Date().toISOString(),
    candidates_count: candidates.length
  };
}

/**
 * @owner mais_tech_one
 * Validate analysis report structure using shared utilities
 * @param {string} reportPath - Path to analysis report
 * @returns {Object} Validation result
 */
function validateAnalysisReport(reportPath) {
  const fullPath = path.isAbsolute(reportPath)
    ? reportPath
    : path.join(PROJECT_ROOT, reportPath);

  if (!fileExists(fullPath)) {
    return {
      valid: false,
      error: 'REPORT-FILE-NOT-FOUND',
      message: `Analysis report not found: ${reportPath}`
    };
  }

  let reportContent;
  try {
    reportContent = readJson(fullPath);
  } catch (e) {
    return {
      valid: false,
      error: 'REPORT-INVALID-JSON',
      message: `Cannot parse report JSON: ${e.message}`
    };
  }

  const errors = [];

  // Check required fields
  if (!reportContent.metadata) {
    errors.push('Missing: metadata');
  } else {
    if (!reportContent.metadata.analysis_id) {
      errors.push('Missing: metadata.analysis_id');
    }
    if (!reportContent.metadata.project_path) {
      errors.push('Missing: metadata.project_path');
    }
  }

  // Check findings
  if (!reportContent.findings || !Array.isArray(reportContent.findings)) {
    errors.push('Missing or invalid: findings array');
  }

  // Count findings by severity
  const severityCounts = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0
  };

  if (reportContent.findings && Array.isArray(reportContent.findings)) {
    for (const finding of reportContent.findings) {
      const severity = (finding.severity || 'low').toLowerCase();
      if (severityCounts[severity] !== undefined) {
        severityCounts[severity]++;
      }
    }
  }

  if (errors.length > 0) {
    return {
      valid: false,
      error: 'REPORT-VALIDATION-FAILED',
      errors: errors,
      severity_counts: severityCounts
    };
  }

  return {
    valid: true,
    report_path: reportPath,
    analysis_id: reportContent.metadata.analysis_id,
    project_path: reportContent.metadata.project_path,
    findings_count: reportContent.findings ? reportContent.findings.length : 0,
    severity_counts: severityCounts,
    validated_at: new Date().toISOString()
  };
}

/**
 * @owner mais_tech_one
 * Resolve analysis report - detect or use specified path
 * @param {Object} options - Resolution options
 * @returns {Object} Resolution result with validation
 */
function resolveAnalysisReport(options = {}) {
  const { reportPath, projectId, validate = true } = options;

  let targetPath = reportPath;
  let detectionResult = null;

  // Auto-detect if no path specified
  if (!targetPath) {
    detectionResult = detectLatestAnalysis({ projectId });
    if (!detectionResult.success) {
      return detectionResult;
    }
    targetPath = detectionResult.report_path;
  }

  // Validate if requested
  if (validate) {
    const validationResult = validateAnalysisReport(targetPath);
    return {
      ...validationResult,
      detection: detectionResult
    };
  }

  return {
    valid: true,
    report_path: targetPath,
    detection: detectionResult
  };
}

// CLI Interface
function printUsage() {
  console.log(`
MAIS+ Analysis Resolver - Deterministic analysis report detection and validation

Usage:
  node analysis-resolver.js --detect [--project-id <id>]
  node analysis-resolver.js --validate --path <report_path>
  node analysis-resolver.js --resolve [--path <report_path>] [--project-id <id>]

Commands:
  --detect        Auto-detect latest analysis_report.json
  --validate      Validate specified report structure
  --resolve       Detect and validate (combined)

Options:
  --path          Path to report file (for validate/resolve)
  --project-id    Filter by project ID (for detect/resolve)
  --no-validate   Skip validation (for resolve)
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
    projectId: null,
    validate: true,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '--detect':
        result.command = 'detect';
        break;
      case '--validate':
        result.command = 'validate';
        break;
      case '--resolve':
        result.command = 'resolve';
        break;
      case '--path':
        result.path = args[++i];
        break;
      case '--project-id':
        result.projectId = args[++i];
        break;
      case '--no-validate':
        result.validate = false;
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

    case 'detect':
      result = detectLatestAnalysis({ projectId: args.projectId });
      // Exit with 0 even if no report found (valid result)
      if (!result.success && result.error === 'ANALYSIS-NOT-FOUND') {
        break; // Keep result but exit 0
      }
      break;

    case 'validate':
      if (!args.path) {
        result = { success: false, error: 'MISSING_PATH', message: '--path required for validate' };
      } else {
        result = validateAnalysisReport(args.path);
      }
      break;

    case 'resolve':
      result = resolveAnalysisReport({
        reportPath: args.path,
        projectId: args.projectId,
        validate: args.validate
      });
      break;

    default:
      // Default: resolve
      result = resolveAnalysisReport({
        reportPath: args.path,
        projectId: args.projectId,
        validate: args.validate
      });
  }

  if (args.output === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    if (result.success === false || result.valid === false) {
      console.log(`[ERROR] ${result.error || 'FAILED'}`);
      if (result.message) console.log(`  Message: ${result.message}`);
      if (result.errors) result.errors.forEach(e => console.log(`  - ${e}`));
    } else {
      console.log(`[OK] Report resolved: ${result.report_path}`);
      if (result.analysis_id) console.log(`  Analysis ID: ${result.analysis_id}`);
      if (result.findings_count !== undefined) console.log(`  Findings: ${result.findings_count}`);
    }
  }

  // Special case: ANALYSIS-NOT-FOUND is not an error for detect
  const isNotFoundError = result.error === 'ANALYSIS-NOT-FOUND' && args.command === 'detect';
  process.exit((result.success === false || result.valid === false) && !isNotFoundError ? 1 : 0);
}

module.exports = {
  detectLatestAnalysis,
  validateAnalysisReport,
  resolveAnalysisReport
};
