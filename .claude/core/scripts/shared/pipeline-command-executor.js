#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Command Executor v1.0
 * Command execution with timeout and output capture
 *
 * Provides safe command execution for build/test/lint operations.
 * Used by all verification steps in pipeline-verify.js.
 *
 * @module pipeline-command-executor
 */

const { execSync } = require('child_process');

/**
 * Execute command and capture output
 *
 * Executes a shell command with timeout protection.
 * Returns structured result with exit code, stdout, stderr.
 *
 * @param {string} command - Command to execute
 * @param {string} cwd - Working directory
 * @param {number} timeout - Max execution time in ms (default: 120000)
 * @returns {Object} Result with exitCode, stdout, stderr, success
 */
function executeCommand(command, cwd, timeout = 120000) {
  try {
    const output = execSync(command, {
      encoding: 'utf8',
      cwd: cwd,
      timeout: timeout,
      stdio: ['pipe', 'pipe', 'pipe']
    });
    return {
      exitCode: 0,
      stdout: output,
      stderr: '',
      success: true
    };
  } catch (error) {
    return {
      exitCode: error.status || 1,
      stdout: error.stdout || '',
      stderr: error.stderr || error.message,
      success: false
    };
  }
}

/**
 * Execute command with custom timeout
 *
 * @param {string} command - Command to execute
 * @param {string} cwd - Working directory
 * @param {number} timeoutMs - Custom timeout in milliseconds
 * @returns {Object} Execution result
 */
function executeCommandWithTimeout(command, cwd, timeoutMs) {
  return executeCommand(command, cwd, timeoutMs);
}

module.exports = {
  executeCommand,
  executeCommandWithTimeout
};
