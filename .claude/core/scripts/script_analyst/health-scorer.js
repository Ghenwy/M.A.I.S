#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Health Scorer v1.0
 * P9: Calculate project health score from analysis findings
 *
 * Usage:
 *   node health-scorer.js --calculate --severity-counts <json>
 *   node health-scorer.js --assess --findings-count <json>
 *
 * Output: JSON { success, health, score, assessment, ... }
 */

// Health thresholds (score out of 100)
const HEALTH_THRESHOLDS = {
  excellent: 90,
  good: 70,
  fair: 50,
  poor: 30,
  critical: 0
};

// Severity impact weights (negative points per finding)
const SEVERITY_IMPACT = {
  critical: 25,
  high: 10,
  medium: 5,
  low: 2,
  info: 0
};

// Category importance multipliers
const CATEGORY_MULTIPLIERS = {
  security: 1.5,
  bugs: 1.3,
  performance: 1.1,
  architecture: 1.0,
  smells: 0.8,
  config: 0.6,
  documentation: 0.4
};

/**
 * @owner mais_tech_one
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    mode: null,
    severityCounts: null,
    categoryCounts: null,
    totalFiles: 0,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--calculate') {
      result.mode = 'calculate';
    } else if (arg === '--assess') {
      result.mode = 'assess';
    } else if (arg === '--severity-counts' && args[i + 1]) {
      result.severityCounts = args[++i];
    } else if (arg === '--category-counts' && args[i + 1]) {
      result.categoryCounts = args[++i];
    } else if (arg === '--total-files' && args[i + 1]) {
      result.totalFiles = parseInt(args[++i], 10) || 0;
    } else if (arg === '--output' && args[i + 1]) {
      result.output = args[++i];
    }
  }

  if (!result.mode) {
    result.mode = 'calculate';
  }

  return result;
}

/**
 * @owner mais_tech_one
 * Parse JSON input
 */
function parseJson(input) {
  if (!input) return null;

  try {
    return JSON.parse(input);
  } catch (e) {
    return null;
  }
}

/**
 * @owner mais_tech_one
 * Determine health status from score
 */
function getHealthStatus(score) {
  if (score >= HEALTH_THRESHOLDS.excellent) return 'excellent';
  if (score >= HEALTH_THRESHOLDS.good) return 'good';
  if (score >= HEALTH_THRESHOLDS.fair) return 'fair';
  if (score >= HEALTH_THRESHOLDS.poor) return 'poor';
  return 'critical';
}

/**
 * @owner mais_tech_one
 * Get health emoji (for display)
 */
function getHealthEmoji(health) {
  const emojis = {
    excellent: 'A',
    good: 'B',
    fair: 'C',
    poor: 'D',
    critical: 'F'
  };
  return emojis[health] || '?';
}

/**
 * @owner mais_tech_one
 * Calculate health score from severity counts
 */
function calculateFromSeverity(severityCounts, totalFiles = 100) {
  // Start with perfect score
  let score = 100;

  const counts = {
    critical: severityCounts.critical || 0,
    high: severityCounts.high || 0,
    medium: severityCounts.medium || 0,
    low: severityCounts.low || 0,
    info: severityCounts.info || 0
  };

  const total = counts.critical + counts.high + counts.medium + counts.low + counts.info;

  // Calculate deductions
  let deductions = 0;
  const breakdown = {};

  for (const [sev, impact] of Object.entries(SEVERITY_IMPACT)) {
    const deduction = Math.min(counts[sev] * impact, impact * 3); // Cap at 3x per severity
    deductions += deduction;
    breakdown[sev] = {
      count: counts[sev],
      impact_per_item: impact,
      total_deduction: deduction
    };
  }

  // Normalize by file count (more files = more findings expected)
  const fileMultiplier = Math.max(0.5, Math.min(1.5, totalFiles / 100));
  deductions = deductions * fileMultiplier;

  // Apply deductions (capped at 100)
  score = Math.max(0, 100 - deductions);

  // Determine health status
  const health = getHealthStatus(score);

  return {
    score: Math.round(score * 10) / 10,
    health,
    grade: getHealthEmoji(health),
    total_findings: total,
    deductions: Math.round(deductions * 10) / 10,
    breakdown,
    file_multiplier: fileMultiplier
  };
}

/**
 * @owner mais_tech_one
 * Full assessment including recommendations
 */
function assess(severityCounts, categoryCounts = null) {
  const calculation = calculateFromSeverity(severityCounts);

  const assessment = {
    ...calculation,
    strengths: [],
    weaknesses: [],
    recommendations: [],
    risk_level: 'low'
  };

  // Identify strengths (categories with few findings)
  if (categoryCounts) {
    const cats = Object.entries(categoryCounts);
    const sorted = cats.sort((a, b) => a[1] - b[1]);

    // Strengths: lowest finding counts
    assessment.strengths = sorted.slice(0, 2).map(([cat]) => `Low ${cat} issues`);

    // Weaknesses: highest finding counts
    assessment.weaknesses = sorted.slice(-2).reverse()
      .filter(([, count]) => count > 3)
      .map(([cat]) => `High ${cat} issues`);
  }

  // Add severity-based weaknesses
  if (calculation.breakdown.critical.count > 0) {
    assessment.weaknesses.unshift('Critical findings present');
  }
  if (calculation.breakdown.high.count > 5) {
    assessment.weaknesses.push('Many high-priority issues');
  }

  // Generate recommendations based on severity
  if (calculation.breakdown.critical.count > 0) {
    assessment.recommendations.push({
      priority: 'P0',
      action: 'Fix all critical findings immediately',
      effort: 'high',
      impact: 'critical'
    });
  }

  if (calculation.breakdown.high.count > 0) {
    assessment.recommendations.push({
      priority: 'P1',
      action: 'Address high-priority findings within 24h',
      effort: 'medium',
      impact: 'high'
    });
  }

  if (calculation.breakdown.medium.count > 10) {
    assessment.recommendations.push({
      priority: 'P2',
      action: 'Plan remediation for medium findings this sprint',
      effort: 'medium',
      impact: 'medium'
    });
  }

  // Determine risk level
  if (calculation.score >= 70) {
    assessment.risk_level = 'low';
  } else if (calculation.score >= 50) {
    assessment.risk_level = 'medium';
  } else if (calculation.score >= 30) {
    assessment.risk_level = 'high';
  } else {
    assessment.risk_level = 'critical';
  }

  return assessment;
}

/**
 * @owner mais_tech_one
 * Main execution
 */
function main() {
  const args = parseArgs();

  try {
    let output = { success: true };

    const severityCounts = parseJson(args.severityCounts) || {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      info: 0
    };

    const categoryCounts = parseJson(args.categoryCounts);

    switch (args.mode) {
      case 'calculate': {
        output = {
          success: true,
          ...calculateFromSeverity(severityCounts, args.totalFiles)
        };
        break;
      }

      case 'assess': {
        output = {
          success: true,
          ...assess(severityCounts, categoryCounts),
          assessed_at: new Date().toISOString()
        };
        break;
      }

      default:
        output = {
          success: false,
          error: 'INVALID-MODE',
          message: 'Mode must be: calculate or assess'
        };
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
