#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Signature Engine v1.0
 * Error signature computation for stagnation detection
 *
 * Creates deterministic hashes from build/test results and error output.
 * Used to detect if the same error repeats across "Until It Works" loops.
 *
 * @module pipeline-signature-engine
 */

const crypto = require('crypto');

/**
 * Compute error signature for stagnation detection
 *
 * Normalizes error output (removes numbers, normalizes whitespace)
 * and creates a deterministic hash for comparison.
 *
 * @param {boolean} buildPassed - Build check result
 * @param {boolean} testsPassed - Test check result
 * @param {string} errorOutput - Error output text
 * @returns {string} Error signature as 'sha256:prefix' format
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
 * Compare two signatures for equality
 *
 * @param {string} sig1 - First signature
 * @param {string} sig2 - Second signature
 * @returns {boolean} True if signatures match
 */
function signaturesMatch(sig1, sig2) {
  if (!sig1 || !sig2) return false;
  return sig1 === sig2;
}

module.exports = {
  computeSignature,
  signaturesMatch
};
