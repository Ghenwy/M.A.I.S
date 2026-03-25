#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * MAIS+ Findings Aggregator v1.0
 * P0: Aggregate, dedupe, and categorize findings
 *
 * Usage:
 *   node findings-aggregator.js --aggregate --findings '[...]'
 *   node findings-aggregator.js --dedupe --findings '[...]'
 *   node findings-aggregator.js --categorize --findings '[...]'
 *
 * Output: JSON { success, total, severity_counts, ... }
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const logger = require('../../utils/logger');

/**
 * @owner mais_tech_one
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    mode: null,
    findings: [],
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--aggregate') {
      result.mode = 'aggregate';
    } else if (arg === '--dedupe') {
      result.mode = 'dedupe';
    } else if (arg === '--categorize') {
      result.mode = 'categorize';
    } else if (arg === '--findings' && args[i + 1]) {
      try {
        result.findings = JSON.parse(args[++i]);
      } catch (e) {
        result.findings = [];
      }
    } else if (arg === '--output' && args[i + 1]) {
      result.output = args[++i];
    }
  }

  return result;
}

/**
 * @owner mais_tech_one
 * Count findings by severity
 */
function countBySeverity(findings) {
  const counts = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0
  };

  for (const finding of findings) {
    const severity = finding.severity || 'info';
    if (counts.hasOwnProperty(severity)) {
      counts[severity]++;
    }
  }

  return counts;
}

/**
 * @owner mais_tech_one
 * Generate finding fingerprint for deduplication
 */
function generateFingerprint(finding) {
  const canonical = {
    category: finding.category || '',
    type: finding.type || '',
    file: finding.file || '',
    line: finding.line || '',
    message: finding.message || ''
  };
  const str = JSON.stringify(canonical);
  return crypto.createHash('sha256').update(str).digest('hex');
}

/**
 * @owner mais_tech_one
 * Aggregate findings by severity
 */
function aggregateFindings(findings) {
  if (!Array.isArray(findings)) {
    return {
      success: false,
      error: 'INVALID-INPUT',
      message: 'Findings must be an array'
    };
  }

  const severityCounts = countBySeverity(findings);

  return {
    success: true,
    total: findings.length,
    severity_counts: severityCounts
  };
}

/**
 * @owner mais_tech_one
 * Deduplicate findings by fingerprint
 */
function dedupeFindings(findings) {
  if (!Array.isArray(findings)) {
    return {
      success: false,
      error: 'INVALID-INPUT',
      message: 'Findings must be an array'
    };
  }

  const seen = {};
  const deduped = [];

  for (const finding of findings) {
    const fp = generateFingerprint(finding);
    if (!seen[fp]) {
      seen[fp] = true;
      deduped.push(finding);
    }
  }

  return {
    success: true,
    original_count: findings.length,
    deduped_count: deduped.length,
    duplicates_removed: findings.length - deduped.length,
    findings: deduped
  };
}

/**
 * @owner mais_tech_one
 * Categorize findings by category field
 */
function categorizeFindings(findings) {
  if (!Array.isArray(findings)) {
    return {
      success: false,
      error: 'INVALID-INPUT',
      message: 'Findings must be an array'
    };
  }

  const categories = {};

  for (const finding of findings) {
    const category = finding.category || 'uncategorized';
    if (!categories[category]) {
      categories[category] = [];
    }
    categories[category].push(finding);
  }

  return {
    success: true,
    categories
  };
}

/**
 * @owner mais_tech_one
 * Main execution
 */
function main() {
  const args = parseArgs();

  try {
    let output = { success: true };

    switch (args.mode) {
      case 'aggregate':
        output = aggregateFindings(args.findings);
        break;

      case 'dedupe':
        output = dedupeFindings(args.findings);
        break;

      case 'categorize':
        output = categorizeFindings(args.findings);
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-MODE',
          message: 'Mode must be: aggregate, dedupe, or categorize'
        };
    }

    if (args.output === 'json') {
      console.log(JSON.stringify(output));
    } else {
      if (output.success === false) {
        logger.error(`[ERROR] ${output.error}: ${output.message || ''}`);
      } else {
        logger.info(`[OK] ${JSON.stringify(output)}`);
      }
    }

    process.exit(output.success ? 0 : 1);

  } catch (error) {
    const output = {
      success: false,
      error: 'EXECUTION-ERROR',
      message: error.message
    };

    console.log(JSON.stringify(output));
    process.exit(1);
  }
}

main();
