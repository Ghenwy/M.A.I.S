#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Framework - Plan Marker Script
 *
 * Deterministic plan subphase marking for mais_executor E9.
 * Updates implementation plan with subphase completion status.
 *
 * @created 2026-02-20
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const { readJson, writeJson } = require('../shared/file-utils');

// Import shared utilities
const { getProjectRoot } = require('../shared/project-root');

// Project root detection (using centralized resolver)
const PROJECT_ROOT = getProjectRoot();

// Which plan field receives the timestamp of a mark. PENDING resets and gets none.
const TIMESTAMP_FIELD_BY_STATUS = {
  IN_PROGRESS: 'started_at',
  COMPLETED: 'completed_at',
  FAILED: 'completed_at',
  SKIPPED: 'completed_at',
  BLOCKED: 'blocked_at'
};

// Progress list that holds a subphase in each final state.
const PROGRESS_LIST_BY_STATUS = {
  COMPLETED: 'completed_subphases',
  FAILED: 'failed_subphases',
  SKIPPED: 'skipped_subphases',
  BLOCKED: 'blocked_subphases'
};

/**
 * True when the plan being marked is the plan the progress file tracks. Both paths are
 * resolved against the project root, so relative and absolute forms compare equal.
 */
function isSamePlan(progressPlanPath, markedPlanPath) {
  if (!progressPlanPath || !markedPlanPath) {
    return false;
  }
  const trackedPlan = path.resolve(PROJECT_ROOT, progressPlanPath);
  const markedPlan = path.resolve(PROJECT_ROOT, markedPlanPath);
  return trackedPlan === markedPlan;
}

/**
 * Reflect a subphase mark in progress_executor.json, so the progress file (which the TUI
 * and --status read) follows the plan instead of staying at INITIALIZING.
 * Mutates and returns `progress`.
 * @param {Object} progress - Content of progress_executor.json
 * @param {string} phaseId - Phase that owns the subphase
 * @param {string} subphaseId - Subphase ID
 * @param {string} status - New subphase status
 * @returns {Object} The same progress object
 */
function applySubphaseStatus(progress, phaseId, subphaseId, status) {
  const state = progress.execution_state;
  if (!state) {
    return progress;
  }
  const executionOrder = Array.isArray(state.execution_order) ? state.execution_order : [];
  if (!executionOrder.includes(subphaseId)) {
    // Not a subphase of the run this progress file tracks.
    return progress;
  }

  for (const listName of Object.values(PROGRESS_LIST_BY_STATUS)) {
    const currentList = Array.isArray(state[listName]) ? state[listName] : [];
    state[listName] = currentList.filter((id) => id !== subphaseId);
  }
  const targetList = PROGRESS_LIST_BY_STATUS[status];
  if (targetList) {
    state[targetList].push(subphaseId);
  }

  if (status === 'IN_PROGRESS') {
    state.current_subphase = subphaseId;
    state.current_phase = phaseId || null;
  } else if (state.current_subphase === subphaseId) {
    state.current_subphase = null;
  }

  const completedCount = state.completed_subphases.length;
  if (progress.hard_rules) {
    progress.hard_rules.completed_count = completedCount;
    progress.hard_rules.minimum_met = completedCount >= progress.hard_rules.minimum_subphases;
  }

  const closedCount = completedCount + state.skipped_subphases.length;
  const allClosed = closedCount >= executionOrder.length;
  // Too many skipped subphases leave the run open: it did not meet its minimum.
  const minimumMet = progress.hard_rules ? progress.hard_rules.minimum_met === true : true;
  const userStopped = progress.status === 'PAUSED' || progress.status === 'ABORTED';
  if (allClosed && minimumMet) {
    progress.status = 'COMPLETED';
  } else if (!userStopped) {
    progress.status = 'RUNNING';
  }
  return progress;
}

/**
 * @owner mais_ops_docs_one
 * Find subphase in plan structure
 * @param {Object} plan - Plan content
 * @param {string} subphaseId - Subphase ID to find
 * @returns {Object|null} { phase, phaseIndex, subphase, subphaseIndex }
 */
function findSubphase(plan, subphaseId) {
  if (!plan.phases || !Array.isArray(plan.phases)) {
    return null;
  }

  for (let phaseIndex = 0; phaseIndex < plan.phases.length; phaseIndex++) {
    const phase = plan.phases[phaseIndex];
    if (!phase.subphases || !Array.isArray(phase.subphases)) {
      continue;
    }

    for (let subphaseIndex = 0; subphaseIndex < phase.subphases.length; subphaseIndex++) {
      const subphase = phase.subphases[subphaseIndex];
      if (subphase.id === subphaseId) {
        return { phase, phaseIndex, subphase, subphaseIndex };
      }
    }
  }

  return null;
}

/**
 * @owner mais_ops_docs_one
 * Mark subphase in implementation plan
 * @param {Object} options - Mark options
 * @param {string} options.planPath - Path to implementation plan
 * @param {string} options.subphaseId - Subphase ID (SP-PHASE-NN)
 * @param {string} options.status - New status (COMPLETED/FAILED/SKIPPED/BLOCKED)
 * @param {string} [options.completedBy] - Agent that completed subphase
 * @param {string} [options.notes] - Additional notes
 * @param {number} [options.actualTimeMinutes] - Actual execution time
 * @param {string} [options.result] - Result details (for ATDD: test state, etc.)
 * @returns {Object} Mark result
 */
function markSubphase(options) {
  const {
    planPath,
    subphaseId,
    status,
    completedBy,
    notes = '',
    actualTimeMinutes,
    result
  } = options;

  // Validate required fields
  if (!planPath) {
    return { success: false, error: 'MISSING_PLAN_PATH', message: 'planPath is required' };
  }
  if (!subphaseId) {
    return { success: false, error: 'MISSING_SUBPHASE_ID', message: 'subphaseId is required' };
  }
  if (!status) {
    return { success: false, error: 'MISSING_STATUS', message: 'status is required' };
  }

  // Validate status
  const validStatuses = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'SKIPPED', 'BLOCKED'];
  if (!validStatuses.includes(status)) {
    return {
      success: false,
      error: 'INVALID_STATUS',
      message: `Invalid status: ${status}. Valid: ${validStatuses.join(', ')}`
    };
  }

  // Validate subphase ID format
  if (!/^SP-[A-Z]+-\d{2}$/.test(subphaseId)) {
    return {
      success: false,
      error: 'INVALID_SUBPHASE_ID',
      message: `Invalid subphase ID format: ${subphaseId}. Expected: SP-PHASE-NN`
    };
  }

  // Read plan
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

  // Find subphase
  const found = findSubphase(plan, subphaseId);
  if (!found) {
    return {
      success: false,
      error: 'SUBPHASE-NOT-FOUND',
      message: `Subphase not found in plan: ${subphaseId}`
    };
  }

  // Update subphase fields
  const timestamp = new Date().toISOString();
  const fieldsUpdated = [];

  const subphase = found.subphase;

  if (subphase.status !== status) {
    subphase.status = status;
    fieldsUpdated.push('status');
  }

  if (completedBy != null && subphase.completed_by !== completedBy) {
    subphase.completed_by = completedBy;
    fieldsUpdated.push('completed_by');
  }

  const timestampField = TIMESTAMP_FIELD_BY_STATUS[status];
  if (timestampField) {
    subphase[timestampField] = timestamp;
    fieldsUpdated.push(timestampField);
  }

  if (notes && subphase.notes !== notes) {
    subphase.notes = notes;
    fieldsUpdated.push('notes');
  }

  if (actualTimeMinutes != null && subphase.actual_time_minutes !== actualTimeMinutes) {
    subphase.actual_time_minutes = actualTimeMinutes;
    fieldsUpdated.push('actual_time_minutes');
  }

  if (result != null) {
    subphase.result = result;
    fieldsUpdated.push('result');
  }

  // Write updated plan
  try {
    fs.writeFileSync(fullPlanPath, JSON.stringify(plan, null, 2));
  } catch (e) {
    return {
      success: false,
      error: 'PLAN-WRITE-FAILED',
      message: `Cannot write plan: ${e.message}`
    };
  }

  // Update progress file with plan write record
  const progressPath = path.join(
    PROJECT_ROOT,
    '.claude/Framework/commands/mais_executor/progress_executor.json'
  );

  if (fs.existsSync(progressPath)) {
    try {
      const progress = readJson(progressPath);

      if (!progress.plan_writes) {
        progress.plan_writes = [];
      }

      progress.plan_writes.push({
        timestamp: timestamp,
        subphase_id: subphaseId,
        fields_updated: fieldsUpdated,
        file: planPath.replace(/\\/g, '/')
      });

      const markedPlan = planPath.replace(/\\/g, '/');
      if (isSamePlan(progress.plan_path, markedPlan)) {
        applySubphaseStatus(progress, found.phase.id, subphaseId, status);
      }

      writeJson(progressPath, progress, true);
    } catch (e) {
      // Non-fatal: plan updated but progress not logged
    }
  }

  return {
    success: true,
    subphase_id: subphaseId,
    status: status,
    fields_updated: fieldsUpdated,
    completed_at: timestamp,
    plan_path: planPath.replace(/\\/g, '/')
  };
}

/**
 * @owner mais_ops_docs_one
 * Get subphase status from plan
 * @param {string} planPath - Path to implementation plan
 * @param {string} subphaseId - Subphase ID
 * @returns {Object} Subphase status
 */
function getSubphaseStatus(planPath, subphaseId) {
  if (!planPath) {
    return {
      success: false,
      error: 'MISSING_PLAN_PATH',
      message: 'planPath is required'
    };
  }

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

  const found = findSubphase(plan, subphaseId);
  if (!found) {
    return {
      success: false,
      error: 'SUBPHASE-NOT-FOUND',
      message: `Subphase not found: ${subphaseId}`
    };
  }

  return {
    success: true,
    subphase_id: subphaseId,
    status: found.subphase.status || 'PENDING',
    completed_at: found.subphase.completed_at,
    completed_by: found.subphase.completed_by,
    notes: found.subphase.notes,
    actual_time_minutes: found.subphase.actual_time_minutes
  };
}

/**
 * @owner mais_ops_docs_one
 * Get completion statistics for plan
 * @param {string} planPath - Path to implementation plan
 * @returns {Object} Completion statistics
 */
function getCompletionStats(planPath) {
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

  const stats = {
    total: 0,
    pending: 0,
    in_progress: 0,
    completed: 0,
    failed: 0,
    skipped: 0,
    blocked: 0,
    by_phase: {}
  };

  if (plan.phases && Array.isArray(plan.phases)) {
    for (const phase of plan.phases) {
      const phaseName = phase.name || phase.id || 'unknown';
      stats.by_phase[phaseName] = { total: 0, completed: 0 };

      if (phase.subphases && Array.isArray(phase.subphases)) {
        for (const subphase of phase.subphases) {
          stats.total++;
          stats.by_phase[phaseName].total++;

          const status = (subphase.status || 'PENDING').toLowerCase();
          if (stats[status] !== undefined) stats[status]++;
          if (status === 'completed') stats.by_phase[phaseName].completed++;
        }
      }
    }
  }

  stats.completion_percentage = stats.total > 0
    ? Math.round((stats.completed / stats.total) * 100)
    : 0;

  return {
    success: true,
    plan_path: planPath.replace(/\\/g, '/'),
    stats: stats
  };
}

// CLI Interface
function printUsage() {
  console.log(`
MAIS+ Plan Marker - Mark subphase completion in implementation plan

Usage:
  node plan-marker.js --mark --plan-path <path> --subphase-id <id> --status <status> [options]
  node plan-marker.js --status --plan-path <path> --subphase-id <id>
  node plan-marker.js --stats --plan-path <path>

Commands:
  --mark          Mark subphase with new status
  --status        Get current subphase status
  --stats         Get completion statistics for plan

Options for --mark:
  --plan-path         Path to implementation plan (required)
  --subphase-id       Subphase ID SP-PHASE-NN (required)
  --status            New status (required): PENDING|IN_PROGRESS|COMPLETED|FAILED|SKIPPED|BLOCKED
  --completed-by      Agent that completed subphase
  --notes             Additional notes
  --actual-time       Actual execution time in minutes
  --result            Result details

Exit Codes:
  0 - Success
  1 - Error (see error code in output)
`);
}

function parseArgs(args) {
  const { parseCliArgs } = require('../shared/arg-parser');

  const ARG_DEFS = [
    { flag: '--mark', type: 'boolean', default: false },
    { flag: '--status', type: 'boolean', default: false },
    { flag: '--stats', type: 'boolean', default: false },
    { flag: '--help', aliases: ['-h'], type: 'boolean', default: false },
    { flag: '--plan-path', type: 'string', default: null },
    { flag: '--subphase-id', type: 'string', default: null },
    { flag: '--status-val', type: 'string', default: null },
    { flag: '--completed-by', type: 'string', default: null },
    { flag: '--notes', type: 'string', default: '' },
    { flag: '--actual-time', type: 'number', default: null },
    { flag: '--result', type: 'string', default: null },
    { flag: '--output', type: 'string', default: 'json' }
  ];

  const parsed = parseCliArgs(ARG_DEFS, args);

  let command = null;
  if (parsed.mark) command = 'mark';
  else if (parsed.status) command = 'status';
  else if (parsed.stats) command = 'stats';
  else if (parsed.help) command = 'help';

  return {
    command,
    planPath: parsed['plan-path'],
    subphaseId: parsed['subphase-id'],
    status: parsed['status-val'],
    completedBy: parsed['completed-by'],
    notes: parsed.notes || '',
    actualTimeMinutes: parsed['actual-time'],
    result: parsed.result,
    output: parsed.output
  };
}

// Main CLI
if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  let result;

  // Handle --status for both CLI parsing and subphase status
  if (args.command === 'status') {
    result = getSubphaseStatus(args.planPath, args.subphaseId);
  } else if (args.command === 'mark' && args.status === null && args.planPath && args.subphaseId) {
    // If user used --status as value, treat as mark command with status value
    // This handles: --mark --plan-path X --subphase-id Y --status COMPLETED
    // Re-parse to get status value
    for (let i = 0; i < process.argv.length; i++) {
      if (process.argv[i] === '--status' && i + 1 < process.argv.length) {
        args.status = process.argv[i + 1];
        break;
      }
    }
  }

  switch (args.command) {
    case 'help':
      printUsage();
      process.exit(0);

    case 'mark':
      // Re-parse for --status value (conflict with --status command)
      for (let i = 0; i < process.argv.length; i++) {
        if (process.argv[i] === '--status' && i + 1 < process.argv.length) {
          const nextArg = process.argv[i + 1];
          if (['PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'SKIPPED', 'BLOCKED'].includes(nextArg)) {
            args.status = nextArg;
          }
          break;
        }
      }

      result = markSubphase({
        planPath: args.planPath,
        subphaseId: args.subphaseId,
        status: args.status,
        completedBy: args.completedBy,
        notes: args.notes,
        actualTimeMinutes: args.actualTimeMinutes,
        result: args.result
      });
      break;

    case 'status':
      result = getSubphaseStatus(args.planPath, args.subphaseId);
      break;

    case 'stats':
      result = getCompletionStats(args.planPath);
      break;

    default:
      result = { success: false, error: 'NO_COMMAND', message: 'Specify --mark, --status, or --stats' };
  }

  if (args.output === 'json') {
    console.log(JSON.stringify(result));
  } else {
    if (result.success === false) {
      console.log(`Error: ${result.error} - ${result.message}`);
    } else if (args.command === 'stats') {
      console.log(`
Plan Completion Statistics
===========================
Total Subphases: ${result.stats.total}
Completed: ${result.stats.completed}
Pending: ${result.stats.pending}
In Progress: ${result.stats.in_progress}
Failed: ${result.stats.failed}
Skipped: ${result.stats.skipped}
Blocked: ${result.stats.blocked}
Overall Completion: ${result.stats.completion_percentage}%

Plan: ${result.plan_path}
`);
    } else {
      console.log(`Subphase: ${result.subphase_id} - Status: ${result.status}`);
    }
  }

  process.exit(result.success === false ? 1 : 0);
}

module.exports = {
  markSubphase,
  getSubphaseStatus,
  getCompletionStats,
  findSubphase,
  applySubphaseStatus,
  isSamePlan
};
