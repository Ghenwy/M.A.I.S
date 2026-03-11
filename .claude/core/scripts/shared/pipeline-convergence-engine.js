#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Convergence Engine v1.0
 * Convergence logic and recovery decision making
 *
 * Implements full convergence check from state file.
 * Selects appropriate recovery strategy based on current state.
 *
 * @module pipeline-convergence-engine
 */

const { computeSignature } = require('./pipeline-signature-engine');
const {
  loadState,
  checkRetryStrategy,
  checkSkipStrategy,
  checkSimplifyStrategy,
  getActionRecommendation,
  getNextStepForAction,
  RECOVERY_STRATEGIES,
  DEFAULT_THRESHOLDS
} = require('./pipeline-recovery-strategies');

/**
 * Default stagnation threshold
 */
const DEFAULT_STAGNATION_THRESHOLD = 3;

/**
 * Decide recovery action based on current state
 *
 * Implements 5 recovery strategies: RETRY, SKIP, SIMPLIFY, ROLLBACK, ESCALATE.
 * Analyzes pipeline state and recommends appropriate action.
 *
 * @param {string} statePath - Path to state file
 * @param {string} step - Current step name
 * @param {string} errorMessage - Error message (optional)
 * @returns {Object} Recovery decision result
 */
function decideRecoveryAction(statePath, step, errorMessage) {
  const state = loadState(statePath);

  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  if (!step) {
    return {
      success: false,
      error: 'MISSING-STEP',
      message: 'Step is required for recovery decision'
    };
  }

  const loopControl = state.context?.pipeline_loop_control || {};
  const steps = state.steps || {};
  const stepData = steps[step] || {};

  const currentIteration = loopControl.current_iteration || 0;
  const maxIterations = loopControl.max_iterations || DEFAULT_THRESHOLDS.max_iterations;
  const stagnationCount = loopControl.stagnation_count || 0;
  const stagnationThreshold = loopControl.stagnation_threshold || DEFAULT_STAGNATION_THRESHOLD;
  const stepRetries = stepData.retries || 0;
  const maxRetries = state.metadata?.options?.max_retries || DEFAULT_THRESHOLDS.max_retries;

  // Collect strategies
  const attempts = [];
  const retryStrat = checkRetryStrategy(stepRetries, maxRetries);
  const skipStrat = checkSkipStrategy(step);
  const scope = state.metadata?.scope || 'MVP';
  const simplifyStrat = checkSimplifyStrategy(scope, stagnationCount);

  attempts.push(retryStrat);
  attempts.push(skipStrat);
  attempts.push(simplifyStrat);

  // STRATEGY 4: ROLLBACK
  const hasHistory = (state.history || []).length > 1;
  const hasRegression = stagnationCount >= stagnationThreshold;
  attempts.push({
    strategy: RECOVERY_STRATEGIES.ROLLBACK,
    available: hasHistory,
    reason: hasHistory
      ? (hasRegression ? 'Stagnation detected - rollback recommended' : 'History available for rollback')
      : 'No history available for rollback',
    priority: 4
  });

  // STRATEGY 5: ESCALATE
  const maxIterationsReached = currentIteration >= maxIterations;
  const allExhausted = stepRetries >= maxRetries && !skipStrat.available && !simplifyStrat.available;
  attempts.push({
    strategy: RECOVERY_STRATEGIES.ESCALATE,
    available: true,
    reason: maxIterationsReached
      ? `Max iterations reached (${currentIteration}/${maxIterations})`
      : allExhausted
        ? 'All recovery strategies exhausted'
        : 'Available as fallback',
    priority: 5
  });

  // Select action
  let selectedAction = null;
  let selectedReason = null;

  if (maxIterationsReached) {
    selectedAction = RECOVERY_STRATEGIES.ESCALATE;
    selectedReason = `Max iterations reached (${currentIteration}/${maxIterations}) - escalating`;
  } else if (retryStrat.available) {
    selectedAction = RECOVERY_STRATEGIES.RETRY;
    selectedReason = 'Retry available - step has remaining retries';
  } else if (skipStrat.available && stepRetries >= maxRetries) {
    selectedAction = RECOVERY_STRATEGIES.SKIP;
    selectedReason = 'Skip available - max retries exhausted, step is skippable';
  } else if (simplifyStrat.available && stepRetries >= maxRetries && !skipStrat.available) {
    selectedAction = RECOVERY_STRATEGIES.SIMPLIFY;
    selectedReason = `Simplify available - reducing scope to ${simplifyStrat.newScope}`;
  } else if (hasHistory && hasRegression) {
    selectedAction = RECOVERY_STRATEGIES.ROLLBACK;
    selectedReason = 'Rollback available - stagnation detected';
  } else if (allExhausted) {
    selectedAction = RECOVERY_STRATEGIES.ESCALATE;
    selectedReason = 'All strategies exhausted - escalating';
  }

  // Build response
  return {
    success: true,
    action: selectedAction,
    reason: selectedReason,
    step: step,
    step_retries: stepRetries,
    max_retries: maxRetries,
    current_iteration: currentIteration,
    max_iterations: maxIterations,
    stagnation_count: stagnationCount,
    stagnation_threshold: stagnationThreshold,
    strategies_tried: attempts.sort((a, b) => a.priority - b.priority),
    recommendation: getActionRecommendation(selectedAction, step),
    next_step: getNextStepForAction(selectedAction, step)
  };
}

/**
 * Full convergence check from state file
 *
 * @param {string} statePath - Path to state file
 * @returns {Object} Convergence check result
 */
function checkConvergence(statePath) {
  const state = loadState(statePath);

  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  const loopControl = state.context?.pipeline_loop_control || {};
  const metrics = state.context?.verify_results || {};

  const currentIteration = loopControl.current_iteration || 0;
  const maxIterations = loopControl.max_iterations || DEFAULT_THRESHOLDS.max_iterations;
  const stagnationCount = loopControl.stagnation_count || 0;
  const stagnationThreshold = loopControl.stagnation_threshold || DEFAULT_STAGNATION_THRESHOLD;

  // Compute current signature
  const currentSig = computeSignature(
    metrics.build_passed,
    metrics.tests_passed,
    loopControl.last_error_signature
  );

  // Check stop conditions
  const stopReasons = [];

  // 1. All checks pass
  if (metrics.build_passed && metrics.tests_passed) {
    stopReasons.push({
      type: 'all_checks_pass',
      action: 'SUCCESS'
    });
  }

  // 2. Max iterations reached
  if (currentIteration >= maxIterations) {
    stopReasons.push({
      type: 'max_iterations',
      current: currentIteration,
      max: maxIterations,
      action: 'ESCALATE'
    });
  }

  // 3. Stagnation detected
  if (stagnationCount >= stagnationThreshold) {
    stopReasons.push({
      type: 'stagnation',
      count: stagnationCount,
      threshold: stagnationThreshold,
      action: 'ESCALATE'
    });
  }

  // 4. Same error twice
  if (loopControl.last_error_signature &&
      loopControl.last_error_signature === loopControl.last_iteration_reason) {
    stopReasons.push({
      type: 'same_error_twice',
      signature: loopControl.last_error_signature,
      action: 'ESCALATE'
    });
  }

  // Determine action
  let action = 'CONTINUE';
  let shouldStop = false;

  if (stopReasons.some(r => r.action === 'SUCCESS')) {
    action = 'SUCCESS';
    shouldStop = true;
  } else if (stopReasons.some(r => r.action === 'ESCALATE')) {
    action = 'ESCALATE';
    shouldStop = true;
  }

  return {
    success: true,
    action: action,
    should_stop: shouldStop,
    current_iteration: currentIteration,
    max_iterations: maxIterations,
    remaining_iterations: maxIterations - currentIteration,
    stagnation_count: stagnationCount,
    stagnation_threshold: stagnationThreshold,
    signature: currentSig,
    stop_reasons: stopReasons,
    metrics_summary: {
      build_passed: metrics.build_passed,
      tests_passed: metrics.tests_passed,
      lint_passed: metrics.lint_passed
    },
    recommendation: action === 'CONTINUE'
      ? 'Continue with next fix iteration'
      : action === 'SUCCESS'
        ? 'Pipeline completed successfully'
        : 'Escalate to human intervention'
  };
}

module.exports = {
  decideRecoveryAction,
  checkConvergence,
  DEFAULT_STAGNATION_THRESHOLD
};
