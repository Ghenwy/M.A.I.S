'use strict';
/**
 * @owner mais_tech_excell
 * risk-indicators.js - Risk Assessment for File Age
 * v1.0.0
 *
 * Calculates risk levels based on file age and provides recommendations.
 * Part of the Token Audit Age Analysis System.
 *
 * Risk Levels:
 *   LOW:      < 7 days  (Green)  - Files are fresh
 *   MEDIUM:   7-30 days (Yellow) - Files may need review
 *   HIGH:     30-90 days (Orange) - Archive candidates
 *   CRITICAL: > 90 days (Red)    - Archive priority
 */

const riskConfig = {
  LOW: {
    maxDays: 7,
    color: '#22c55e',
    colorName: 'mais-green',
    label: 'Low Risk',
    recommendation: 'Keep - Files are fresh and actively maintained'
  },
  MEDIUM: {
    maxDays: 30,
    color: '#eab308',
    colorName: 'mais-lime',
    label: 'Medium Risk',
    recommendation: 'Review - Consider if still needed'
  },
  HIGH: {
    maxDays: 90,
    color: '#f97316',
    colorName: 'mais-orange',
    label: 'High Risk',
    recommendation: 'Archive Candidate - Move to cold storage'
  },
  CRITICAL: {
    maxDays: Infinity,
    color: '#dc2626',
    colorName: 'mais-navy',
    label: 'Critical Risk',
    recommendation: 'Archive Priority - Immediate archival recommended'
  }
};

/**
 * Calculate risk level based on file age
 *
 * @param {number} age - Age in days
 * @param {string} category - File category (optional)
 * @returns {string} Risk level (LOW, MEDIUM, HIGH, CRITICAL)
 */
function calculateRisk(age, category = null) {
  if (age < 0) {
    throw new Error('RISK-AGE-001: Age cannot be negative');
  }

  if (age <= riskConfig.LOW.maxDays) {
    return 'LOW';
  } else if (age <= riskConfig.MEDIUM.maxDays) {
    return 'MEDIUM';
  } else if (age <= riskConfig.HIGH.maxDays) {
    return 'HIGH';
  } else {
    return 'CRITICAL';
  }
}

/**
 * Get risk color for display
 *
 * @param {string} level - Risk level
 * @returns {string} Hex color code
 */
function getRiskColor(level) {
  return riskConfig[level]?.color || '#64748b';
}

/**
 * Get risk color name (MAIS+ standard)
 *
 * @param {string} level - Risk level
 * @returns {string} MAIS+ color name
 */
function getRiskColorName(level) {
  return riskConfig[level]?.colorName || 'mais-sky';
}

/**
 * Get risk recommendation
 *
 * @param {string} level - Risk level
 * @returns {string} Action recommendation
 */
function getRiskRecommendation(level) {
  return riskConfig[level]?.recommendation || 'No recommendation available';
}

/**
 * Get risk label
 *
 * @param {string} level - Risk level
 * @returns {string} Human-readable label
 */
function getRiskLabel(level) {
  return riskConfig[level]?.label || 'Unknown Risk';
}

/**
 * Calculate aggregate risk score for a collection of files
 *
 * @param {Array} files - Array of file objects with age_days property
 * @returns {number} Aggregate risk score (0-1)
 */
function aggregateRisk(files) {
  if (!files || files.length === 0) {
    return 0;
  }

  const riskWeights = {
    LOW: 0,
    MEDIUM: 0.25,
    HIGH: 0.5,
    CRITICAL: 1
  };

  let totalRisk = 0;

  for (const file of files) {
    const risk = calculateRisk(file.age_days);
    totalRisk += riskWeights[risk];
  }

  return totalRisk / files.length;
}

/**
 * Get risk distribution for a collection of files
 *
 * @param {Array} files - Array of file objects with age_days property
 * @returns {object} Count of files by risk level
 */
function getRiskDistribution(files) {
  const distribution = {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
    total: files.length
  };

  for (const file of files) {
    const risk = calculateRisk(file.age_days);
    distribution[risk.toLowerCase()]++;
  }

  return distribution;
}

/**
 * Generate recommendations based on risk analysis
 *
 * @param {object} distribution - Risk distribution from getRiskDistribution
 * @param {number} aggregateScore - Aggregate risk score
 * @returns {Array<string>} List of recommendations
 */
function generateRecommendations(distribution, aggregateScore) {
  const recommendations = [];

  if (distribution.critical > 0) {
    recommendations.push(`Archive ${distribution.critical} critical files immediately (> 90 days)`);
  }

  if (distribution.high > 0) {
    recommendations.push(`Move ${distribution.high} high-risk files to cold storage (30-90 days)`);
  }

  if (distribution.medium > 10) {
    recommendations.push(`Review ${distribution.medium} medium-risk files for relevance (7-30 days)`);
  }

  if (aggregateScore > 0.5) {
    recommendations.push(`High aggregate risk (${(aggregateScore * 100).toFixed(1)}%) - Consider comprehensive archival`);
  }

  if (aggregateScore < 0.2 && distribution.total > 0) {
    recommendations.push('Low risk - Files are generally fresh and well-maintained');
  }

  if (recommendations.length === 0) {
    recommendations.push('No immediate action required');
  }

  return recommendations;
}

/**
 * Get full risk report for a file collection
 *
 * @param {Array} files - Array of file objects with age_days property
 * @returns {object} Complete risk analysis
 */
function getRiskReport(files) {
  const distribution = getRiskDistribution(files);
  const aggregateScore = aggregateRisk(files);
  const recommendations = generateRecommendations(distribution, aggregateScore);

  return {
    by_risk: distribution,
    aggregate_risk_score: aggregateScore,
    aggregate_risk_percentage: (aggregateScore * 100).toFixed(1) + '%',
    risk_level: getRiskLevelFromScore(aggregateScore),
    recommendations,
    risk_breakdown: {
      low: {
        count: distribution.low,
        percentage: distribution.total > 0
          ? ((distribution.low / distribution.total) * 100).toFixed(1) + '%'
          : '0%',
        color: riskConfig.LOW.color,
        action: riskConfig.LOW.recommendation
      },
      medium: {
        count: distribution.medium,
        percentage: distribution.total > 0
          ? ((distribution.medium / distribution.total) * 100).toFixed(1) + '%'
          : '0%',
        color: riskConfig.MEDIUM.color,
        action: riskConfig.MEDIUM.recommendation
      },
      high: {
        count: distribution.high,
        percentage: distribution.total > 0
          ? ((distribution.high / distribution.total) * 100).toFixed(1) + '%'
          : '0%',
        color: riskConfig.HIGH.color,
        action: riskConfig.HIGH.recommendation
      },
      critical: {
        count: distribution.critical,
        percentage: distribution.total > 0
          ? ((distribution.critical / distribution.total) * 100).toFixed(1) + '%'
          : '0%',
        color: riskConfig.CRITICAL.color,
        action: riskConfig.CRITICAL.recommendation
      }
    }
  };
}

/**
 * Get risk level label from aggregate score
 *
 * @param {number} score - Aggregate risk score (0-1)
 * @returns {string} Risk level label
 */
function getRiskLevelFromScore(score) {
  if (score < 0.2) return 'LOW';
  if (score < 0.5) return 'MEDIUM';
  if (score < 0.75) return 'HIGH';
  return 'CRITICAL';
}

/**
 * Attach risk information to file objects
 *
 * @param {Array} files - Array of file objects with age_days property
 * @returns {Array} Files with risk information attached
 */
function attachRiskInfo(files) {
  return files.map(file => {
    const risk = calculateRisk(file.age_days);
    return {
      ...file,
      risk,
      risk_color: getRiskColor(risk),
      risk_label: getRiskLabel(risk),
      risk_recommendation: getRiskRecommendation(risk)
    };
  });
}

module.exports = {
  calculateRisk,
  getRiskColor,
  getRiskColorName,
  getRiskRecommendation,
  getRiskLabel,
  aggregateRisk,
  getRiskDistribution,
  generateRecommendations,
  getRiskReport,
  getRiskLevelFromScore,
  attachRiskInfo
};
