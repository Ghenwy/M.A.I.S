#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * MAIS+ Health Scorer v1.0
 * P0: Calculate health scores and perform assessments
 *
 * Usage:
 *   node health-scorer.js --calculate --severity-counts '{...}'
 *   node health-scorer.js --assess --severity-counts '{...}' --category-counts '{...}'
 *
 * Output: JSON { success, score, health, grade, ... }
 */

const fs = require('fs');
const path = require('path');
const logger = require('../../utils/logger');

/**
 * @owner mais_tech_one
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    mode: null,
    severityCounts: {},
    categoryCounts: {},
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--calculate') {
      result.mode = 'calculate';
    } else if (arg === '--assess') {
      result.mode = 'assess';
    } else if (arg === '--severity-counts' && args[i + 1]) {
      try {
        result.severityCounts = JSON.parse(args[++i]);
      } catch (e) {
        result.severityCounts = {};
      }
    } else if (arg === '--category-counts' && args[i + 1]) {
      try {
        result.categoryCounts = JSON.parse(args[++i]);
      } catch (e) {
        result.categoryCounts = {};
      }
    } else if (arg === '--output' && args[i + 1]) {
      result.output = args[++i];
    }
  }

  return result;
}

/**
 * @owner mais_tech_one
 * Calculate health score from severity counts
 * Scoring: critical=-100, high=-20, medium=-5, low=-1, info=0
 */
function calculateHealthScore(severityCounts) {
  if (!severityCounts || typeof severityCounts !== 'object') {
    return 100;
  }

  const critical = severityCounts.critical || 0;
  const high = severityCounts.high || 0;
  const medium = severityCounts.medium || 0;
  const low = severityCounts.low || 0;

  let penalty = 0;
  penalty += critical * 100;
  penalty += high * 20;
  penalty += medium * 5;
  penalty += low * 1;

  const score = Math.max(0, 100 - penalty);
  return Math.min(100, score);
}

/**
 * @owner mais_tech_one
 * Determine health status from score
 */
function getHealthStatus(score) {
  if (score >= 90) return 'excellent';
  if (score >= 70) return 'good';
  if (score >= 50) return 'fair';
  if (score >= 20) return 'poor';
  return 'critical';
}

/**
 * @owner mais_tech_one
 * Determine letter grade from score
 */
function getGrade(score) {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

/**
 * @owner mais_tech_one
 * Create breakdown of penalties
 */
function createBreakdown(severityCounts) {
  const critical = severityCounts.critical || 0;
  const high = severityCounts.high || 0;
  const medium = severityCounts.medium || 0;
  const low = severityCounts.low || 0;

  return {
    critical_count: critical,
    critical_penalty: critical * 100,
    high_count: high,
    high_penalty: high * 20,
    medium_count: medium,
    medium_penalty: medium * 5,
    low_count: low,
    low_penalty: low * 1,
    total_penalty: (critical * 100) + (high * 20) + (medium * 5) + (low * 1)
  };
}

/**
 * @owner mais_tech_one
 * Calculate health score and details
 */
function calculateHealth(severityCounts) {
  if (!severityCounts || typeof severityCounts !== 'object') {
    return {
      success: false,
      error: 'INVALID-INPUT',
      message: 'Severity counts must be an object'
    };
  }

  const score = calculateHealthScore(severityCounts);
  const health = getHealthStatus(score);
  const grade = getGrade(score);
  const breakdown = createBreakdown(severityCounts);

  return {
    success: true,
    score,
    health,
    grade,
    breakdown
  };
}

/**
 * @owner mais_tech_one
 * Identify strengths from category counts
 */
function getStrengths(categoryCounts) {
  const strengths = [];

  const allCounts = Object.values(categoryCounts || {});
  if (allCounts.length === 0) {
    strengths.push('No issues detected in any category');
    return strengths;
  }

  const counts = { ...categoryCounts };
  const sorted = Object.entries(counts).sort((a, b) => a[1] - b[1]);

  for (const [category, count] of sorted.slice(0, 3)) {
    if (count === 0) {
      strengths.push(`No ${category} issues`);
    } else if (count <= 2) {
      strengths.push(`Low ${category} count (${count})`);
    }
  }

  return strengths.length > 0 ? strengths : ['Minimal critical issues'];
}

/**
 * @owner mais_tech_one
 * Identify weaknesses from category counts
 */
function getWeaknesses(categoryCounts) {
  const weaknesses = [];

  if (!categoryCounts || typeof categoryCounts !== 'object') {
    return weaknesses;
  }

  const sorted = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]);

  for (const [category, count] of sorted.slice(0, 3)) {
    if (count > 0) {
      weaknesses.push(`High ${category} count (${count})`);
    }
  }

  return weaknesses;
}

/**
 * @owner mais_tech_one
 * Generate recommendations based on assessment
 */
function getRecommendations(severityCounts, categoryCounts) {
  const recommendations = [];

  const critical = severityCounts.critical || 0;
  const high = severityCounts.high || 0;

  if (critical > 0) {
    recommendations.push('Address all critical findings immediately');
  }

  if (high > 5) {
    recommendations.push('Reduce high-severity issues systematically');
  }

  if (categoryCounts && categoryCounts.security > 0) {
    recommendations.push('Focus on security vulnerability remediation');
  }

  if (categoryCounts && categoryCounts.bugs > 5) {
    recommendations.push('Increase test coverage to catch bugs earlier');
  }

  if (recommendations.length === 0) {
    recommendations.push('Continue current practices');
  }

  return recommendations;
}

/**
 * @owner mais_tech_one
 * Determine risk level
 */
function getRiskLevel(severityCounts) {
  const critical = severityCounts.critical || 0;
  const high = severityCounts.high || 0;

  if (critical > 0) return 'critical';
  if (high > 5) return 'high';
  if (high > 0) return 'medium';
  return 'low';
}

/**
 * @owner mais_tech_one
 * Perform full assessment
 */
function assessHealth(severityCounts, categoryCounts) {
  if (!severityCounts || typeof severityCounts !== 'object') {
    return {
      success: false,
      error: 'INVALID-INPUT',
      message: 'Severity counts must be an object'
    };
  }

  const score = calculateHealthScore(severityCounts);
  const health = getHealthStatus(score);
  const grade = getGrade(score);
  const strengths = getStrengths(categoryCounts);
  const weaknesses = getWeaknesses(categoryCounts);
  const recommendations = getRecommendations(severityCounts, categoryCounts);
  const riskLevel = getRiskLevel(severityCounts);

  return {
    success: true,
    score,
    health,
    grade,
    strengths,
    weaknesses,
    recommendations,
    risk_level: riskLevel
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
      case 'calculate':
        output = calculateHealth(args.severityCounts);
        break;

      case 'assess':
        output = assessHealth(args.severityCounts, args.categoryCounts);
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-MODE',
          message: 'Mode must be: calculate or assess'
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
