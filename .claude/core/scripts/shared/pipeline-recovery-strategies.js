#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Recovery Strategies v1.0
 * Recovery strategy selection and analysis
 *
 * Implements 5 recovery strategies: RETRY, SKIP, SIMPLIFY, ROLLBACK, ESCALATE.
 * Analyzes current state and recommends appropriate recovery action.
 *
 * @module pipeline-recovery-strategies
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('./file-utils');
const { getProjectRoot } = require('./project-root');

// Project root detection
const PROJECT_ROOT = getProjectRoot();

/**
 * Recovery strategy constants
 */
const RECOVERY_STRATEGIES = {
  RETRY: 'RETRY',
  SKIP: 'SKIP',
  SIMPLIFY: 'SIMPLIFY',
  ROLLBACK: 'ROLLBACK',
  ESCALATE: 'ESCALATE'
};

/**
 * Steps that CANNOT be skipped (core steps)
 */
const CORE_STEPS = ['prd', 'plan', 'exec'];

/**
 * Steps that CAN be skipped (non-core)
 */
const SKIPPABLE_STEPS = ['analyst', 'fixer', 'verify'];

/**
 * Default thresholds
 */
const DEFAULT_THRESHOLDS = {
  max_iterations: 5,
  max_retries: 3,
  stagnation_threshold: 3
};

/**
 * Load state from file
 *
 * @param {string} statePath - Path to state file
 * @returns {Object|null} Parsed state or null
 */
function loadState(statePath) {
  const fullPath = path.isAbsolute(statePath)
    ? statePath
    : path.join(PROJECT_ROOT, statePath);

  if (!fs.existsSync(fullPath)) {
    return null;
  }

  try {
    return readJson(fullPath);
  } catch (e) {
    return null;
  }
}

/**
 * Check if RETRY strategy is available
 *
 * @param {number} stepRetries - Current retry count
 * @param {number} maxRetries - Maximum retries
 * @returns {Object} Strategy check result
 */
function checkRetryStrategy(stepRetries, maxRetries) {
  const available = stepRetries < maxRetries;
  return {
    strategy: RECOVERY_STRATEGIES.RETRY,
    available,
    reason: available
      ? `Step has ${stepRetries}/${maxRetries} retries`
      : `Max retries reached (${stepRetries}/${maxRetries})`,
    priority: 1
  };
}

/**
 * Check if SKIP strategy is available
 *
 * @param {string} step - Step name
 * @returns {Object} Strategy check result
 */
function checkSkipStrategy(step) {
  const isSkippable = SKIPPABLE_STEPS.includes(step);
  const isCore = CORE_STEPS.includes(step);
  const available = isSkippable && !isCore;
  return {
    strategy: RECOVERY_STRATEGIES.SKIP,
    available,
    reason: available
      ? `Step '${step}' is skippable (non-core)`
      : isCore
        ? `Step '${step}' is CORE (cannot skip)`
        : `Step '${step}' is not skippable`,
    priority: 2
  };
}

/**
 * Check if SIMPLIFY strategy is available
 *
 * @param {string} scope - Current scope
 * @param {number} stagnationCount - Stagnation count
 * @returns {Object} Strategy check result
 */
function checkSimplifyStrategy(scope, stagnationCount) {
  const canSimplify = ['MVP+', 'MVP'].includes(scope) || stagnationCount >= 2;
  const simplifiedScope = scope === 'MVP+' ? 'MVP' : 'PoC';
  return {
    strategy: RECOVERY_STRATEGIES.SIMPLIFY,
    available: canSimplify,
    reason: canSimplify
      ? `Scope can be simplified from ${scope} to ${simplifiedScope}`
      : `Scope '${scope}' cannot be simplified further`,
    newScope: simplifiedScope,
    priority: 3
  };
}

/**
 * Get recommendation text for action
 *
 * @param {string} action - Recovery action
 * @param {string} step - Current step
 * @returns {string} Recommendation text
 */
function getActionRecommendation(action, step) {
  const recommendations = {
    [RECOVERY_STRATEGIES.RETRY]: `Retry step '${step}' with same parameters`,
    [RECOVERY_STRATEGIES.SKIP]: `Skip step '${step}' and continue to next`,
    [RECOVERY_STRATEGIES.SIMPLIFY]: 'Reduce scope and retry with simpler requirements',
    [RECOVERY_STRATEGIES.ROLLBACK]: 'Revert to previous working state and retry',
    [RECOVERY_STRATEGIES.ESCALATE]: 'Escalate to human intervention required'
  };
  return recommendations[action] || 'Unknown action';
}

/**
 * Get next step for action
 *
 * @param {string} action - Recovery action
 * @param {string} currentStep - Current step
 * @returns {string} Next step
 */
function getNextStepForAction(action, currentStep) {
  const stepOrder = ['prd', 'plan', 'exec', 'analyst', 'fixer', 'verify'];
  const currentIndex = stepOrder.indexOf(currentStep);

  switch (action) {
    case RECOVERY_STRATEGIES.RETRY:
      return currentStep; // Same step
    case RECOVERY_STRATEGIES.SKIP:
      return currentIndex < stepOrder.length - 1 ? stepOrder[currentIndex + 1] : 'D6';
    case RECOVERY_STRATEGIES.SIMPLIFY:
      return 'D4'; // Back to analyst with simplified scope
    case RECOVERY_STRATEGIES.ROLLBACK:
      return 'D4'; // Back to analyst after rollback
    case RECOVERY_STRATEGIES.ESCALATE:
      return 'D8'; // Escalate/abort step
    default:
      return currentStep;
  }
}

module.exports = {
  RECOVERY_STRATEGIES,
  CORE_STEPS,
  SKIPPABLE_STEPS,
  DEFAULT_THRESHOLDS,
  loadState,
  checkRetryStrategy,
  checkSkipStrategy,
  checkSimplifyStrategy,
  getActionRecommendation,
  getNextStepForAction
};
