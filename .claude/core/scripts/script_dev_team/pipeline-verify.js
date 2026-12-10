#!/usr/bin/env node
'use strict';
/**
 * @owner mais_dev_team
 * MAIS+ Pipeline Verify Script v1.0
 * P0: Detect stack, compute signatures, verify pipeline state
 *
 * Usage:
 *   node pipeline-verify.js --help
 *   node pipeline-verify.js --detect-stack --target-path <path>
 *   node pipeline-verify.js --compute-signature --build <bool> --tests <bool> [--error <msg>]
 *   node pipeline-verify.js --verify --target-path <path> --build <bool> --tests <bool>
 *
 * Output: JSON { success, ... }
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const logger = require('../../utils/logger');

/**
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    mode: null,
    targetPath: null,
    build: null,
    tests: null,
    error: null,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--help') {
      result.mode = 'help';
    } else if (arg === '--detect-stack') {
      result.mode = 'detect-stack';
    } else if (arg === '--compute-signature') {
      result.mode = 'compute-signature';
    } else if (arg === '--verify') {
      result.mode = 'verify';
    } else if (arg === '--target-path' && args[i + 1]) {
      result.targetPath = args[++i];
    } else if (arg === '--build' && args[i + 1]) {
      result.build = args[++i] === 'true';
    } else if (arg === '--tests' && args[i + 1]) {
      result.tests = args[++i] === 'true';
    } else if (arg === '--error' && args[i + 1]) {
      result.error = args[++i];
    } else if (arg === '--output' && args[i + 1]) {
      result.output = args[++i];
    }
  }

  return result;
}

/**
 * Detect technology stack from directory
 */
function detectStack(targetPath) {
  if (!fs.existsSync(targetPath)) {
    return {
      success: false,
      error: 'PATH-NOT-FOUND',
      message: `Target path not found: ${targetPath}`
    };
  }

  // Check for Node.js markers
  if (fs.existsSync(path.join(targetPath, 'package.json'))) {
    return {
      success: true,
      stack: 'nodejs',
      markers: ['package.json'],
      detected_at: new Date().toISOString()
    };
  }

  // Check for Python markers
  if (fs.existsSync(path.join(targetPath, 'requirements.txt')) ||
      fs.existsSync(path.join(targetPath, 'setup.py'))) {
    return {
      success: true,
      stack: 'python',
      markers: ['requirements.txt', 'setup.py'],
      detected_at: new Date().toISOString()
    };
  }

  // Default to nodejs if .claude present
  if (fs.existsSync(path.join(targetPath, '.claude'))) {
    return {
      success: true,
      stack: 'nodejs',
      markers: ['.claude'],
      detected_at: new Date().toISOString()
    };
  }

  return {
    success: true,
    stack: 'unknown',
    markers: [],
    detected_at: new Date().toISOString()
  };
}

/**
 * Compute deterministic signature from state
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
    data: data,
    computed_at: new Date().toISOString()
  };
}

/**
 * Verify pipeline state from results measured by the caller.
 *
 * This script does not run the build or the tests. The caller runs them and passes the
 * outcome with --build and --tests. Without both values there is nothing to verify, so the
 * result is NOT_VERIFIED (RUNNABILITY_GAP) instead of a made-up verdict.
 */
function verifyPipeline(targetPath, build, tests) {
  if (!fs.existsSync(targetPath)) {
    return {
      success: false,
      error: 'PATH-NOT-FOUND',
      message: `Target path not found: ${targetPath}`
    };
  }

  const stackResult = detectStack(targetPath);
  const stack = stackResult.stack || 'unknown';
  const measured = build !== null && tests !== null;

  if (!measured) {
    return {
      success: false,
      error: 'RUNNABILITY_GAP',
      message: 'Build and test results not provided. Run them and pass --build <bool> --tests <bool>.',
      status: 'NOT_VERIFIED',
      stack: stack,
      metrics: {
        measured: false,
        build_passed: false,
        tests_passed: false,
        stack: stack
      },
      verified_at: new Date().toISOString()
    };
  }

  const overallPass = build && tests;

  return {
    success: true,
    status: overallPass ? 'PASS' : 'FAIL',
    stack: stack,
    metrics: {
      measured: true,
      build_passed: build,
      tests_passed: tests,
      stack: stack
    },
    verified_at: new Date().toISOString()
  };
}

/**
 * Show help
 */
function showHelp() {
  return {
    message: 'MAIS+ Pipeline Verification',
    usage: 'Usage: node pipeline-verify.js [command]',
    commands: {
      '--help': 'Show this help message',
      '--detect-stack --target-path PATH': 'Detect technology stack',
      '--compute-signature --build <bool> --tests <bool> [--error MSG]': 'Generate signature',
      '--verify --target-path PATH --build <bool> --tests <bool>': 'Verify pipeline state from measured results'
    },
    output: 'json'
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
      case 'help':
        output = { success: true, ...showHelp() };
        if (args.output === 'json') {
          console.log(JSON.stringify(output));
        } else {
          console.log('Usage: node pipeline-verify.js [command]');
          console.log('MAIS+ Pipeline Verification');
        }
        break;

      case 'detect-stack':
        if (!args.targetPath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--target-path argument required'
          };
          break;
        }
        output = detectStack(args.targetPath);
        if (args.output === 'json') {
          console.log(JSON.stringify(output));
        } else if (output.success === false) {
          logger.error(`[ERROR] ${output.error}: ${output.message}`);
        } else {
          logger.info(`[OK] ${JSON.stringify(output)}`);
        }
        break;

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
        if (args.output === 'json') {
          console.log(JSON.stringify(output));
        } else {
          logger.info(`[OK] ${JSON.stringify(output)}`);
        }
        break;

      case 'verify':
        if (!args.targetPath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--target-path argument required'
          };
          break;
        }
        output = verifyPipeline(args.targetPath, args.build, args.tests);
        if (args.output === 'json') {
          console.log(JSON.stringify(output));
        } else if (output.success === false) {
          logger.error(`[ERROR] ${output.error}: ${output.message}`);
        } else {
          logger.info(`[OK] ${JSON.stringify(output)}`);
        }
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-MODE',
          message: 'Specify --help, --detect-stack, --compute-signature, or --verify'
        };
        if (args.output === 'json') {
          console.log(JSON.stringify(output));
        } else {
          logger.error(`[ERROR] INVALID-MODE: ${output.message}`);
        }
        process.exit(1);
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
