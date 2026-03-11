#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * smart-defaults.js - Smart Defaults Engine
 * MAIS+ Framework v10.3.2
 *
 * Auto-select conservative mode after timeout,
 * analyze audit results and recommend actions.
 *
 * @version 1.0.0
 * @license MIT
 */

const { readJson } = require('../../shared/file-utils');
const { getProjectRoot } = require('../../shared/project-root');

/**
 * @owner mais_tech_excell
 * Timeout configuration
 */
const TIMEOUT_CONFIG = {
  conservative: 60000, // 60 seconds
  aggressive: 30000,   // 30 seconds
  interactive: 120000  // 2 minutes
};

/**
 * @owner mais_tech_excell
 * Score thresholds for recommendations
 */
const SCORE_THRESHOLDS = {
  excellent: 90,
  good: 75,
  fair: 60,
  poor: 40
};

/**
 * @owner mais_tech_excell
 * Analyze audit results and recommend mode
 *
 * @param {Object} auditResult - Full audit results from token-audit.js
 * @returns {Object} Recommendation with mode and rationale
 */
function analyzeAndRecommend(auditResult) {
  if (!auditResult || typeof auditResult.score !== 'number') {
    return {
      recommended_mode: 'conservative',
      rationale: 'Invalid or missing audit results',
      confidence: 'low'
    };
  }

  const score = auditResult.score;
  const issues = auditResult.issues || [];
  const sessionCount = auditResult.sessions?.total_count || 0;
  const memorySize = auditResult.memory?.total_size || 0;

  // Critical issues detected
  const criticalIssues = issues.filter(i => i.severity === 'CRITICAL');
  const highIssues = issues.filter(i => i.severity === 'HIGH');

  if (criticalIssues.length > 0) {
    return {
      recommended_mode: 'conservative',
      rationale: `Critical issues detected (${criticalIssues.length}). Safe mode required.`,
      confidence: 'high',
      issues: criticalIssues.map(i => i.message),
      urgency: 'high'
    };
  }

  // High score, minimal issues
  if (score >= SCORE_THRESHOLDS.excellent && issues.length <= 2) {
    return {
      recommended_mode: 'interactive',
      rationale: `Excellent score (${score}/100) with minimal issues. Safe for interactive mode.`,
      confidence: 'high',
      suggested_actions: ['Review minor issues', 'Continue monitoring']
    };
  }

  // Good score but some issues
  if (score >= SCORE_THRESHOLDS.good) {
    return {
      recommended_mode: 'conservative',
      rationale: `Good score (${score}/100) but ${issues.length} issues found. Conservative mode recommended.`,
      confidence: 'medium',
      suggested_actions: generateSuggestedActions(auditResult)
    };
  }

  // Fair or poor score
  if (score >= SCORE_THRESHOLDS.fair) {
    return {
      recommended_mode: 'conservative',
      rationale: `Fair score (${score}/100). Issues require attention.`,
      confidence: 'high',
      suggested_actions: generateSuggestedActions(auditResult)
    };
  }

  // Poor score
  return {
    recommended_mode: 'aggressive',
    rationale: `Poor score (${score}/100). Aggressive cleanup recommended.`,
    confidence: 'high',
    suggested_actions: [
      'Archive old session files',
      'Clean memory bloat',
      'Create .claudeignore',
      'Review cascade context'
    ],
    urgency: 'high'
  };
}

/**
 * @owner mais_tech_excell
 * Get default action based on score and issues
 *
 * @param {Object} auditResult - Audit results
 * @returns {Object} Default action with priority
 */
function getDefaultAction(auditResult) {
  if (!auditResult || typeof auditResult.score !== 'number') {
    return {
      action: 'none',
      reason: 'Invalid audit results',
      priority: 0
    };
  }

  const score = auditResult.score;
  const issues = auditResult.issues || [];
  const recommendations = auditResult.recommendations || [];

  // Sort recommendations by priority
  const sortedRecs = recommendations.sort((a, b) => a.priority - b.priority);

  if (sortedRecs.length > 0) {
    const top = sortedRecs[0];
    return {
      action: top.action,
      impact: top.impact,
      priority: top.priority,
      auto_safe: top.priority <= 2
    };
  }

  // Fallback based on score
  if (score >= SCORE_THRESHOLDS.good) {
    return {
      action: 'monitor',
      reason: `Score ${score}/100 is acceptable`,
      priority: 4,
      auto_safe: true
    };
  }

  return {
    action: 'review_manual',
    reason: `Score ${score}/100 requires manual review`,
    priority: 2,
    auto_safe: false
  };
}

/**
 * @owner mais_tech_excell
 * Generate suggested actions from audit results
 *
 * @param {Object} auditResult - Audit results
 * @returns {Array<string>} Suggested actions
 */
function generateSuggestedActions(auditResult) {
  const actions = [];
  const issues = auditResult.issues || [];
  const sessions = auditResult.sessions || {};
  const memory = auditResult.memory || {};
  const claudeignore = auditResult.claudeignore || {};

  // .claudeignore missing or incomplete
  if (!claudeignore.exists) {
    actions.push('Create .claudeignore file (CRITICAL)');
  } else if (claudeignore.recommendations?.length > 0) {
    actions.push(`Add ${claudeignore.recommendations.length} missing .claudeignore patterns`);
  }

  // Session cleanup
  const oldSessions = sessions.by_age?.older_30d || 0;
  if (oldSessions > 0) {
    actions.push(`Archive ${oldSessions} session files older than 30 days`);
  }

  // Memory cleanup
  const memorySizeKB = Math.round((memory.total_size || 0) / 1024);
  if (memorySizeKB > 500) {
    actions.push(`Convert memory files to TOON format (${memorySizeKB}KB detected)`);
  }

  // Memory issues
  if (memory.issues?.length > 0) {
    const highMemoryIssues = memory.issues.filter(i => i.severity === 'HIGH');
    if (highMemoryIssues.length > 0) {
      actions.push(`Fix ${highMemoryIssues.length} critical memory file errors`);
    }
  }

  // Cascade bloat
  const cascadeTokens = auditResult.cascade?.total_tokens || 0;
  if (cascadeTokens > 15000) {
    actions.push('Review CLAUDE.md cascade for token reduction opportunities');
  }

  return actions.length > 0 ? actions : ['No immediate actions required'];
}

/**
 * @owner mais_tech_excell
 * Select timeout based on mode
 *
 * @param {string} mode - Mode (conservative | aggressive | interactive)
 * @returns {number} Timeout in milliseconds
 */
function selectTimeout(mode = 'conservative') {
  switch (mode) {
    case 'aggressive':
      return TIMEOUT_CONFIG.aggressive;
    case 'interactive':
      return TIMEOUT_CONFIG.interactive;
    case 'conservative':
    default:
      return TIMEOUT_CONFIG.conservative;
  }
}

/**
 * @owner mais_tech_excell
 * Check if auto-action is safe
 *
 * @param {Object} auditResult - Audit results
 * @param {string} proposedAction - Action being considered
 * @returns {boolean} True if action is safe to execute automatically
 */
function isAutoActionSafe(auditResult, proposedAction) {
  const score = auditResult?.score || 0;

  // Never auto-execute on low scores
  if (score < SCORE_THRESHOLDS.fair) {
    return false;
  }

  // Safe actions
  const safeActions = [
    'monitor',
    'archive_sessions',
    'create_ignore',
    'convert_toon'
  ];

  // Check if action is in safe list
  if (safeActions.some(safe => proposedAction.toLowerCase().includes(safe))) {
    return true;
  }

  // Check recommendation priority
  const defaultAction = getDefaultAction(auditResult);
  return defaultAction.auto_safe === true;
}

/**
 * @owner mais_tech_excell
 * Get mode description
 *
 * @param {string} mode - Mode name
 * @returns {Object} Mode configuration
 */
function getModeConfig(mode) {
  const modes = {
    conservative: {
      name: 'Conservative',
      description: 'Safe mode with manual confirmation for all actions',
      timeout: TIMEOUT_CONFIG.conservative,
      auto_actions: false
    },
    aggressive: {
      name: 'Aggressive',
      description: 'Fast mode with automatic cleanup actions',
      timeout: TIMEOUT_CONFIG.aggressive,
      auto_actions: true
    },
    interactive: {
      name: 'Interactive',
      description: 'Prompt for each action with detailed explanations',
      timeout: TIMEOUT_CONFIG.interactive,
      auto_actions: false
    }
  };

  return modes[mode] || modes.conservative;
}

/**
 * @owner mais_tech_excell
 * CLI entry point
 */
async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
MAIS+ Smart Defaults Engine v1.0.0

Usage:
  node smart-defaults.js <audit-results.json> [OPTIONS]

Arguments:
  audit-results.json  Path to audit results JSON file

Options:
  --mode <MODE>       Force mode (conservative|aggressive|interactive)
  --timeout           Show timeout for recommended mode
  --actions           Show suggested actions
  --safe              Check if action is auto-safe
  --help, -h          Show this help

Examples:
  node smart-defaults.js audit-results.json
  node smart-defaults.js audit-results.json --mode conservative --actions
`);
    process.exit(0);
  }

  const auditPath = args[0];
  if (!auditPath) {
    console.error('Error: audit-results.json path required');
    process.exit(1);
  }

  try {
    const auditResult = readJson(auditPath);
    const mode = (() => {
      const idx = args.indexOf('--mode');
      return idx >= 0 ? args[idx + 1] : null;
    })();

    // Analyze and recommend
    const recommendation = analyzeAndRecommend(auditResult);
    const selectedMode = mode || recommendation.recommended_mode;
    const modeConfig = getModeConfig(selectedMode);

    console.log(JSON.stringify({
      audit_score: auditResult.score,
      audit_grade: auditResult.grade,
      recommended_mode: recommendation.recommended_mode,
      selected_mode: selectedMode,
      mode_config: modeConfig,
      rationale: recommendation.rationale,
      confidence: recommendation.confidence,
      timeout_ms: selectTimeout(selectedMode),
      default_action: getDefaultAction(auditResult),
      suggested_actions: recommendation.suggested_actions || generateSuggestedActions(auditResult)
    }, null, 2));

    process.exit(0);

  } catch (e) {
    console.error(`Error: ${e.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  analyzeAndRecommend,
  getDefaultAction,
  generateSuggestedActions,
  selectTimeout,
  isAutoActionSafe,
  getModeConfig,
  TIMEOUT_CONFIG,
  SCORE_THRESHOLDS
};
