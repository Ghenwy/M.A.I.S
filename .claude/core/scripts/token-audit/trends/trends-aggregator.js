'use strict';
/**
 * @owner mais_tech_excell
 * trends-aggregator.js - Token Usage Aggregation and Trend Calculation
 * v1.0.0
 *
 * Purpose: Aggregate token audit results and calculate trends over time.
 *
 * Usage:
 *   const { aggregate, calculateTrends, categorizeUsage } = require('./trends-aggregator');
 *   const aggregated = aggregate(auditResults);
 *   const trends = calculateTrends(historicalData);
 *
 * Dependencies: None (pure functions)
 */

/**
 * Aggregate audit results into category summaries
 *
 * @param {Object} results - Audit results from token-audit.js
 * @param {Object} results.cascade - Cascade audit results
 * @param {Object} results.memory - Memory audit results
 * @param {Object} results.sessions - Sessions audit results
 * @returns {Object} Aggregated data by category
 */
function aggregate(results) {
  const aggregated = {};

  for (const [category, data] of Object.entries(results)) {
    if (!data || typeof data !== 'object') continue;

    aggregated[category] = {
      category,
      tokens: extractTotalTokens(data),
      files_count: extractFilesCount(data),
      metadata: extractMetadata(data)
    };
  }

  return aggregated;
}

/**
 * Extract total tokens from audit result
 *
 * @param {Object} data - Audit result data
 * @returns {number} Total tokens
 */
function extractTotalTokens(data) {
  if (data.total_tokens !== undefined) return data.total_tokens;
  if (data.tokens !== undefined) return data.tokens;
  if (data.size !== undefined) return data.size;
  if (Array.isArray(data.files)) {
    return data.files.reduce((sum, f) => sum + (f.tokens || 0), 0);
  }
  return 0;
}

/**
 * Extract files count from audit result
 *
 * @param {Object} data - Audit result data
 * @returns {number} Files count
 */
function extractFilesCount(data) {
  if (data.files_count !== undefined) return data.files_count;
  if (data.total_files !== undefined) return data.total_files;
  if (Array.isArray(data.files)) return data.files.length;
  if (Array.isArray(data.files)) return data.files.length;
  return 0;
}

/**
 * Extract metadata from audit result
 *
 * @param {Object} data - Audit result data
 * @returns {Object} Metadata object
 */
function extractMetadata(data) {
  const metadata = {};

  if (data.healthy !== undefined) metadata.healthy = data.healthy;
  if (data.over_limit !== undefined) metadata.over_limit = data.over_limit;
  if (data.max_limit !== undefined) metadata.max_limit = data.max_limit;
  if (data.errors && data.errors.length > 0) metadata.errors = data.errors;
  if (data.warnings && data.warnings.length > 0) metadata.warnings = data.warnings;

  return Object.keys(metadata).length > 0 ? metadata : null;
}

/**
 * Calculate trends from historical data
 *
 * @param {Array} historical - Array of historical snapshots
 * @returns {Object} Trend analysis by category
 */
function calculateTrends(historical) {
  if (!Array.isArray(historical) || historical.length === 0) {
    return {};
  }

  const byCategory = groupByCategory(historical);
  const trends = {};

  for (const [category, snapshots] of Object.entries(byCategory)) {
    if (snapshots.length < 2) {
      trends[category] = {
        category,
        current: snapshots[0]?.tokens || 0,
        previous: 0,
        delta_percent: 0,
        direction: 'stable',
        trend: 'insufficient_data'
      };
      continue;
    }

    const sorted = [...snapshots].sort((a, b) =>
      new Date(a.timestamp) - new Date(b.timestamp)
    );

    const current = sorted[sorted.length - 1].tokens;
    const previous = sorted[sorted.length - 2].tokens;
    const delta = calculateDelta(current, previous);

    // Calculate moving average (last 5 or all if less)
    const recentTokens = sorted.slice(-5).map(s => s.tokens);
    const avg = recentTokens.reduce((a, b) => a + b, 0) / recentTokens.length;

    // Determine trend direction
    const direction = delta.delta_percent > 5 ? 'increasing' :
                      delta.delta_percent < -5 ? 'decreasing' : 'stable';

    // Predict trend (simple linear regression)
    const trend = predictTrend(recentTokens);

    trends[category] = {
      category,
      current,
      previous,
      avg,
      delta_percent: delta.delta_percent,
      direction,
      trend,
      snapshots_count: sorted.length
    };
  }

  return trends;
}

/**
 * Group snapshots by category
 *
 * @param {Array} snapshots - Array of snapshots
 * @returns {Object} Grouped by category
 */
function groupByCategory(snapshots) {
  const grouped = {};

  for (const snapshot of snapshots) {
    const category = snapshot.category;
    if (!grouped[category]) {
      grouped[category] = [];
    }
    grouped[category].push(snapshot);
  }

  return grouped;
}

/**
 * Calculate percentage delta between current and previous values
 *
 * @param {number} current - Current value
 * @param {number} previous - Previous value
 * @returns {Object} Delta object with percentage and absolute values
 */
function calculateDelta(current, previous) {
  if (previous === 0) {
    return {
      delta_percent: current > 0 ? 100 : 0,
      delta_absolute: current,
      direction: current > 0 ? 'increased' : 'stable'
    };
  }

  const delta_percent = ((current - previous) / previous) * 100;
  const delta_absolute = current - previous;

  return {
    delta_percent: Math.round(delta_percent * 10) / 10,
    delta_absolute,
    direction: delta_absolute > 0 ? 'increased' :
                delta_absolute < 0 ? 'decreased' : 'stable'
  };
}

/**
 * Predict trend using simple linear regression
 *
 * @param {Array} values - Array of numeric values
 * @returns {string} Trend prediction
 */
function predictTrend(values) {
  if (values.length < 3) return 'insufficient_data';

  const n = values.length;
  const xSum = (n * (n - 1)) / 2;
  const ySum = values.reduce((a, b) => a + b, 0);
  const xySum = values.reduce((sum, y, x) => sum + x * y, 0);
  const x2Sum = (n * (n - 1) * (2 * n - 1)) / 6;

  const slope = (n * xySum - xSum * ySum) / (n * x2Sum - xSum * xSum);
  const avg = ySum / n;

  // Classify trend based on slope relative to average
  const slopePercent = (slope / avg) * 100;

  if (slopePercent > 10) return 'strong_growth';
  if (slopePercent > 3) return 'moderate_growth';
  if (slopePercent < -10) return 'strong_decline';
  if (slopePercent < -3) return 'moderate_decline';
  return 'stable';
}

/**
 * Categorize token usage by severity level
 *
 * @param {number} tokens - Token count
 * @param {number} limit - Token limit (default: 200000)
 * @returns {Object} Severity category
 */
function categorizeUsage(tokens, limit = 200000) {
  const percent = (tokens / limit) * 100;

  let category, color, action;

  if (percent >= 100) {
    category = 'critical';
    color = 'red';
    action = 'immediate_cleanup_required';
  } else if (percent >= 90) {
    category = 'high';
    color = 'orange';
    action = 'cleanup_recommended';
  } else if (percent >= 75) {
    category = 'medium';
    color = 'yellow';
    action = 'monitor_closely';
  } else if (percent >= 50) {
    category = 'moderate';
    color = 'blue';
    action = 'normal';
  } else {
    category = 'low';
    color = 'green';
    action = 'healthy';
  }

  return {
    tokens,
    limit,
    percent: Math.round(percent * 10) / 10,
    category,
    color,
    action,
    remaining: limit - tokens
  };
}

/**
 * Generate summary statistics for multiple categories
 *
 * @param {Array} snapshots - Array of snapshots
 * @returns {Object} Summary statistics
 */
function generateSummary(snapshots) {
  if (!Array.isArray(snapshots) || snapshots.length === 0) {
    return {
      total_tokens: 0,
      total_snapshots: 0,
      categories: 0,
      latest_timestamp: null
    };
  }

  const totalTokens = snapshots.reduce((sum, s) => sum + (s.tokens || 0), 0);
  const categories = new Set(snapshots.map(s => s.category)).size;
  const latestTimestamp = snapshots
    .map(s => new Date(s.timestamp))
    .sort((a, b) => b - a)[0];

  return {
    total_tokens: totalTokens,
    total_snapshots: snapshots.length,
    categories: categories,
    latest_timestamp: latestTimestamp?.toISOString() || null
  };
}

/**
 * Find anomalies in token usage (sudden spikes or drops)
 *
 * @param {Array} snapshots - Array of snapshots sorted by timestamp
 * @param {number} threshold - Threshold percentage for anomaly (default: 50)
 * @returns {Array} Array of anomalies detected
 */
function detectAnomalies(snapshots, threshold = 50) {
  if (!Array.isArray(snapshots) || snapshots.length < 2) {
    return [];
  }

  const anomalies = [];

  for (let i = 1; i < snapshots.length; i++) {
    const current = snapshots[i].tokens || 0;
    const previous = snapshots[i - 1].tokens || 0;

    if (previous === 0) continue;

    const delta = Math.abs((current - previous) / previous) * 100;

    if (delta >= threshold) {
      anomalies.push({
        timestamp: snapshots[i].timestamp,
        category: snapshots[i].category,
        current,
        previous,
        delta_percent: Math.round(delta * 10) / 10,
        type: current > previous ? 'spike' : 'drop'
      });
    }
  }

  return anomalies;
}

module.exports = {
  aggregate,
  calculateTrends,
  categorizeUsage,
  calculateDelta,
  generateSummary,
  detectAnomalies
};
