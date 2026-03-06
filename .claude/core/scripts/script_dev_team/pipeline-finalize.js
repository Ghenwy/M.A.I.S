#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Finalize v1.0
 * DoD check and summary generation for pipeline completion
 *
 * Usage:
 *   node pipeline-finalize.js --check-dod --state-path <path> --output json
 *   node pipeline-finalize.js --generate-summary --state-path <path> --output json
 *   node pipeline-finalize.js --complete-pipeline --state-path <path> --output json
 *   node pipeline-finalize.js --abort-pipeline --state-path <path> --reason <text> --output json
 *
 * Output: JSON { success, ... }
 */

const fs = require('fs');
const path = require('path');
const { parseCliArgs } = require('../shared/arg-parser');
const { readJson } = require('../shared/file-utils');

// Import shared utilities
const { getProjectRoot } = require('../shared/project-root');

// Project root detection (using centralized resolver)
const PROJECT_ROOT = getProjectRoot();

/**
 * @owner mais_ops_docs_one
 * Parse CLI arguments using shared utility
 */
function parseArgs() {
  const ARG_DEFS = [
    { flag: '--check-dod', type: 'boolean', default: false },
    { flag: '--generate-summary', type: 'boolean', default: false },
    { flag: '--complete-pipeline', type: 'boolean', default: false },
    { flag: '--abort-pipeline', type: 'boolean', default: false },
    { flag: '--state-path', type: 'string', default: null },
    { flag: '--reason', type: 'string', default: null },
    { flag: '--output', type: 'string', default: 'json' },
    { flag: '--help', type: 'boolean', default: false }
  ];

  const parsed = parseCliArgs(ARG_DEFS, process.argv.slice(2));

  let command = null;
  if (parsed['check-dod']) command = 'check-dod';
  else if (parsed['generate-summary']) command = 'generate-summary';
  else if (parsed['complete-pipeline']) command = 'complete-pipeline';
  else if (parsed['abort-pipeline']) command = 'abort-pipeline';
  else if (parsed.help) command = 'help';

  return {
    command,
    statePath: parsed['state-path'],
    reason: parsed.reason,
    output: parsed.output
  };
}

/**
 * @owner mais_ops_docs_one
 * Print usage information
 */
function printUsage() {
  console.log(`
MAIS+ Pipeline Finalize - DoD check and summary generation

Usage:
  node pipeline-finalize.js --check-dod --state-path <path>
  node pipeline-finalize.js --generate-summary --state-path <path>
  node pipeline-finalize.js --complete-pipeline --state-path <path>
  node pipeline-finalize.js --abort-pipeline --state-path <path> --reason <text>

Commands:
  --check-dod          Check Definition of Done
  --generate-summary   Generate pipeline summary
  --complete-pipeline  Mark pipeline as complete
  --abort-pipeline     Abort pipeline with reason

Options:
  --state-path         Path to pipeline_context.json
  --reason             Reason for abort
  --output json        Output as JSON (default)
  --help, -h           Show this help

Exit Codes:
  0 - Success
  1 - Error (see error code in output)
`);
}

/**
 * @owner mais_ops_docs_one
 * Resolve path
 */
function resolvePath(inputPath) {
  if (!inputPath) return null;
  if (path.isAbsolute(inputPath)) return inputPath;
  return path.join(PROJECT_ROOT, inputPath);
}

/**
 * @owner mais_ops_docs_one
 * Load state from file
 */
function loadState(statePath) {
  const fullPath = resolvePath(statePath);

  if (!fs.existsSync(fullPath)) {
    return null;
  }

  try {
    return readJson(fullPath);
  } catch (e) {
    return null;
  }
}

/**
 * @owner mais_ops_docs_one
 * Save state to file (atomic write)
 */
function saveState(statePath, state) {
  const fullPath = resolvePath(statePath);

  if (state.metadata) {
    state.metadata.updated = new Date().toISOString();
  }

  const tempPath = fullPath + '.tmp';
  fs.writeFileSync(tempPath, JSON.stringify(state, null, 2));
  fs.renameSync(tempPath, fullPath);
}

/**
 * @owner mais_ops_docs_one
 * Check Definition of Done
 */
function checkDod(statePath) {
  const state = loadState(statePath);

  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  const checks = [];
  const loopControl = state.context?.pipeline_loop_control || {};
  const verifyResults = state.context?.verify_results || {};
  const steps = state.steps || {};

  // DoD Checks
  const dodItems = [
    {
      id: 'build_passed',
      name: 'Build Passed',
      passed: verifyResults.build_passed === true,
      required: true
    },
    {
      id: 'tests_passed',
      name: 'Tests Passed',
      passed: verifyResults.tests_passed === true,
      required: true
    },
    {
      id: 'prd_complete',
      name: 'PRD Generated',
      passed: steps.prd?.status === 'complete',
      required: true
    },
    {
      id: 'plan_complete',
      name: 'Plan Created',
      passed: steps.plan?.status === 'complete',
      required: true
    },
    {
      id: 'exec_complete',
      name: 'Execution Complete',
      passed: steps.exec?.status === 'complete',
      required: true
    },
    {
      id: 'analyst_complete',
      name: 'Analysis Complete',
      passed: steps.analyst?.status === 'complete' || steps.analyst?.status === 'skipped',
      required: false
    },
    {
      id: 'lint_passed',
      name: 'Lint Passed',
      passed: verifyResults.lint_passed === true || verifyResults.lint_passed === null,
      required: false
    },
    {
      id: 'iteration_limit',
      name: 'Within Iteration Limit',
      passed: loopControl.current_iteration <= (loopControl.max_iterations || 5),
      required: true
    },
    {
      id: 'no_stagnation',
      name: 'No Stagnation',
      passed: (loopControl.stagnation_count || 0) < (loopControl.stagnation_threshold || 3),
      required: true
    },
    {
      id: 'artifacts_exist',
      name: 'Artifacts Exist',
      passed: !!(state.artifacts?.prd_path || state.artifacts?.plan_path),
      required: false
    }
  ];

  // Run checks
  for (const item of dodItems) {
    checks.push({
      id: item.id,
      name: item.name,
      passed: item.passed,
      required: item.required,
      status: item.passed ? 'PASS' : (item.required ? 'FAIL' : 'WARN')
    });
  }

  // Count results
  const passedCount = checks.filter(c => c.passed).length;
  const failedRequired = checks.filter(c => !c.passed && c.required);
  const warnings = checks.filter(c => !c.passed && !c.required);

  const dodPassed = failedRequired.length === 0;

  return {
    success: true,
    dod_passed: dodPassed,
    pipeline_id: state.pipeline_id,
    checks: checks,
    summary: {
      total: checks.length,
      passed: passedCount,
      failed_required: failedRequired.length,
      warnings: warnings.length
    },
    failed_checks: failedRequired.length > 0 ? failedRequired.map(c => c.id) : null,
    warnings_list: warnings.length > 0 ? warnings.map(c => c.id) : null,
    recommendation: dodPassed
      ? 'Pipeline meets Definition of Done'
      : `Failed checks: ${failedRequired.map(c => c.name).join(', ')}`
  };
}

/**
 * @owner mais_ops_docs_one
 * Generate pipeline summary
 */
function generateSummary(statePath) {
  const state = loadState(statePath);

  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  const loopControl = state.context?.pipeline_loop_control || {};
  const verifyResults = state.context?.verify_results || {};
  const steps = state.steps || {};
  const metadata = state.metadata || {};

  // Calculate duration
  let durationSeconds = 0;
  if (metadata.created) {
    const endTime = metadata.updated ? new Date(metadata.updated) : new Date();
    durationSeconds = Math.round((endTime - new Date(metadata.created)) / 1000);
  }

  // Determine final health
  let finalHealth = 'unknown';
  const dodResult = checkDod(statePath);
  if (dodResult.success && dodResult.dod_passed) {
    finalHealth = 'good';
  } else if (verifyResults.build_passed === false) {
    finalHealth = 'critical';
  } else if (verifyResults.tests_passed === false) {
    finalHealth = 'poor';
  } else {
    finalHealth = 'fair';
  }

  // Count fixes applied
  const fixesCount = state.context?.fixes_applied_count || 0;

  // Build summary
  const summary = {
    pipeline_id: state.pipeline_id,
    scope: metadata.scope || 'MVP',
    status: state.state?.current_step || 'UNKNOWN',

    timing: {
      created: metadata.created,
      completed: metadata.updated,
      duration_seconds: durationSeconds,
      duration_human: formatDuration(durationSeconds)
    },

    iterations: {
      total: loopControl.current_iteration || 0,
      max: loopControl.max_iterations || 5,
      stagnation_count: loopControl.stagnation_count || 0
    },

    quality: {
      final_health: finalHealth,
      build_passed: verifyResults.build_passed,
      tests_passed: verifyResults.tests_passed,
      tests_total: verifyResults.tests_total || 0,
      tests_failed: verifyResults.tests_failed || 0,
      lint_passed: verifyResults.lint_passed,
      fixes_applied: fixesCount
    },

    steps: Object.entries(steps).map(([name, data]) => ({
      name: name,
      status: data.status || 'pending',
      duration_seconds: data.duration_seconds || 0
    })),

    artifacts: {
      prd_path: state.artifacts?.prd_path,
      plan_path: state.artifacts?.plan_path,
      analysis_path: state.artifacts?.analysis_path,
      fix_report_path: state.artifacts?.fix_report_path
    },

    dod: dodResult.success ? {
      passed: dodResult.dod_passed,
      passed_count: dodResult.summary.passed,
      total_count: dodResult.summary.total
    } : null
  };

  return {
    success: true,
    summary: summary,
    message: `Pipeline ${state.pipeline_id} ${dodResult.dod_passed ? 'completed successfully' : 'has issues'}`
  };
}

/**
 * @owner mais_ops_docs_one
 * Format duration in human-readable format
 */
function formatDuration(seconds) {
  if (seconds < 60) {
    return `${seconds}s`;
  } else if (seconds < 3600) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${mins}m`;
  }
}

/**
 * @owner mais_ops_docs_one
 * Complete pipeline
 */
function completePipeline(statePath) {
  const state = loadState(statePath);

  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  // Check DoD first
  const dodResult = checkDod(statePath);
  if (!dodResult.dod_passed) {
    return {
      success: false,
      error: 'DOD-NOT-MET',
      message: 'Definition of Done not met',
      failed_checks: dodResult.failed_checks
    };
  }

  const now = new Date().toISOString();

  // Update state
  state.state.current_step = 'PIPELINE_COMPLETE';
  state.state.current_status = 'complete';
  state.state.completed_at = now;
  state.state.can_resume = false;

  // Update metadata
  if (state.metadata) {
    state.metadata.updated = now;
  }

  // Add to history
  if (!state.history) state.history = [];
  state.history.push({
    timestamp: now,
    event: 'completed',
    step: 'D6',
    message: 'Pipeline completed successfully'
  });

  // Save state
  saveState(statePath, state);

  // Generate summary
  const summaryResult = generateSummary(statePath);

  return {
    success: true,
    pipeline_id: state.pipeline_id,
    status: 'PIPELINE_COMPLETE',
    completed_at: now,
    summary: summaryResult.success ? summaryResult.summary : null
  };
}

/**
 * @owner mais_ops_docs_one
 * Abort pipeline
 */
function abortPipeline(statePath, reason) {
  const state = loadState(statePath);

  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  const now = new Date().toISOString();

  // Update state
  state.state.current_step = 'ABORTED';
  state.state.current_status = 'aborted';
  state.state.completed_at = now;
  state.state.can_resume = false;

  // Update metadata
  if (state.metadata) {
    state.metadata.updated = now;
  }

  // Add to history
  if (!state.history) state.history = [];
  state.history.push({
    timestamp: now,
    event: 'aborted',
    step: state.state.current_step,
    message: reason || 'Pipeline aborted by user'
  });

  // Add error
  if (!state.errors) state.errors = [];
  state.errors.push({
    timestamp: now,
    code: 'PIPELINE-ABORTED',
    message: reason || 'Pipeline aborted by user'
  });

  // Save state
  saveState(statePath, state);

  return {
    success: true,
    pipeline_id: state.pipeline_id,
    status: 'ABORTED',
    aborted_at: now,
    reason: reason || 'Pipeline aborted by user'
  };
}

/**
 * @owner mais_ops_docs_one
 * Main execution
 */
function main() {
  const args = parseArgs();

  try {
    let output;

    switch (args.command) {
      case 'help':
        printUsage();
        process.exit(0);
        break;

      case 'check-dod':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-STATE-PATH',
            message: '--state-path is required for --check-dod'
          };
        } else {
          output = checkDod(args.statePath);
        }
        break;

      case 'generate-summary':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-STATE-PATH',
            message: '--state-path is required for --generate-summary'
          };
        } else {
          output = generateSummary(args.statePath);
        }
        break;

      case 'complete-pipeline':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-STATE-PATH',
            message: '--state-path is required for --complete-pipeline'
          };
        } else {
          output = completePipeline(args.statePath);
        }
        break;

      case 'abort-pipeline':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-STATE-PATH',
            message: '--state-path is required for --abort-pipeline'
          };
        } else {
          output = abortPipeline(args.statePath, args.reason);
        }
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-COMMAND',
          message: 'Command required: --check-dod, --generate-summary, --complete-pipeline, or --abort-pipeline'
        };
    }

    if (args.output === 'json') {
      console.log(JSON.stringify(output, null, 2));
    } else {
      if (output.success) {
        console.log('[OK] Finalization completed');
        if (output.dod_passed !== undefined) console.log(`  DoD: ${output.dod_passed ? 'PASSED' : 'FAILED'}`);
        if (output.status) console.log(`  Status: ${output.status}`);
        if (output.summary) {
          console.log(`  Duration: ${output.summary.timing?.duration_human}`);
          console.log(`  Iterations: ${output.summary.iterations?.total}`);
        }
      } else {
        console.log('[ERROR]', output.error);
        console.log('  Message:', output.message);
      }
    }

    process.exit(output.success ? 0 : 1);

  } catch (error) {
    const output = {
      success: false,
      error: 'EXECUTION-ERROR',
      message: error.message
    };
    console.log(JSON.stringify(output, null, 2));
    process.exit(1);
  }
}

main();

