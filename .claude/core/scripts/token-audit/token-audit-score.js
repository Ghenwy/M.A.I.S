#!/usr/bin/env node
/**
 * token-audit-score.js - scoring and recommendations for the token audit.
 *
 * Pure functions over the results of the audit sections (cascade, memory, sessions,
 * claudeignore). Split out of token-audit.js to keep that module under the size gate.
 */

'use strict';

/**
 * P5: Calculate overall score
 */
function calculateScore(results) {
  let score = 100;
  const issues = [];

  // Cascade contribution (max -10)
  const cascadeTokens = results.cascade?.total_tokens || 0;
  if (cascadeTokens > 15000) {
    score -= 10;
    issues.push({ severity: 'LOW', message: 'Cascade context exceeds 15K tokens' });
  } else if (cascadeTokens > 10000) {
    score -= 5;
    issues.push({ severity: 'LOW', message: 'Cascade context above 10K tokens' });
  }

  // Memory contribution (max -20)
  const memorySize = results.memory?.total_size || 0;
  if (memorySize > 1024 * 1024) { // > 1MB
    score -= 20;
    issues.push({ severity: 'HIGH', message: 'Memory files exceed 1MB' });
  } else if (memorySize > 512 * 1024) { // > 512KB
    score -= 10;
    issues.push({ severity: 'MEDIUM', message: 'Memory files exceed 512KB' });
  }

  // Sessions contribution (max -20)
  const sessionCount = results.sessions?.total_count || 0;
  if (sessionCount > 50) {
    score -= 20;
    issues.push({ severity: 'HIGH', message: `${sessionCount} session files accumulated` });
  } else if (sessionCount > 20) {
    score -= 10;
    issues.push({ severity: 'MEDIUM', message: `${sessionCount} session files found` });
  }

  // .claudeignore contribution (max -25)
  if (!results.claudeignore?.exists) {
    score -= 25;
    issues.push({ severity: 'CRITICAL', message: '.claudeignore missing' });
  } else if (results.claudeignore?.recommendations?.length > 3) {
    score -= 10;
    issues.push({ severity: 'MEDIUM', message: '.claudeignore incomplete' });
  }

  // Memory issues
  if (results.memory?.issues?.length > 0) {
    for (const issue of results.memory.issues) {
      if (issue.severity === 'HIGH') score -= 5;
      else if (issue.severity === 'MEDIUM') score -= 2;
    }
  }

  // Clamp score
  score = Math.max(0, Math.min(100, score));

  // Determine grade
  let grade = 'F';
  if (score >= 90) grade = 'A';
  else if (score >= 80) grade = 'B';
  else if (score >= 70) grade = 'C';
  else if (score >= 60) grade = 'D';

  return {
    score: score,
    grade: grade,
    issues: issues,
    recommendations: generateRecommendations(results, issues)
  };
}

/**
 * Generate prioritized recommendations
 */
function generateRecommendations(results, issues) {
  const recs = [];

  // Critical: .claudeignore
  if (!results.claudeignore?.exists) {
    recs.push({ priority: 1, action: 'Create .claudeignore', impact: '+25 points' });
  }

  // High: Session archival
  const older30d = results.sessions?.by_age?.older_30d || 0;
  if (results.sessions?.total_count > 20 && older30d > 0) {
    recs.push({
      priority: 2,
      action: `Archive ${older30d} sessions older than 30 days`,
      impact: `-${Math.round(older30d * 0.5)}KB context`
    });
  }

  // Medium: Memory cleanup
  if (results.memory?.total_size > 512 * 1024) {
    recs.push({
      priority: 3,
      action: 'Convert memory files to TOON format',
      impact: '-30-50% memory size'
    });
  }

  // Low: Pattern recommendations
  if (results.claudeignore?.recommendations?.length > 0) {
    recs.push({
      priority: 4,
      action: 'Add missing .claudeignore patterns',
      impact: 'Reduce context scanning'
    });
  }

  return recs;
}

module.exports = {
  calculateScore,
  generateRecommendations
};
