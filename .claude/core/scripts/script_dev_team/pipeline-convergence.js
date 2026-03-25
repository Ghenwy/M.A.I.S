#!/usr/bin/env node
'use strict';
/**
 * @owner mais_dev_team
 * MAIS+ Pipeline Convergence & Recovery v1.0
 * P0: Detect stagnation, decide recovery strategies (RETRY/SKIP/SIMPLIFY/ESCALATE)
 *
 * Usage:
 *   node pipeline-convergence.js --compute-signature --build <bool> --tests <bool>
 *   node pipeline-convergence.js --check-stagnation --current <sig> --last <sig> --threshold <n>
 *   node pipeline-convergence.js --should-rollback --before <file> --after <file>
 *   node pipeline-convergence.js --decide-recovery --state-path <file> --step <name>
 *
 * Output: JSON { success, ... }
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readJson } = require('../shared/file-utils');
const logger = require('../../utils/logger');

/**
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    mode: null,
    build: null,
    tests: null,
    error: null,
    currentSig: null,
    lastSig: null,
    threshold: null,
    beforeFile: null,
    afterFile: null,
    statePath: null,
    step: null,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--compute-signature') {
      result.mode = 'compute-signature';
    } else if (arg === '--check-stagnation') {
      result.mode = 'check-stagnation';
    } else if (arg === '--should-rollback') {
      result.mode = 'should-rollback';
    } else if (arg === '--decide-recovery') {
      result.mode = 'decide-recovery';
    } else if (arg === '--build' && args[i + 1]) {
      result.build = args[++i] === 'true';
    } else if (arg === '--tests' && args[i + 1]) {
      result.tests = args[++i] === 'true';
    } else if (arg === '--error' && args[i + 1]) {
      result.error = args[++i];
    } else if (arg === '--current' && args[i + 1]) {
      result.currentSig = args[++i];
    } else if (arg === '--last' && args[i + 1]) {
      result.lastSig = args[++i];
    } else if (arg === '--threshold' && args[i + 1]) {
      result.threshold = parseInt(args[++i]);
    } else if (arg === '--before' && args[i + 1]) {
      result.beforeFile = args[++i];
    } else if (arg === '--after' && args[i + 1]) {
      result.afterFile = args[++i];
    } else if (arg === '--state-path' && args[i + 1]) {
      result.statePath = args[++i];
    } else if (arg === '--step' && args[i + 1]) {
      result.step = args[++i];
    } else if (arg === '--output' && args[i + 1]) {
      result.output = args[++i];
    }
  }

  return result;
}

/**
 * Compute deterministic signature
 */
function computeSignature(build, tests, errorMsg) {
  const data = {
    build: build,
    tests: tests,
    error: errorMsg || null
  };

  const jsonStr = JSON.stringify(data);
  const hash = crypto
    .createHash('sha256')
    .update(jsonStr)
    .digest('hex');

  return {
    success: true,
    signature: `sha256:${hash}`,
    data: data
  };
}

/**
 * Check if pipeline is stagnated (same signature N times)
 */
function checkStagnation(currentSig, lastSig, threshold) {
  const isSame = currentSig === lastSig;
  const stagnationCount = isSame ? 1 : 0; // Reset if different

  return {
    success: true,
    is_stagnated: isSame && stagnationCount >= threshold,
    stagnation_count: stagnationCount,
    threshold: threshold,
    signatures_match: isSame
  };
}

/**
 * Detect if rollback is needed (regression)
 */
function shouldRollback(beforeFile, afterFile) {
  const before = readJson(beforeFile);
  const after = readJson(afterFile);

  if (!before || !after) {
    return {
      success: false,
      error: 'FILE-READ-ERROR',
      message: 'Could not read before/after files'
    };
  }

  // Check if build regressed
  const buildRegressed =
    before.metrics && before.metrics.build_passed &&
    after.metrics && !after.metrics.build_passed;

  // Check if tests regressed
  const testsRegressed =
    before.metrics && before.metrics.tests_passed &&
    after.metrics && !after.metrics.tests_passed;

  // Check for new errors
  const newErrors =
    (!before.errors || before.errors.length === 0) &&
    (after.errors && after.errors.length > 0);

  const shouldRollback = buildRegressed || testsRegressed || newErrors;

  return {
    success: true,
    should_rollback: shouldRollback,
    build_regressed: buildRegressed,
    tests_regressed: testsRegressed,
    new_errors: newErrors,
    reason: shouldRollback ? 'Metrics regressed' : 'Metrics stable'
  };
}

/**
 * Core steps that cannot be skipped
 */
const CORE_STEPS = ['prd', 'plan', 'exec', 'verify'];

/**
 * Skippable steps
 */
const SKIPPABLE_STEPS = ['analyst', 'fixer', 'research'];

/**
 * Decide recovery strategy
 */
function decideRecovery(statePath, stepName) {
  const state = readJson(statePath);
  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  const stepInfo = state.steps && state.steps[stepName];
  const loopControl = state.context && state.context.pipeline_loop_control;
  const scope = state.metadata && state.metadata.scope;
  const maxRetries = (state.metadata && state.metadata.options && state.metadata.options.max_retries) || 3;

  const currentRetries = stepInfo && stepInfo.retries ? stepInfo.retries : 0;
  const currentIteration = loopControl ? loopControl.current_iteration : 0;
  const maxIterations = loopControl ? loopControl.max_iterations : 5;
  const stagnationCount = loopControl ? loopControl.stagnation_count : 0;
  const stagnationThreshold = loopControl ? loopControl.stagnation_threshold : 3;

  const strategies = [];

  // RETRY strategy
  if (currentRetries < maxRetries) {
    strategies.push({
      strategy: 'RETRY',
      available: true,
      reason: `Retries available: ${currentRetries}/${maxRetries}`
    });
  } else {
    strategies.push({
      strategy: 'RETRY',
      available: false,
      reason: 'Max retries exhausted'
    });
  }

  // SKIP strategy (only for skippable steps)
  const isSkippable = SKIPPABLE_STEPS.includes(stepName);
  strategies.push({
    strategy: 'SKIP',
    available: isSkippable && currentRetries >= maxRetries,
    reason: isSkippable
      ? (currentRetries >= maxRetries ? 'Skippable after max retries' : 'Max retries not reached')
      : 'Core step cannot be skipped'
  });

  // SIMPLIFY strategy (for high stagnation)
  strategies.push({
    strategy: 'SIMPLIFY',
    available: stagnationCount >= stagnationThreshold - 1 && scope !== 'PoC',
    reason: stagnationCount >= stagnationThreshold - 1
      ? `Stagnation high: ${stagnationCount}/${stagnationThreshold}`
      : 'Stagnation below threshold'
  });

  // ESCALATE strategy (max iterations reached)
  strategies.push({
    strategy: 'ESCALATE',
    available: currentIteration >= maxIterations,
    reason: currentIteration >= maxIterations
      ? `Max iterations reached: ${currentIteration}/${maxIterations}`
      : `Iterations available: ${currentIteration}/${maxIterations}`
  });

  // Decide action based on priority: RETRY > ESCALATE > SIMPLIFY > SKIP
  let action = 'ESCALATE';
  if (strategies[0].available) {
    action = 'RETRY';
  } else if (strategies[3].available) {
    action = 'ESCALATE';
  } else if (strategies[2].available) {
    action = 'SIMPLIFY';
  } else if (strategies[1].available) {
    action = 'SKIP';
  }

  return {
    success: true,
    action: action,
    step: stepName,
    strategies_tried: strategies,
    retry_count: currentRetries,
    iteration: currentIteration,
    stagnation: stagnationCount,
    decided_at: new Date().toISOString()
  };
}

/**
 * Main execution
 */
function main() {
  const args = parseArgs();

  try {
    let output = { success: true };

    switch (args.mode) {
      case 'compute-signature':
        if (args.build === null || args.tests === null) {
          output = {
            success: false,
            error: 'MISSING-ARGS',
            message: '--build and --tests arguments required'
          };
          break;
        }
        output = computeSignature(args.build, args.tests, args.error);
        break;

      case 'check-stagnation':
        if (!args.currentSig || !args.lastSig || args.threshold === null) {
          output = {
            success: false,
            error: 'MISSING-ARGS',
            message: '--current, --last, and --threshold arguments required'
          };
          break;
        }
        output = checkStagnation(args.currentSig, args.lastSig, args.threshold);
        break;

      case 'should-rollback':
        if (!args.beforeFile || !args.afterFile) {
          output = {
            success: false,
            error: 'MISSING-FILES',
            message: '--before and --after file arguments required'
          };
          break;
        }
        output = shouldRollback(args.beforeFile, args.afterFile);
        break;

      case 'decide-recovery':
        if (!args.statePath || !args.step) {
          output = {
            success: false,
            error: 'MISSING-ARGS',
            message: '--state-path and --step arguments required'
          };
          break;
        }
        output = decideRecovery(args.statePath, args.step);
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-MODE',
          message: 'Specify --compute-signature, --check-stagnation, --should-rollback, or --decide-recovery'
        };
        break;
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
    logger.error(JSON.stringify(output));
    process.exit(1);
  }
}

main();
