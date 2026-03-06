#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Convergence v2.0
 * Stagnation detection + recovery strategies for self-correction loop
 *
 * Recovery Strategies (in order):
 *   1. RETRY - Retry current step (max 3 times)
 *   2. SKIP - Skip current step (if skippable, not prd/plan/exec)
 *   3. SIMPLIFY - Simplify scope/requirements
 *   4. ROLLBACK - Revert to previous state
 *   5. ESCALATE - Escalate to human
 *
 * Usage:
 *   node pipeline-convergence.js --check-stagnation --current <sig> --last <sig> --threshold <n> --output json
 *   node pipeline-convergence.js --compute-signature --build <bool> --tests <bool> --error <text> --output json
 *   node pipeline-convergence.js --should-rollback --before <json> --after <json> --output json
 *   node pipeline-convergence.js --check-convergence --state-path <path> --output json
 *   node pipeline-convergence.js --decide-recovery --state-path <path> --step <name> --error <text> --output json
 *
 * Output: JSON { success, ... }
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readJson } = require('../shared/file-utils');
const { parseCliArgs } = require('../shared/arg-parser');

// Import shared utilities
const { getProjectRoot } = require('../shared/project-root');

// Project root detection (using centralized resolver)
const PROJECT_ROOT = getProjectRoot();

// Convergence thresholds from config
const DEFAULT_THRESHOLDS = {
  stagnation_threshold: 3,
  max_iterations: 5,
  max_retries: 3,
  rollback_on_regression: true
};

// Recovery strategy constants
const RECOVERY_STRATEGIES = {
  RETRY: 'RETRY',
  SKIP: 'SKIP',
  SIMPLIFY: 'SIMPLIFY',
  ROLLBACK: 'ROLLBACK',
  ESCALATE: 'ESCALATE'
};

// Steps that CANNOT be skipped (core steps)
const CORE_STEPS = ['prd', 'plan', 'exec'];

// Steps that CAN be skipped (non-core)
const SKIPPABLE_STEPS = ['analyst', 'fixer', 'verify'];

/**
 * @owner mais_ops_docs_one
 * Parse CLI arguments using shared utility
 */
function parseArgs() {
  const ARG_DEFS = [
    { flag: '--check-stagnation', type: 'boolean', default: false },
    { flag: '--compute-signature', type: 'boolean', default: false },
    { flag: '--should-rollback', type: 'boolean', default: false },
    { flag: '--check-convergence', type: 'boolean', default: false },
    { flag: '--decide-recovery', type: 'boolean', default: false },
    { flag: '--current', type: 'string', default: null },
    { flag: '--last', type: 'string', default: null },
    { flag: '--threshold', type: 'number', default: DEFAULT_THRESHOLDS.stagnation_threshold },
    { flag: '--build', type: 'string', default: null },
    { flag: '--tests', type: 'string', default: null },
    { flag: '--error', type: 'string', default: null },
    { flag: '--before', type: 'string', default: null },
    { flag: '--after', type: 'string', default: null },
    { flag: '--state-path', type: 'string', default: null },
    { flag: '--step', type: 'string', default: null },
    { flag: '--output', type: 'string', default: 'json' },
    { flag: '--help', type: 'boolean', default: false }
  ];

  const parsed = parseCliArgs(ARG_DEFS, process.argv.slice(2));

  // Determine which command
  let command = null;
  if (parsed['check-stagnation']) command = 'check-stagnation';
  else if (parsed['compute-signature']) command = 'compute-signature';
  else if (parsed['should-rollback']) command = 'should-rollback';
  else if (parsed['check-convergence']) command = 'check-convergence';
  else if (parsed['decide-recovery']) command = 'decide-recovery';
  else if (parsed.help) command = 'help';

  // Convert build/tests strings to boolean
  const buildPassed = parsed.build === 'true' ? true : (parsed.build === 'false' ? false : null);
  const testsPassed = parsed.tests === 'true' ? true : (parsed.tests === 'false' ? false : null);

  return {
    command,
    currentSig: parsed.current,
    lastSig: parsed.last,
    threshold: parsed.threshold,
    buildPassed,
    testsPassed,
    errorOutput: parsed.error,
    beforeJson: parsed.before,
    afterJson: parsed.after,
    statePath: parsed['state-path'],
    step: parsed.step,
    output: parsed.output
  };
}

/**
 * @owner mais_ops_docs_one
 * Print usage information
 */
function printUsage() {
  console.log(`
MAIS+ Pipeline Convergence v2.0 - Recovery strategies for self-correction loop

Recovery Strategies (in order):
  1. RETRY - Retry current step (max 3 times)
  2. SKIP - Skip current step (if skippable, not prd/plan/exec)
  3. SIMPLIFY - Simplify scope/requirements
  4. ROLLBACK - Revert to previous state
  5. ESCALATE - Escalate to human

Usage:
  node pipeline-convergence.js --check-stagnation --current <sig> --last <sig> [--threshold <n>]
  node pipeline-convergence.js --compute-signature --build <bool> --tests <bool> [--error <text>]
  node pipeline-convergence.js --should-rollback --before <json> --after <json>
  node pipeline-convergence.js --check-convergence --state-path <path>
  node pipeline-convergence.js --decide-recovery --state-path <path> --step <name> [--error <text>]

Commands:
  --check-stagnation   Check if error signature is stagnating
  --compute-signature  Compute error signature from verify results
  --should-rollback    Determine if rollback is needed
  --check-convergence  Full convergence check from state file
  --decide-recovery    Decide recovery action (RETRY/SKIP/SIMPLIFY/ROLLBACK/ESCALATE)

Options:
  --current            Current error signature
  --last               Last error signature
  --threshold          Stagnation threshold (default: 3)
  --build              Build passed (true/false)
  --tests              Tests passed (true/false)
  --error              Error output text (for signature)
  --before             JSON state before fix
  --after              JSON state after fix
  --state-path         Path to pipeline_context.json
  --step               Current step name (prd, plan, exec, analyst, fixer, verify)
  --output json        Output as JSON (default)
  --help, -h           Show this help

Exit Codes:
  0 - Success
  1 - Error (see error code in output)
`);
}

/**
 * @owner mais_ops_docs_one
 * Compute error signature
 * Creates deterministic hash from build/tests status and error output
 */
function computeSignature(buildPassed, testsPassed, errorOutput) {
  // Normalize error output - keep first 200 chars for consistency
  const normalizedError = (errorOutput || '')
    .replace(/\d+/g, 'N')  // Normalize numbers
    .replace(/\s+/g, ' ')   // Normalize whitespace
    .trim()
    .substring(0, 200);

  const input = `${buildPassed}:${testsPassed}:${normalizedError}`;
  const hash = crypto.createHash('sha256').update(input).digest('hex').substring(0, 16);

  return 'sha256:' + hash;
}

/**
 * @owner mais_ops_docs_one
 * Check stagnation
 * Compares current and last signature to detect repeated errors
 */
function checkStagnation(currentSig, lastSig, threshold, stagnationCount) {
  if (!currentSig) {
    return {
      success: false,
      error: 'MISSING-CURRENT-SIG',
      message: '--current signature is required'
    };
  }

  // No stagnation if no previous signature
  if (!lastSig) {
    return {
      success: true,
      is_stagnated: false,
      stagnation_count: 0,
      signature: currentSig,
      reason: 'no_previous_signature'
    };
  }

  // Check if signatures match (same error recurring)
  if (currentSig === lastSig) {
    const newCount = (stagnationCount || 0) + 1;
    return {
      success: true,
      is_stagnated: newCount >= threshold,
      stagnation_count: newCount,
      threshold: threshold,
      signature: currentSig,
      previous_signature: lastSig,
      reason: 'signature_match',
      remaining_iterations: threshold - newCount
    };
  }

  // Different error - reset stagnation
  return {
    success: true,
    is_stagnated: false,
    stagnation_count: 0,
    signature: currentSig,
    previous_signature: lastSig,
    reason: 'signature_different'
  };
}

/**
 * @owner mais_ops_docs_one
 * Resolve path
 */
function resolvePath(inputPath) {
  if (!inputPath) return null;
  if (path.isAbsolute(inputPath)) return inputPath;
  return path.join(PROJECT_ROOT, inputPath);
}

/**
 * @owner mais_ops_docs_one
 * Parse JSON input - can be string, file path, or object
 */
function parseJsonInput(input) {
  if (!input) return null;
  if (typeof input !== 'string') return input;

  // Check if it's a file path
  const resolvedPath = resolvePath(input);
  if (fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile()) {
    return readJson(resolvedPath);
  }

  // Parse as JSON string
  return JSON.parse(input);
}

/**
 * @owner mais_ops_docs_one
 * Determine if rollback is needed
 * Compares before/after states to detect regression
 */
function shouldRollback(beforeJson, afterJson) {
  if (!beforeJson || !afterJson) {
    return {
      success: false,
      error: 'MISSING-STATE',
      message: 'Both --before and --after JSON are required'
    };
  }

  try {
    const before = parseJsonInput(beforeJson);
    const after = parseJsonInput(afterJson);

    const reasons = [];

    // Check for new errors introduced
    const beforeErrors = before.errors?.length || 0;
    const afterErrors = after.errors?.length || 0;
    if (afterErrors > beforeErrors) {
      reasons.push({
        type: 'new_errors',
        before: beforeErrors,
        after: afterErrors
      });
    }

    // Check for build regression
    if (before.metrics?.build_passed === true && after.metrics?.build_passed === false) {
      reasons.push({
        type: 'build_regression'
      });
    }

    // Check for test regression
    const beforeTestsFailed = before.metrics?.tests_failed || 0;
    const afterTestsFailed = after.metrics?.tests_failed || 0;
    if (afterTestsFailed > beforeTestsFailed) {
      reasons.push({
        type: 'test_regression',
        before: beforeTestsFailed,
        after: afterTestsFailed
      });
    }

    // Check for passing to failing transition
    if (before.state?.current_step?.includes('COMPLETE') &&
        after.state?.current_step?.includes('FAILED')) {
      reasons.push({
        type: 'state_regression',
        before: before.state.current_step,
        after: after.state.current_step
      });
    }

    return {
      success: true,
      should_rollback: reasons.length > 0,
      reasons: reasons,
      before_summary: {
        build_passed: before.metrics?.build_passed,
        tests_failed: before.metrics?.tests_failed,
        errors_count: beforeErrors
      },
      after_summary: {
        build_passed: after.metrics?.build_passed,
        tests_failed: after.metrics?.tests_failed,
        errors_count: afterErrors
      }
    };
  } catch (e) {
    return {
      success: false,
      error: 'PARSE-ERROR',
      message: `Failed to parse state JSON: ${e.message}`
    };
  }
}

/**
 * @owner mais_ops_docs_one
 * Load state from file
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
 * @owner mais_ops_docs_one
 * Check if RETRY strategy is available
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
 * @owner mais_ops_docs_one
 * Check if SKIP strategy is available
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
 * @owner mais_ops_docs_one
 * Check if SIMPLIFY strategy is available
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
 * @owner mais_ops_docs_one
 * Decide recovery action based on current state
 * Implements 5 recovery strategies: RETRY, SKIP, SIMPLIFY, ROLLBACK, ESCALATE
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
      message: '--step is required for --decide-recovery'
    };
  }

  const loopControl = state.context?.pipeline_loop_control || {};
  const steps = state.steps || {};
  const stepData = steps[step] || {};

  const currentIteration = loopControl.current_iteration || 0;
  const maxIterations = loopControl.max_iterations || DEFAULT_THRESHOLDS.max_iterations;
  const stagnationCount = loopControl.stagnation_count || 0;
  const stagnationThreshold = loopControl.stagnation_threshold || DEFAULT_THRESHOLDS.stagnation_threshold;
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
 * @owner mais_ops_docs_one
 * Get recommendation text for action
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
 * @owner mais_ops_docs_one
 * Get next step for action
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

/**
 * @owner mais_ops_docs_one
 * Full convergence check from state file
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
  const stagnationThreshold = loopControl.stagnation_threshold || DEFAULT_THRESHOLDS.stagnation_threshold;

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

/**
 * @owner mais_ops_docs_one
 * Main execution
 */
function main() {
  const args = parseArgs();

  try {
    let output;

    switch (args.command) {
      case 'help':
        printUsage();
        process.exit(0);
        break;

      case 'compute-signature':
        if (args.buildPassed === null) {
          output = {
            success: false,
            error: 'MISSING-BUILD',
            message: '--build (true/false) is required'
          };
        } else if (args.testsPassed === null) {
          output = {
            success: false,
            error: 'MISSING-TESTS',
            message: '--tests (true/false) is required'
          };
        } else {
          const sig = computeSignature(args.buildPassed, args.testsPassed, args.errorOutput);
          const input = { build_passed: args.buildPassed, tests_passed: args.testsPassed, error_normalized: (args.errorOutput || '').substring(0, 50) + '...' };
          output = { success: true, signature: sig, input };
        }
        break;

      case 'check-stagnation':
        output = checkStagnation(args.currentSig, args.lastSig, args.threshold, 0);
        break;

      case 'should-rollback':
        output = shouldRollback(args.beforeJson, args.afterJson);
        break;

      case 'check-convergence':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-STATE-PATH',
            message: '--state-path is required for --check-convergence'
          };
        } else {
          output = checkConvergence(args.statePath);
        }
        break;

      case 'decide-recovery':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-STATE-PATH',
            message: '--state-path is required for --decide-recovery'
          };
        } else {
          output = decideRecoveryAction(args.statePath, args.step, args.errorOutput);
        }
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-COMMAND',
          message: 'Command required: --check-stagnation, --compute-signature, --should-rollback, --check-convergence, or --decide-recovery'
        };
    }

    if (args.output === 'json') {
      console.log(JSON.stringify(output, null, 2));
    } else {
      if (output.success) {
        console.log('[OK] Convergence check completed');
        if (output.action) console.log(`  Action: ${output.action}`);
        if (output.is_stagnated !== undefined) console.log(`  Stagnated: ${output.is_stagnated}`);
        if (output.should_rollback !== undefined) console.log(`  Rollback: ${output.should_rollback}`);
      } else {
        console.log('[ERROR]', output.error);
        console.log('  Message:', output.message);
      }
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

