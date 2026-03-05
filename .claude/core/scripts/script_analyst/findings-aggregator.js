#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Findings Aggregator v1.0
 * P9: Aggregate, deduplicate and categorize analysis findings
 *
 * Usage:
 *   node findings-aggregator.js --aggregate --findings <json>
 *   node findings-aggregator.js --dedupe --findings <json>
 *   node findings-aggregator.js --categorize --findings <json>
 *
 * Output: JSON { success, findings, counts, ... }
 */

const fs = require('fs');
const path = require('path');

// Finding categories and their phases
const CATEGORIES = {
  bugs: { phases: ['P2'], severity_weight: 1.5 },
  smells: { phases: ['P3'], severity_weight: 1.0 },
  security: { phases: ['P4'], severity_weight: 2.0 },
  performance: { phases: ['P5'], severity_weight: 1.2 },
  architecture: { phases: ['P6'], severity_weight: 0.8 },
  documentation: { phases: ['P7'], severity_weight: 0.5 },
  config: { phases: ['P8'], severity_weight: 0.7 }
};

// Severity levels with numeric values
const SEVERITY_LEVELS = {
  critical: 5,
  high: 4,
  medium: 3,
  low: 2,
  info: 1
};

/**
 * @owner mais_tech_one
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    mode: null,
    findingsInput: null,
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
      result.findingsInput = args[++i];
    } else if (arg === '--output' && args[i + 1]) {
      result.output = args[++i];
    }
  }

  if (!result.mode) {
    result.mode = 'aggregate';
  }

  return result;
}

/**
 * @owner mais_tech_one
 * Parse findings input (JSON string or file path)
 */
function parseFindings(input) {
  if (!input) {
    return [];
  }

  // Try as JSON string first
  try {
    return JSON.parse(input);
  } catch (e) {
    // Not JSON, try as file path
  }

  // Try as file
  try {
    if (fs.existsSync(input)) {
      const content = fs.readFileSync(input, 'utf8');
      return JSON.parse(content);
    }
  } catch (e) {
    // File read error
  }

  return [];
}

/**
 * @owner mais_tech_one
 * Normalize finding for comparison
 */
function normalizeFinding(finding) {
  return {
    category: (finding.category || 'unknown').toLowerCase(),
    severity: (finding.severity || 'info').toLowerCase(),
    phase: finding.phase || 'unknown',
    type: finding.type || finding.rule || '',
    file: finding.location?.file || finding.file || '',
    line: finding.location?.line || finding.line || 0,
    message: (finding.message || finding.description || '').toLowerCase().trim()
  };
}

/**
 * @owner mais_tech_one
 * Generate deduplication key
 */
function dedupeKey(finding) {
  const n = normalizeFinding(finding);
  return `${n.category}:${n.type}:${n.file}:${n.line}:${n.message.substring(0, 50)}`;
}

/**
 * @owner mais_tech_one
 * Deduplicate findings
 */
function deduplicate(findings) {
  const seen = new Map();
  const deduped = [];

  // Sort by confidence descending
  const sorted = [...findings].sort((a, b) => {
    const confA = a.confidence || 0.5;
    const confB = b.confidence || 0.5;
    return confB - confA;
  });

  for (const finding of sorted) {
    const key = dedupeKey(finding);
    if (!seen.has(key)) {
      seen.set(key, true);
      deduped.push(finding);
    }
  }

  return {
    findings: deduped,
    original_count: findings.length,
    deduped_count: deduped.length,
    duplicates_removed: findings.length - deduped.length
  };
}

/**
 * @owner mais_tech_one
 * Categorize findings
 */
function categorize(findings) {
  const categories = {};
  const phases = {};

  for (const [cat] of Object.entries(CATEGORIES)) {
    categories[cat] = [];
  }

  for (const finding of findings) {
    const cat = (finding.category || 'unknown').toLowerCase();
    const phase = finding.phase || 'unknown';

    if (categories[cat]) {
      categories[cat].push(finding);
    } else {
      if (!categories['uncategorized']) {
        categories['uncategorized'] = [];
      }
      categories['uncategorized'].push(finding);
    }

    if (!phases[phase]) {
      phases[phase] = [];
    }
    phases[phase].push(finding);
  }

  return {
    categories,
    phases,
    counts: Object.fromEntries(
      Object.entries(categories).map(([k, v]) => [k, v.length])
    ),
    phase_counts: Object.fromEntries(
      Object.entries(phases).map(([k, v]) => [k, v.length])
    )
  };
}

/**
 * @owner mais_tech_one
 * Aggregate findings with counts and statistics
 */
function aggregate(findings) {
  const severityCounts = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0
  };

  const categoryCounts = {};
  const phaseCounts = {};
  const fileCounts = {};

  let totalConfidence = 0;
  let findingsWithConfidence = 0;

  for (const finding of findings) {
    // Severity count
    const sev = (finding.severity || 'info').toLowerCase();
    if (severityCounts.hasOwnProperty(sev)) {
      severityCounts[sev]++;
    }

    // Category count
    const cat = finding.category || 'unknown';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;

    // Phase count
    const phase = finding.phase || 'unknown';
    phaseCounts[phase] = (phaseCounts[phase] || 0) + 1;

    // File count
    const file = finding.location?.file || finding.file || 'unknown';
    fileCounts[file] = (fileCounts[file] || 0) + 1;

    // Confidence average
    if (finding.confidence !== undefined) {
      totalConfidence += finding.confidence;
      findingsWithConfidence++;
    }
  }

  // Sort files by count (descending)
  const sortedFiles = Object.entries(fileCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([file, count]) => ({ file, count }));

  return {
    total: findings.length,
    severity_counts: severityCounts,
    category_counts: categoryCounts,
    phase_counts: phaseCounts,
    high_risk_files: sortedFiles,
    avg_confidence: findingsWithConfidence > 0
      ? Number((totalConfidence / findingsWithConfidence).toFixed(2))
      : null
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

    const findings = parseFindings(args.findingsInput);

    if (!Array.isArray(findings)) {
      output = {
        success: false,
        error: 'INVALID-FINDINGS',
        message: 'Findings must be a JSON array'
      };
    } else {
      switch (args.mode) {
        case 'aggregate': {
          output = {
            success: true,
            ...aggregate(findings)
          };
          break;
        }

        case 'dedupe': {
          output = {
            success: true,
            ...deduplicate(findings)
          };
          break;
        }

        case 'categorize': {
          output = {
            success: true,
            total: findings.length,
            ...categorize(findings)
          };
          break;
        }

        default:
          output = {
            success: false,
            error: 'INVALID-MODE',
            message: 'Mode must be: aggregate, dedupe, or categorize'
          };
      }
    }

    if (args.output === 'json') {
      console.log(JSON.stringify(output, null, 2));
    } else {
      console.log(output);
    }

    process.exit(output.success ? 0 : 1);

  } catch (error) {
    const output = {
      success: false,
      error: 'EXECUTION-ERROR',
      message: error.message
    };
    console.log(JSON.stringify(output, null, 2));
    process.exit(1);
  }
}

main();
