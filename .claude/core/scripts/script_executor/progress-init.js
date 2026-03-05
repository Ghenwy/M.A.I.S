#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ Framework - Progress Init Script
 *
 * Deterministic progress_executor.json initialization for mais_executor E1.
 * Creates progress file from template with extracted plan metadata.
 *
 * @created 2026-02-20
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readJson } = require('../shared/file-utils');

// Import shared utilities
const { getProjectRoot } = require('../shared/project-root');
const { calculateMinimumSubphases, getMinimumSubphasesRuleText } = require('../shared/minimum-subphases');

// Project root detection (using centralized resolver)
const PROJECT_ROOT = getProjectRoot();

/**
 * @owner mais_ops_docs_one
 * Generate unique executor ID
 * @param {string} projectId - Project identifier
 * @returns {string} Executor ID in format EXEC-{project}-{timestamp}
 */
function generateExecutorId(projectId) {
  const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  return `EXEC-${projectId}-${timestamp}`;
}

/**
 * @owner mais_ops_docs_one
 * Extract execution order from plan dependency graph
 * @param {Object} plan - Plan content
 * @returns {Array<string>} Execution order array
 */
function extractExecutionOrder(plan) {
  if (plan.dependency_graph && plan.dependency_graph.execution_order) {
    return plan.dependency_graph.execution_order;
  }

  // Fallback: generate from phases
  const order = [];
  if (plan.phases && Array.isArray(plan.phases)) {
    for (const phase of plan.phases) {
      if (phase.subphases && Array.isArray(phase.subphases)) {
        for (const subphase of phase.subphases) {
          if (subphase.id) {
            order.push(subphase.id);
          }
        }
      }
    }
  }
  return order;
}

/**
 * @owner mais_ops_docs_one
 * Extract checkpoints from plan
 * @param {Object} plan - Plan content
 * @returns {Object} Checkpoints object
 */
function extractCheckpoints(plan) {
  const checkpoints = {
    passed: [],
    failed: [],
    pending: []
  };

  if (plan.checkpoints && Array.isArray(plan.checkpoints)) {
    for (const cp of plan.checkpoints) {
      checkpoints.pending.push({
        checkpoint_id: cp.id || cp.checkpoint_id,
        after_subphases: cp.after_subphases || []
      });
    }
  }

  return checkpoints;
}

/**
 * @owner mais_ops_docs_one
 * Initialize progress_executor.json
 * @param {Object} options - Initialization options
 * @param {string} options.planPath - Path to implementation plan
 * @param {string} [options.executorId] - Custom executor ID (optional)
 * @param {boolean} [options.force] - Overwrite existing progress file
 * @returns {Object} Initialization result
 */
function initProgress(options) {
  const { planPath, executorId, force = false } = options;

  // Validate plan path
  const fullPlanPath = path.isAbsolute(planPath)
    ? planPath
    : path.join(PROJECT_ROOT, planPath);

  if (!fs.existsSync(fullPlanPath)) {
    return {
      success: false,
      error: 'PLAN-NOT-FOUND',
      message: `Plan file not found: ${planPath}`
    };
  }

  // Read and parse plan
  let plan;
  try {
    plan = readJson(fullPlanPath);
  } catch (e) {
    return {
      success: false,
      error: 'PLAN-INVALID-JSON',
      message: `Cannot parse plan: ${e.message}`
    };
  }

  // Extract required metadata
  if (!plan.metadata || !plan.metadata.project_id) {
    return {
      success: false,
      error: 'PLAN-MISSING-METADATA',
      message: 'Plan missing metadata.project_id'
    };
  }

  const projectId = plan.metadata.project_id;

  // Detect plan type
  let planType = 'TRADITIONAL';
  if (plan.metadata.methodology === 'ATDD' || planPath.includes('_atdd.json')) {
    planType = 'ATDD';
  }

  // Determine output directory
  const outputDir = path.join(PROJECT_ROOT, '.claude/Framework/commands/mais_executor');
  const progressPath = path.join(outputDir, 'progress_executor.json');

  // Check existing progress
  if (fs.existsSync(progressPath) && !force) {
    let existingProgress;
    try {
      existingProgress = readJson(progressPath);
    } catch (e) {
      // Ignore parse errors, will overwrite
    }

    if (existingProgress && existingProgress.status !== 'COMPLETED' && existingProgress.status !== 'ABORTED') {
      return {
        success: false,
        error: 'PROGRESS-EXISTS',
        message: `Progress file exists with status: ${existingProgress.status}. Use --force to overwrite.`,
        existing_status: existingProgress.status,
        existing_executor_id: existingProgress.executor_id
      };
    }
  }

  // Ensure output directory exists
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Generate executor ID
  const execId = executorId || generateExecutorId(projectId);

  // Extract execution order
  const executionOrder = extractExecutionOrder(plan);
  const minimumSubphases = calculateMinimumSubphases(executionOrder.length);

  // Extract checkpoints
  const checkpoints = extractCheckpoints(plan);

  // Build progress object
  const now = new Date().toISOString();
  const progress = {
    executor_id: execId,
    plan_type: planType,
    plan_path: planPath.replace(/\\/g, '/'),
    started: now,
    status: 'INITIALIZING',
    hard_rules: {
      minimum_subphases: minimumSubphases,
      completed_count: 0,
      minimum_met: false,
      minimum_rule: getMinimumSubphasesRuleText(),
      minimum_basis_total_subphases: executionOrder.length,
      loop_iterations: 0,
      user_override: false
    },
    execution_state: {
      current_phase: null,
      current_subphase: null,
      resume_point: null,
      execution_order: executionOrder,
      completed_subphases: [],
      failed_subphases: [],
      skipped_subphases: [],
      blocked_subphases: []
    },
    timing: {
      started_at: now,
      eta_seconds: null,
      avg_subphase_seconds: null
    },
    checkpoints: checkpoints,
    self_healing: {
      auto_retries: 0,
      auto_patches: 0,
      escalated: []
    },
    atdd_tracking: planType === 'ATDD' ? {
      tests_red: [],
      tests_green: [],
      tests_blocked: [],
      acceptance_validated: [],
      acceptance_pending: [],
      red_to_green_transitions: []
    } : undefined,
    reentries: [],
    snapshots: [],
    plan_writes: [],
    metrics: {
      total_execution_time_seconds: 0,
      average_subphase_time_seconds: 0,
      agent_usage: {},
      retry_count: 0,
      skip_count: 0
    },
    errors: []
  };

  // Remove undefined fields
  Object.keys(progress).forEach(key => {
    if (progress[key] === undefined) {
      delete progress[key];
    }
  });

  // Write progress file
  try {
    fs.writeFileSync(progressPath, JSON.stringify(progress, null, 2));
  } catch (e) {
    return {
      success: false,
      error: 'PROGRESS-WRITE-FAILED',
      message: `Cannot write progress file: ${e.message}`
    };
  }

  // Ensure snapshots directory exists
  const snapshotsDir = path.join(outputDir, 'snapshots', projectId);
  if (!fs.existsSync(snapshotsDir)) {
    fs.mkdirSync(snapshotsDir, { recursive: true });
  }

  return {
    success: true,
    executor_id: execId,
    progress_path: path.relative(PROJECT_ROOT, progressPath).replace(/\\/g, '/'),
    plan_type: planType,
    project_id: projectId,
    subphases_count: executionOrder.length,
    checkpoints_count: checkpoints.pending.length,
    initialized_at: now
  };
}

/**
 * @owner mais_ops_docs_one
 * Auto-detect latest plan file (F-018 fix)
 * Searches for implementation_plan.json in standard locations
 * @returns {Object} Detection result with plan path or error
 */
function autoDetectPlan() {
  const searchPaths = [
    '.claude/Framework/commands/mais_plan_creator/implementation_plan.json',
    '.claude/Framework/commands/mais_plan_creator/plans/implementation_plan.json',
    '.claude/Framework/commands/mais_plan_creator/latest/implementation_plan.json',
    '.claude/Framework/temp/implementation_plan.json'
  ];

  // Also search for ATDD plans
  const atddPaths = searchPaths.map(p => p.replace('implementation_plan.json', 'implementation_plan_atdd.json'));

  const allPaths = [...searchPaths, ...atddPaths];

  let latestPlan = null;
  let latestMtime = 0;

  for (const searchPath of allPaths) {
    const fullPath = path.join(PROJECT_ROOT, searchPath);
    if (fs.existsSync(fullPath)) {
      const stat = fs.statSync(fullPath);
      if (stat.mtimeMs > latestMtime) {
        latestMtime = stat.mtimeMs;
        latestPlan = searchPath;
      }
    }
  }

  if (latestPlan) {
    return {
      found: true,
      plan_path: latestPlan,
      mtime: new Date(latestMtime).toISOString()
    };
  }

  return {
    found: false,
    message: 'No implementation_plan.json found in standard locations',
    searched: allPaths
  };
}

/**
 * @owner mais_ops_docs_one
 * Ensure progress is initialized (F-018 fix)
 * Auto-creates progress file if missing
 * @param {Object} options - Options
 * @returns {Object} Initialization or existing status result
 */
function ensureProgressInitialized(options = {}) {
  const { force = false } = options;

  // Check existing progress
  const status = getProgressStatus();

  if (status.exists && !status.error && status.status !== 'COMPLETED' && status.status !== 'ABORTED' && !force) {
    return {
      success: true,
      already_exists: true,
      ...status
    };
  }

  // Auto-detect plan
  const detection = autoDetectPlan();

  if (!detection.found) {
    return {
      success: false,
      error: 'NO-PLAN-FOUND',
      message: detection.message,
      hint: 'Run /mais_plan_creator first to generate an implementation plan'
    };
  }

  // Initialize progress
  return initProgress({
    planPath: detection.plan_path,
    force: force
  });
}

/**
 * @owner mais_ops_docs_one
 * Get current progress status
 * @returns {Object} Current progress or null
 */
function getProgressStatus() {
  const progressPath = path.join(PROJECT_ROOT, '.claude/Framework/commands/mais_executor/progress_executor.json');

  if (!fs.existsSync(progressPath)) {
    return {
      exists: false,
      message: 'No progress file found'
    };
  }

  try {
    const progress = readJson(progressPath);
    return {
      exists: true,
      executor_id: progress.executor_id,
      status: progress.status,
      plan_path: progress.plan_path,
      plan_type: progress.plan_type,
      completed_count: progress.hard_rules?.completed_count || 0,
      total_subphases: progress.execution_state?.execution_order?.length || 0,
      started: progress.started,
      current_subphase: progress.execution_state?.current_subphase
    };
  } catch (e) {
    return {
      exists: true,
      error: 'PROGRESS-CORRUPT',
      message: `Cannot parse progress file: ${e.message}`
    };
  }
}

// CLI Interface
function printUsage() {
  console.log(`
MAIS+ Progress Init - Initialize progress_executor.json

Usage:
  node progress-init.js --init --plan-path <path>
  node progress-init.js --status
  node progress-init.js --detect
  node progress-init.js --ensure
  node progress-init.js --init --plan-path <path> --force

Commands:
  --init          Initialize new progress file
  --status        Get current progress status
  --detect        Auto-detect latest implementation plan
  --ensure        Ensure progress exists (auto-detect and init if missing)
  --auto          Alias for --ensure

Options:
  --plan-path     Path to implementation plan (required for --init)
  --executor-id   Custom executor ID (optional)
  --force         Overwrite existing progress file
  --output json   Output as JSON (default)
  --output text   Output as human-readable text

Exit Codes:
  0 - Success
  1 - Error (see error code in output)
`);
}

function parseArgs(args) {
  const result = {
    command: null,
    planPath: null,
    executorId: null,
    force: false,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '--init':
        result.command = 'init';
        break;
      case '--status':
        result.command = 'status';
        break;
      case '--auto':
      case '--ensure':
        result.command = 'ensure';
        break;
      case '--detect':
        result.command = 'detect';
        break;
      case '--plan-path':
        result.planPath = args[++i];
        break;
      case '--executor-id':
        result.executorId = args[++i];
        break;
      case '--force':
        result.force = true;
        break;
      case '--output':
        result.output = args[++i];
        break;
      case '--help':
      case '-h':
        result.command = 'help';
        break;
    }
  }

  return result;
}

// Main CLI
if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  let result;

  switch (args.command) {
    case 'help':
      printUsage();
      process.exit(0);

    case 'status':
      result = getProgressStatus();
      break;

    case 'detect': {
      result = autoDetectPlan();
      if (result.found) {
        result.success = true;
      } else {
        result.success = false;
        result.error = 'NO-PLAN-FOUND';
      }
      break;
    }

    case 'ensure':
      result = ensureProgressInitialized({ force: args.force });
      break;

    case 'init':
      if (!args.planPath) {
        result = { success: false, error: 'MISSING_PLAN_PATH', message: '--plan-path required for init' };
      } else {
        result = initProgress({
          planPath: args.planPath,
          executorId: args.executorId,
          force: args.force
        });
      }
      break;

    default:
      // Default: status
      result = getProgressStatus();
  }

  if (args.output === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    if (result.success === false) {
      console.log(`[ERROR] ${result.error}`);
      if (result.message) console.log(`  Message: ${result.message}`);
    } else if (result.exists === false) {
      console.log('[INFO] No progress file found');
    } else {
      console.log(`[OK] Executor: ${result.executor_id}`);
      console.log(`  Status: ${result.status}`);
      console.log(`  Progress: ${result.completed_count}/${result.total_subphases}`);
    }
  }

  process.exit(result.success === false ? 1 : 0);
}

module.exports = {
  initProgress,
  getProgressStatus,
  autoDetectPlan,
  ensureProgressInitialized,
  generateExecutorId,
  extractExecutionOrder,
  extractCheckpoints,
  calculateMinimumSubphases
};

