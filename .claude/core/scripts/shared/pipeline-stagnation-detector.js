#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Stagnation Detector v1.0
 * Stagnation detection for error signature tracking
 *
 * Monitors error signatures across iterations to detect repeated failures.
 * Triggers recovery strategies when stagnation threshold is exceeded.
 *
 * @module pipeline-stagnation-detector
 */

const { computeSignature } = require('./pipeline-signature-engine');

/**
 * Default stagnation threshold
 */
const DEFAULT_STAGNATION_THRESHOLD = 3;

/**
 * Check stagnation
 *
 * Compares current and last signature to detect repeated errors.
 * Returns stagnation status and updated count.
 *
 * @param {string} currentSig - Current error signature
 * @param {string} lastSig - Last error signature
 * @param {number} threshold - Stagnation threshold (default: 3)
 * @param {number} stagnationCount - Current stagnation count (default: 0)
 * @returns {Object} Stagnation check result
 */
function checkStagnation(currentSig, lastSig, threshold, stagnationCount) {
  if (!currentSig) {
    return {
      success: false,
      error: 'MISSING-CURRENT-SIG',
      message: 'Current signature is required'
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
 * Reset stagnation counter
 *
 * @returns {Object} Reset state
 */
function resetStagnation() {
  return {
    success: true,
    is_stagnated: false,
    stagnation_count: 0,
    reason: 'reset'
  };
}

module.exports = {
  checkStagnation,
  resetStagnation,
  DEFAULT_STAGNATION_THRESHOLD
};
