#!/usr/bin/env node
'use strict';
/**
 * @owner mais_dev_team
 * MAIS+ Pipeline Finalize Script v1.0
 * P0: Check Definition of Done, generate summary, complete/abort pipeline
 *
 * Usage:
 *   node pipeline-finalize.js --check-dod --state-path <path>
 *   node pipeline-finalize.js --generate-summary --state-path <path>
 *   node pipeline-finalize.js --complete-pipeline --state-path <path>
 *   node pipeline-finalize.js --abort-pipeline --state-path <path> --reason <msg>
 *
 * Output: JSON { success, ... }
 */

const fs = require('fs');
const path = require('path');
const { readJson, writeJson, ensureDir } = require('../shared/file-utils');
const logger = require('../../utils/logger');

/**
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    mode: null,
    statePath: null,
    reason: null,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--check-dod') {
      result.mode = 'check-dod';
    } else if (arg === '--generate-summary') {
      result.mode = 'generate-summary';
    } else if (arg === '--complete-pipeline') {
      result.mode = 'complete-pipeline';
    } else if (arg === '--abort-pipeline') {
      result.mode = 'abort-pipeline';
    } else if (arg === '--state-path' && args[i + 1]) {
      result.statePath = args[++i];
    } else if (arg === '--reason' && args[i + 1]) {
      result.reason = args[++i];
    } else if (arg === '--output' && args[i + 1]) {
      result.output = args[++i];
    }
  }

  return result;
}

/**
 * Check Definition of Done
 */
function checkDoD(statePath) {
  const state = readJson(statePath);
  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  const checks = [];

  // Check all required steps are complete
  const requiredSteps = ['prd', 'plan', 'exec', 'analyst', 'fixer', 'verify'];
  for (const step of requiredSteps) {
    const stepInfo = state.steps && state.steps[step];
    const isComplete = stepInfo && stepInfo.status === 'complete';
    checks.push({
      check: `${step}_complete`,
      passed: isComplete,
      message: isComplete ? `${step} completed` : `${step} not completed`
    });
  }

  // Check metadata exists
  checks.push({
    check: 'metadata_present',
    passed: !!state.metadata,
    message: state.metadata ? 'Metadata present' : 'Metadata missing'
  });

  // Check artifacts
  const hasArtifacts = state.artifacts && Object.keys(state.artifacts).length > 0;
  checks.push({
    check: 'artifacts_present',
    passed: hasArtifacts,
    message: hasArtifacts ? 'Artifacts present' : 'No artifacts'
  });

  // Check verify results
  const verifyResults = state.context && state.context.verify_results;
  const buildPassed = verifyResults && verifyResults.build_passed;
  const testsPassed = verifyResults && verifyResults.tests_passed;

  checks.push({
    check: 'build_passed',
    passed: !!buildPassed,
    message: buildPassed ? 'Build passed' : 'Build failed'
  });

  checks.push({
    check: 'tests_passed',
    passed: !!testsPassed,
    message: testsPassed ? 'Tests passed' : 'Tests failed'
  });

  const allPassed = checks.every(c => c.passed);

  return {
    success: true,
    dod_passed: allPassed,
    checks: checks,
    passed_count: checks.filter(c => c.passed).length,
    total_checks: checks.length,
    checked_at: new Date().toISOString()
  };
}

/**
 * Generate summary
 */
function generateSummary(statePath) {
  const state = readJson(statePath);
  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  const verifyResults = state.context && state.context.verify_results;
  const steps = state.steps || {};

  const summary = {
    pipeline_id: state.pipeline_id,
    scope: state.metadata && state.metadata.scope,
    created_at: state.metadata && state.metadata.created,
    total_steps: Object.keys(steps).length,
    completed_steps: Object.values(steps).filter(s => s.status === 'complete').length,
    failed_steps: Object.values(steps).filter(s => s.status === 'failed').length,
    quality: {
      build_passed: verifyResults && verifyResults.build_passed,
      tests_passed: verifyResults && verifyResults.tests_passed,
      tests_total: verifyResults && verifyResults.tests_total,
      tests_failed: verifyResults && verifyResults.tests_failed,
      coverage: verifyResults && verifyResults.coverage
    },
    artifacts: {
      count: state.artifacts ? Object.keys(state.artifacts).length : 0,
      paths: state.artifacts ? Object.values(state.artifacts) : []
    },
    duration_iterations: state.context && state.context.pipeline_loop_control
      ? state.context.pipeline_loop_control.current_iteration
      : 0,
    summary_generated_at: new Date().toISOString()
  };

  return {
    success: true,
    summary: summary
  };
}

/**
 * Complete pipeline
 */
function completePipeline(statePath) {
  const state = readJson(statePath);
  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  state.state = state.state || {};
  state.state.current_step = 'PIPELINE_COMPLETE';
  state.state.status = 'complete';
  state.state.completed_at = new Date().toISOString();

  writeJson(statePath, state);

  return {
    success: true,
    status: 'PIPELINE_COMPLETE',
    pipeline_id: state.pipeline_id,
    completed_at: new Date().toISOString()
  };
}

/**
 * Abort pipeline
 */
function abortPipeline(statePath, reason) {
  const state = readJson(statePath);
  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  state.state = state.state || {};
  state.state.current_step = 'ABORTED';
  state.state.status = 'aborted';
  state.state.abort_reason = reason || 'Unknown reason';
  state.state.aborted_at = new Date().toISOString();

  writeJson(statePath, state);

  return {
    success: true,
    status: 'ABORTED',
    pipeline_id: state.pipeline_id,
    reason: reason || 'Unknown reason',
    aborted_at: new Date().toISOString()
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
      case 'check-dod':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--state-path argument required'
          };
          break;
        }
        output = checkDoD(args.statePath);
        break;

      case 'generate-summary':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--state-path argument required'
          };
          break;
        }
        output = generateSummary(args.statePath);
        break;

      case 'complete-pipeline':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--state-path argument required'
          };
          break;
        }
        output = completePipeline(args.statePath);
        break;

      case 'abort-pipeline':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--state-path argument required'
          };
          break;
        }
        output = abortPipeline(args.statePath, args.reason);
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-MODE',
          message: 'Specify --check-dod, --generate-summary, --complete-pipeline, or --abort-pipeline'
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
