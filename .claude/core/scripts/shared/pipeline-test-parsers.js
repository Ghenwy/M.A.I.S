#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Test Parsers v1.0
 * Test output parsers for multiple testing frameworks
 *
 * Provides parsers for extracting test counts from various test runners.
 * Supports: Jest, Cargo, pytest, go test, Maven, Gradle, dotnet.
 *
 * @module pipeline-test-parsers
 */

/**
 * Parse Jest test output
 *
 * @param {string} output - Raw test output
 * @returns {Object} Parsed counts {total, passed, failed}
 */
function parseJestOutput(output) {
  const result = { total: null, passed: null, failed: null };

  // Try to extract test counts
  const totalMatch = output.match(/Tests:\s+(\d+)/);
  const passedMatch = output.match(/(\d+)\s+passed/);
  const failedMatch = output.match(/(\d+)\s+failed/);

  if (totalMatch) result.total = parseInt(totalMatch[1], 10);
  if (passedMatch) result.passed = parseInt(passedMatch[1], 10);
  if (failedMatch) result.failed = parseInt(failedMatch[1], 10);

  // If we have passed but no total, calculate
  if (result.passed !== null && result.failed !== null) {
    result.total = result.passed + result.failed;
  }

  return result;
}

/**
 * Parse Cargo test output
 *
 * @param {string} output - Raw test output
 * @returns {Object} Parsed counts {total, passed, failed}
 */
function parseCargoOutput(output) {
  const result = { total: null, passed: null, failed: null };

  const runningMatch = output.match(/Running (\d+) tests/);
  const passedMatch = output.match(/test result: ok\. (\d+) passed/);
  const failedMatch = output.match(/test result: FAILED\. (\d+) failed/);

  if (runningMatch) result.total = parseInt(runningMatch[1], 10);
  if (passedMatch) result.passed = parseInt(passedMatch[1], 10);
  if (failedMatch) result.failed = parseInt(failedMatch[1], 10);

  return result;
}

/**
 * Parse pytest output
 *
 * @param {string} output - Raw test output
 * @returns {Object} Parsed counts {total, passed, failed}
 */
function parsePytestOutput(output) {
  const result = { total: null, passed: null, failed: null };

  const collectedMatch = output.match(/collected (\d+) items/);
  const passedMatch = output.match(/(\d+) passed/);
  const failedMatch = output.match(/(\d+) failed/);

  if (collectedMatch) result.total = parseInt(collectedMatch[1], 10);
  if (passedMatch) result.passed = parseInt(passedMatch[1], 10);
  if (failedMatch) result.failed = parseInt(failedMatch[1], 10);

  return result;
}

/**
 * Parse go test output
 *
 * @param {string} output - Raw test output
 * @returns {Object} Parsed counts {total, passed, failed}
 */
function parseGoTestOutput(output) {
  const result = { total: null, passed: null, failed: null };

  const passMatches = output.match(/--- PASS:/g);
  const failMatches = output.match(/--- FAIL:/g);

  if (passMatches) result.passed = passMatches.length;
  if (failMatches) result.failed = failMatches.length;
  if (result.passed !== null || result.failed !== null) {
    result.total = (result.passed || 0) + (result.failed || 0);
  }

  return result;
}

/**
 * Parse Maven test output
 *
 * @param {string} output - Raw test output
 * @returns {Object} Parsed counts {total, passed, failed}
 */
function parseMavenOutput(output) {
  const result = { total: null, passed: null, failed: null };

  const testsMatch = output.match(/Tests run: (\d+)/);
  const failuresMatch = output.match(/Failures: (\d+)/);

  if (testsMatch) result.total = parseInt(testsMatch[1], 10);
  if (failuresMatch) result.failed = parseInt(failuresMatch[1], 10);
  if (result.total !== null && result.failed !== null) {
    result.passed = result.total - result.failed;
  }

  return result;
}

/**
 * Parse Gradle test output
 *
 * @param {string} output - Raw test output
 * @returns {Object} Parsed counts {total, passed, failed}
 */
function parseGradleOutput(output) {
  return parseMavenOutput(output); // Similar format
}

/**
 * Parse dotnet test output
 *
 * @param {string} output - Raw test output
 * @returns {Object} Parsed counts {total, passed, failed}
 */
function parseDotnetOutput(output) {
  const result = { total: null, passed: null, failed: null };

  const totalMatch = output.match(/Total tests:\s*(\d+)/i);
  const passedMatch = output.match(/Passed:\s*(\d+)/i);
  const failedMatch = output.match(/Failed:\s*(\d+)/i);

  if (totalMatch) result.total = parseInt(totalMatch[1], 10);
  if (passedMatch) result.passed = parseInt(passedMatch[1], 10);
  if (failedMatch) result.failed = parseInt(failedMatch[1], 10);

  return result;
}

module.exports = {
  parseJestOutput,
  parseCargoOutput,
  parsePytestOutput,
  parseGoTestOutput,
  parseMavenOutput,
  parseGradleOutput,
  parseDotnetOutput
};
