#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Rollback Analyzer v1.0
 * Rollback analysis for regression detection
 *
 * Compares before/after states to detect regressions.
 * Recommends rollback when new errors or state degradation occur.
 *
 * @module pipeline-rollback-analyzer
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('./file-utils');
const { getProjectRoot } = require('./project-root');

// Project root detection
const PROJECT_ROOT = getProjectRoot();

/**
 * Resolve path to absolute
 *
 * @param {string} inputPath - Input path
 * @returns {string|null} Absolute path or null
 */
function resolvePath(inputPath) {
  if (!inputPath) return null;
  if (path.isAbsolute(inputPath)) return inputPath;
  return path.join(PROJECT_ROOT, inputPath);
}

/**
 * Parse JSON input - can be string, file path, or object
 *
 * @param {string|Object} input - JSON input
 * @returns {Object} Parsed JSON object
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
 * Determine if rollback is needed
 *
 * Compares before/after states to detect regression.
 * Returns rollback decision with detailed reasons.
 *
 * @param {string|Object} beforeJson - State before fix
 * @param {string|Object} afterJson - State after fix
 * @returns {Object} Rollback decision result
 */
function shouldRollback(beforeJson, afterJson) {
  if (!beforeJson || !afterJson) {
    return {
      success: false,
      error: 'MISSING-STATE',
      message: 'Both before and after JSON are required'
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

module.exports = {
  shouldRollback,
  parseJsonInput,
  resolvePath
};
