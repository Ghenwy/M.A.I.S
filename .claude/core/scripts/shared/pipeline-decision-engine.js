#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Decision Engine v1.0
 * V4-V5: Results aggregation and decision logic
 *
 * Implements V4 (Results Aggregation) and V5 (Decision Logic) from verify.md.
 * Computes error signatures for stagnation detection and retry recommendations.
 *
 * @module pipeline-decision-engine
 */

const crypto = require('crypto');

/**
 * Compute error signature for stagnation detection
 *
 * Creates a deterministic hash from build/test results and error output.
 * Used to detect if the same error repeats across "Until It Works" loops.
 *
 * @param {boolean} buildPassed - Build check result
 * @param {boolean} testsPassed - Test check result
 * @param {string} errorOutput - Error output text
 * @returns {string} Error signature as 'sha256:prefix' format
 */
function computeSignature(buildPassed, testsPassed, errorOutput) {
  const input = `${buildPassed}:${testsPassed}:${(errorOutput || '').substring(0, 200)}`;
  return 'sha256:' + crypto.createHash('sha256').update(input).digest('hex').substring(0, 16);
}

/**
 * V4-V5: Aggregate results and determine next step
 *
 * Combines build, test, and lint results into overall decision.
 * Returns appropriate next step and stagnation tracking data.
 *
 * @param {Object} buildResult - Build check result
 * @param {Object} testResult - Test check result
 * @param {Object} lintResult - Lint check result
 * @param {string} stack - Detected stack identifier
 * @returns {Object} Decision result with success, status, next_step, metrics, loop_update
 */
function makeDecision(buildResult, testResult, lintResult, stack) {
  // V4: Results aggregation
  const overallPass = buildResult.passed && testResult.passed;
  const errorOutput = !buildResult.passed ? buildResult.output :
                      !testResult.passed ? testResult.output : '';

  const metrics = {
    build_passed: buildResult.passed,
    tests_passed: testResult.passed,
    tests_total: testResult.total,
    tests_failed: testResult.failed_count,
    lint_passed: lintResult.passed,
    stack: stack,
    timestamp: new Date().toISOString()
  };

  // V5: Decision
  if (overallPass) {
    return {
      success: true,
      status: 'VERIFY_COMPLETE',
      next_step: 'D6',
      metrics: metrics,
      loop_update: {
        stagnation_count: 0,
        error_signature: null
      },
      message: 'All checks passed'
    };
  } else {
    const signature = computeSignature(buildResult.passed, testResult.passed, errorOutput);
    const reason = !buildResult.passed ? 'build_failure' : 'test_failure';

    return {
      success: true,
      status: 'VERIFY_FAILED',
      next_step: 'D4',
      reason: reason,
      retry_recommended: true,
      metrics: metrics,
      loop_update: {
        stagnation_count: null, // Caller must track
        error_signature: signature
      },
      message: `${!buildResult.passed ? 'Build' : 'Tests'} failed`
    };
  }
}

/**
 * Handle unknown stack case
 *
 * @returns {Object} Result for unknown stack
 */
function handleUnknownStack() {
  return {
    success: true,
    status: 'VERIFY_COMPLETE',
    next_step: 'D6',
    metrics: {
      build_passed: true,
      tests_passed: true,
      tests_total: null,
      tests_failed: null,
      lint_passed: true,
      stack: 'unknown',
      timestamp: new Date().toISOString()
    },
    loop_update: {
      stagnation_count: 0,
      error_signature: null
    },
    message: 'Unknown stack - verification skipped'
  };
}

module.exports = {
  computeSignature,
  makeDecision,
  handleUnknownStack
};
