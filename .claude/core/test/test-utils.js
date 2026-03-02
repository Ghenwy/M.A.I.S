#!/usr/bin/env node
/**
 * MAIS+ Framework - Shared Test Utilities
 *
 * Centralizes pass/fail/warn/info functions, ANSI colors, and common
 * assertion helpers. Import in test files to eliminate ~390 LOC of
 * duplication across 30 suites.
 *
 * Usage:
 *   const { pass, fail, warn, info, assertField, assertFileContent,
 *           parseJsonOutput, summarize, colors } = require('../test-utils');
 *
 * @created 2026-02-27
 * @version 1.0.0
 */

'use strict';

const fs = require('fs');

// ============================================================
// ANSI Colors (single definition for all test files)
// ============================================================
const colors = {
  reset:  '\x1b[0m',
  green:  '\x1b[32m',
  red:    '\x1b[31m',
  yellow: '\x1b[33m',
  blue:   '\x1b[34m',
  cyan:   '\x1b[36m',
  bold:   '\x1b[1m'
};

// ============================================================
// Counters (per-test-file state via createCounters())
// ============================================================

/**
 * Create an isolated counter set for a test file.
 * Returns {pass, fail, warn, info, summarize, counts}.
 */
function createCounters() {
  let passed = 0, failed = 0, warnings = 0;

  function pass(msg) {
    passed++;
    console.log(`${colors.green}[PASS]${colors.reset} ${msg}`);
  }

  function fail(msg) {
    failed++;
    console.log(`${colors.red}[FAIL]${colors.reset} ${msg}`);
  }

  function warn(msg) {
    warnings++;
    console.log(`${colors.yellow}[WARN]${colors.reset} ${msg}`);
  }

  function info(msg) {
    console.log(`${colors.blue}[INFO]${colors.reset} ${msg}`);
  }

  function summarize(label) {
    label = label || 'TEST';
    console.log('\n========================================');
    console.log(`  ${label} SUMMARY`);
    console.log('========================================');
    console.log(`  Passed:   ${passed}`);
    console.log(`  Failed:   ${failed}`);
    console.log(`  Warnings: ${warnings}`);
    console.log('');

    if (failed === 0) {
      console.log(colors.green + '[SUCCESS] All tests passed!' + colors.reset);
    } else {
      console.log(colors.red + `[FAILURE] ${failed} test(s) failed` + colors.reset);
    }

    return { passed, failed, warnings };
  }

  function getCounts() {
    return { passed, failed, warnings };
  }

  return { pass, fail, warn, info, summarize, getCounts };
}

// ============================================================
// JSON Utilities
// ============================================================

/**
 * Parse JSON from a string, tolerating surrounding text.
 * Returns parsed object or null on failure.
 */
function parseJsonOutput(text) {
  if (!text) return null;
  try {
    return JSON.parse(text.trim());
  } catch (e) {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch (e2) {
      return null;
    }
  }
}

// ============================================================
// Assertion Helpers
// ============================================================

/**
 * Assert that obj[field] is defined and optionally matches expected.
 * Uses the provided fail() function to report issues.
 *
 * @param {Function} failFn - The fail() function from createCounters()
 * @param {Function} passFn - The pass() function from createCounters()
 * @param {Object}   obj    - Object to inspect
 * @param {string}   field  - Field name to check
 * @param {*}        [expected] - If provided, assert strict equality
 */
function assertField(failFn, passFn, obj, field, expected) {
  if (obj === null || obj === undefined) {
    failFn(`assertField: object is null/undefined, cannot check field '${field}'`);
    return;
  }
  if (obj[field] === undefined) {
    failFn(`Field '${field}' is missing from object`);
    return;
  }
  if (arguments.length >= 5) {
    if (obj[field] !== expected) {
      failFn(`Field '${field}': expected ${JSON.stringify(expected)}, got ${JSON.stringify(obj[field])}`);
    } else {
      passFn(`Field '${field}' = ${JSON.stringify(expected)}`);
    }
  } else {
    passFn(`Field '${field}' is present`);
  }
}

/**
 * Assert that a file exists and its content contains a given substring.
 * Uses the provided fail/pass functions.
 *
 * @param {Function} failFn    - The fail() function
 * @param {Function} passFn    - The pass() function
 * @param {string}   filePath  - Absolute path to file
 * @param {string}   contains  - Substring that must appear in file content
 */
function assertFileContent(failFn, passFn, filePath, contains) {
  if (!fs.existsSync(filePath)) {
    failFn(`File missing: ${filePath}`);
    return;
  }
  const content = fs.readFileSync(filePath, 'utf8');
  if (!content.includes(contains)) {
    failFn(`File ${filePath} does not contain: '${contains}'`);
  } else {
    passFn(`File ${filePath} contains: '${contains}'`);
  }
}

// ============================================================
// Module Exports
// ============================================================

module.exports = {
  colors,
  createCounters,
  parseJsonOutput,
  assertField,
  assertFileContent
};
