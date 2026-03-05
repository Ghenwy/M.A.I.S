#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline State v1.0
 * Atomic state persistence for mais_dev_team pipeline
 *
 * Usage:
 *   node pipeline-state.js --load --path <path> --output json
 *   node pipeline-state.js --save --path <path> --data <json> --output json
 *   node pipeline-state.js --update-step --path <path> --step <name> --status <status>
 *   node pipeline-state.js --add-history --path <path> --event <type> --step <name> --message <msg>
 *   node pipeline-state.js --update-loop --path <path> --increment --output json
 *
 * Output: JSON { success, ... }
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readJson } = require('../shared/file-utils');

// Import shared utilities
const { getProjectRoot } = require('../shared/project-root');

// Project root detection (using centralized resolver)
const PROJECT_ROOT = getProjectRoot();

/**
 * @owner mais_ops_docs_one
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    command: null,
    statePath: null,
    data: null,
    step: null,
    status: null,
    event: null,
    message: null,
    increment: false,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '--load':
        result.command = 'load';
        break;
      case '--save':
        result.command = 'save';
        break;
      case '--update-step':
        result.command = 'update-step';
        break;
      case '--add-history':
        result.command = 'add-history';
        break;
      case '--update-loop':
        result.command = 'update-loop';
        break;
      case '--path':
        result.statePath = args[++i];
        break;
      case '--data':
        result.data = args[++i];
        break;
      case '--step':
        result.step = args[++i];
        break;
      case '--status':
        result.status = args[++i];
        break;
      case '--event':
        result.event = args[++i];
        break;
      case '--message':
        result.message = args[++i];
        break;
      case '--increment':
        result.increment = true;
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

/**
 * @owner mais_ops_docs_one
 * Print usage information
 */
function printUsage() {
  console.log(`
MAIS+ Pipeline State - Atomic state persistence

Usage:
  node pipeline-state.js --load --path <path>
  node pipeline-state.js --save --path <path> --data <json>
  node pipeline-state.js --update-step --path <path> --step <name> --status <status>
  node pipeline-state.js --add-history --path <path> --event <type> --step <name> --message <msg>
  node pipeline-state.js --update-loop --path <path> [--increment]

Commands:
  --load              Load state from file
  --save              Save state to file (atomic)
  --update-step       Update step status
  --add-history       Add history entry
  --update-loop       Update loop control state

Options:
  --path              State file path
  --data              JSON data to save
  --step              Step name (prd, plan, exec, analyst, fixer, verify)
  --status            Status (pending, running, complete, failed, skipped)
  --event             Event type (started, completed, failed, retrying, etc.)
  --message           Event message
  --increment         Increment iteration counter
  --output json       Output as JSON (default)
  --help, -h          Show this help

Exit Codes:
  0 - Success
  1 - Error (see error code in output)
`);
}

/**
 * @owner mais_ops_docs_one
 * Resolve path (absolute or relative to project root)
 */
function resolvePath(inputPath) {
  if (!inputPath) return null;
  if (path.isAbsolute(inputPath)) return inputPath;
  return path.join(PROJECT_ROOT, inputPath);
}

/**
 * @owner mais_ops_docs_one
 * Compute checksum of state
 */
function computeChecksum(state) {
  const content = JSON.stringify(state);
  return 'sha256:' + crypto.createHash('sha256').update(content).digest('hex').substring(0, 16);
}

/**
 * @owner mais_ops_docs_one
 * Load state from file
 */
function loadState(statePath) {
  const fullPath = resolvePath(statePath);

  if (!fs.existsSync(fullPath)) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  try {
    const content = fs.readFileSync(fullPath, 'utf8');
    const state = JSON.parse(content);
    const checksum = computeChecksum(state);

    return {
      success: true,
      state: state,
      checksum: checksum,
      loaded_at: new Date().toISOString()
    };
  } catch (e) {
    return {
      success: false,
      error: 'STATE-INVALID-JSON',
      message: `Cannot parse state file: ${e.message}`
    };
  }
}

/**
 * @owner mais_ops_docs_one
 * Save state to file (atomic write)
 */
function saveState(statePath, data) {
  const fullPath = resolvePath(statePath);

  if (!data) {
    return {
      success: false,
      error: 'MISSING-DATA',
      message: '--data argument required for --save'
    };
  }

  try {
    let state;

    // Check if data is a file path
    if (typeof data === 'string') {
      const dataPath = resolvePath(data);
      if (fs.existsSync(dataPath) && fs.statSync(dataPath).isFile()) {
        // Read from file
        state = readJson(dataPath);
      } else {
        // Parse as JSON string
        state = JSON.parse(data);
      }
    } else {
      state = data;
    }

    // Update timestamp
    if (state.metadata) {
      state.metadata.updated = new Date().toISOString();
    }

    // Ensure directory exists
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Atomic write: temp file + rename
    const tempPath = fullPath + '.tmp';
    fs.writeFileSync(tempPath, JSON.stringify(state, null, 2));
    fs.renameSync(tempPath, fullPath);

    const checksum = computeChecksum(state);

    return {
      success: true,
      saved_at: state.metadata?.updated,
      checksum: checksum,
      state_path: statePath
    };
  } catch (e) {
    return {
      success: false,
      error: 'SAVE-FAILED',
      message: `Failed to save state: ${e.message}`
    };
  }
}

/**
 * @owner mais_ops_docs_one
 * Update step status
 */
function updateStep(statePath, step, status) {
  const loadResult = loadState(statePath);

  if (!loadResult.success) {
    return loadResult;
  }

  const state = loadResult.state;
  const now = new Date().toISOString();

  // Valid steps
  const validSteps = ['prd', 'plan', 'exec', 'analyst', 'fixer', 'verify'];
  if (!validSteps.includes(step)) {
    return {
      success: false,
      error: 'INVALID-STEP',
      message: `Invalid step: ${step}. Must be one of: ${validSteps.join(', ')}`
    };
  }

  // Valid statuses
  const validStatuses = ['pending', 'running', 'complete', 'failed', 'skipped', 'retrying'];
  if (!validStatuses.includes(status)) {
    return {
      success: false,
      error: 'INVALID-STATUS',
      message: `Invalid status: ${status}. Must be one of: ${validStatuses.join(', ')}`
    };
  }

  // Update step
  if (!state.steps) state.steps = {};
  if (!state.steps[step]) state.steps[step] = {};

  const previousStatus = state.steps[step].status;
  state.steps[step].status = status;

  // Update timestamps
  if (status === 'running') {
    state.steps[step].started_at = now;
  } else if (status === 'complete' || status === 'failed' || status === 'skipped') {
    state.steps[step].completed_at = now;
    if (state.steps[step].started_at) {
      const started = new Date(state.steps[step].started_at);
      state.steps[step].duration_seconds = Math.round((new Date(now) - started) / 1000);
    }
  }

  // Update overall state
  if (!state.state) state.state = {};
  state.state.previous_step = state.state.current_step;
  state.state.current_step = step.toUpperCase() + '_' + status.toUpperCase();

  // Count completed steps
  const completedCount = Object.values(state.steps).filter(s => s.status === 'complete').length;
  state.state.completed_steps = completedCount;

  // Save
  const saveResult = saveState(statePath, state);

  if (!saveResult.success) {
    return saveResult;
  }

  return {
    success: true,
    step: step,
    previous_status: previousStatus,
    new_status: status,
    updated_at: now,
    checksum: saveResult.checksum
  };
}

/**
 * @owner mais_ops_docs_one
 * Add history entry
 */
function addHistory(statePath, event, step, message) {
  const loadResult = loadState(statePath);

  if (!loadResult.success) {
    return loadResult;
  }

  const state = loadResult.state;
  const now = new Date().toISOString();

  // Valid events
  const validEvents = ['started', 'completed', 'failed', 'retrying', 'paused', 'resumed', 'aborted', 'skipped', 'looping', 'verifying', 'escalated'];
  if (!validEvents.includes(event)) {
    return {
      success: false,
      error: 'INVALID-EVENT',
      message: `Invalid event: ${event}. Must be one of: ${validEvents.join(', ')}`
    };
  }

  // Initialize history if needed
  if (!state.history) state.history = [];

  // Add entry
  const entry = {
    timestamp: now,
    event: event,
    step: step || null,
    message: message || null
  };
  state.history.push(entry);

  // Limit history to 100 entries (FIFO)
  if (state.history.length > 100) {
    state.history = state.history.slice(-100);
  }

  // Save
  const saveResult = saveState(statePath, state);

  if (!saveResult.success) {
    return saveResult;
  }

  return {
    success: true,
    entry: entry,
    history_count: state.history.length,
    checksum: saveResult.checksum
  };
}

/**
 * @owner mais_ops_docs_one
 * Update loop control
 */
function updateLoop(statePath, increment) {
  const loadResult = loadState(statePath);

  if (!loadResult.success) {
    return loadResult;
  }

  const state = loadResult.state;
  const now = new Date().toISOString();

  // Initialize loop control if needed
  if (!state.context) state.context = {};
  if (!state.context.pipeline_loop_control) {
    state.context.pipeline_loop_control = {
      current_iteration: 0,
      max_iterations: 5,
      stagnation_count: 0,
      stagnation_threshold: 3,
      last_iteration_reason: null,
      last_error_signature: null,
      convergence_metrics: [],
      rollback_on_regression: true
    };
  }

  const loopControl = state.context.pipeline_loop_control;

  // Increment if requested
  if (increment) {
    loopControl.current_iteration++;
  }

  // Save
  const saveResult = saveState(statePath, state);

  if (!saveResult.success) {
    return saveResult;
  }

  return {
    success: true,
    current_iteration: loopControl.current_iteration,
    max_iterations: loopControl.max_iterations,
    stagnation_count: loopControl.stagnation_count,
    stagnation_threshold: loopControl.stagnation_threshold,
    remaining_iterations: loopControl.max_iterations - loopControl.current_iteration,
    checksum: saveResult.checksum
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

      case 'load':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--path is required for --load'
          };
        } else {
          output = loadState(args.statePath);
        }
        break;

      case 'save':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--path is required for --save'
          };
        } else {
          output = saveState(args.statePath, args.data);
        }
        break;

      case 'update-step':
        if (!args.statePath || !args.step || !args.status) {
          output = {
            success: false,
            error: 'MISSING-ARGS',
            message: '--path, --step, and --status are required for --update-step'
          };
        } else {
          output = updateStep(args.statePath, args.step, args.status);
        }
        break;

      case 'add-history':
        if (!args.statePath || !args.event) {
          output = {
            success: false,
            error: 'MISSING-ARGS',
            message: '--path and --event are required for --add-history'
          };
        } else {
          output = addHistory(args.statePath, args.event, args.step, args.message);
        }
        break;

      case 'update-loop':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--path is required for --update-loop'
          };
        } else {
          output = updateLoop(args.statePath, args.increment);
        }
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-COMMAND',
          message: 'Command required: --load, --save, --update-step, --add-history, or --update-loop'
        };
    }

    if (args.output === 'json') {
      console.log(JSON.stringify(output, null, 2));
    } else {
      if (output.success) {
        console.log('[OK] Operation completed');
        if (output.step) console.log(`  Step: ${output.step} -> ${output.new_status}`);
        if (output.current_iteration !== undefined) console.log(`  Iteration: ${output.current_iteration}/${output.max_iterations}`);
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

