#!/usr/bin/env node
'use strict';
/**
 * @owner mais_dev_team
 * MAIS+ Pipeline State Management v1.0
 * P0: Save/load/update pipeline state with history tracking
 *
 * Usage:
 *   node pipeline-state.js --save --path <path> --data <json-file>
 *   node pipeline-state.js --load --path <path>
 *   node pipeline-state.js --update-step --path <path> --step <name> --status <status>
 *   node pipeline-state.js --add-history --path <path> --event <event> --step <step> --message <msg>
 *   node pipeline-state.js --update-loop --path <path> --increment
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
    filePath: null,
    dataFile: null,
    step: null,
    status: null,
    event: null,
    message: null,
    increment: false,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--save') {
      result.mode = 'save';
    } else if (arg === '--load') {
      result.mode = 'load';
    } else if (arg === '--update-step') {
      result.mode = 'update-step';
    } else if (arg === '--add-history') {
      result.mode = 'add-history';
    } else if (arg === '--update-loop') {
      result.mode = 'update-loop';
    } else if (arg === '--path' && args[i + 1]) {
      result.filePath = args[++i];
    } else if (arg === '--data' && args[i + 1]) {
      result.dataFile = args[++i];
    } else if (arg === '--step' && args[i + 1]) {
      result.step = args[++i];
    } else if (arg === '--status' && args[i + 1]) {
      result.status = args[++i];
    } else if (arg === '--event' && args[i + 1]) {
      result.event = args[++i];
    } else if (arg === '--message' && args[i + 1]) {
      result.message = args[++i];
    } else if (arg === '--increment') {
      result.increment = true;
    } else if (arg === '--output' && args[i + 1]) {
      result.output = args[++i];
    }
  }

  return result;
}

/**
 * Save state to file
 */
function saveState(filePath, dataFile) {
  try {
    if (!fs.existsSync(dataFile)) {
      return {
        success: false,
        error: 'DATA-FILE-NOT-FOUND',
        message: `Data file not found: ${dataFile}`
      };
    }

    const data = readJson(dataFile);
    if (!data) {
      return {
        success: false,
        error: 'INVALID-DATA',
        message: 'Failed to parse data file'
      };
    }

    ensureDir(path.dirname(filePath));
    writeJson(filePath, data);

    return {
      success: true,
      state_path: filePath,
      saved_at: new Date().toISOString()
    };
  } catch (e) {
    return {
      success: false,
      error: 'SAVE-ERROR',
      message: e.message
    };
  }
}

/**
 * Load state from file
 */
function loadState(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      return {
        success: false,
        error: 'STATE-NOT-FOUND',
        message: `State file not found: ${filePath}`
      };
    }

    const state = readJson(filePath);
    return {
      success: true,
      state: state,
      loaded_at: new Date().toISOString()
    };
  } catch (e) {
    return {
      success: false,
      error: 'LOAD-ERROR',
      message: e.message
    };
  }
}

/**
 * Update step status
 */
function updateStep(filePath, step, status) {
  try {
    const state = readJson(filePath);
    if (!state) {
      return {
        success: false,
        error: 'STATE-NOT-FOUND',
        message: `State file not found: ${filePath}`
      };
    }

    if (!state.steps) {
      state.steps = {};
    }

    if (!state.steps[step]) {
      state.steps[step] = {};
    }

    state.steps[step].status = status;
    state.steps[step].updated_at = new Date().toISOString();

    writeJson(filePath, state);

    return {
      success: true,
      step: step,
      new_status: status,
      updated_at: new Date().toISOString()
    };
  } catch (e) {
    return {
      success: false,
      error: 'UPDATE-ERROR',
      message: e.message
    };
  }
}

/**
 * Add history entry
 */
function addHistory(filePath, event, step, message) {
  try {
    const state = readJson(filePath);
    if (!state) {
      return {
        success: false,
        error: 'STATE-NOT-FOUND',
        message: `State file not found: ${filePath}`
      };
    }

    if (!state.history) {
      state.history = [];
    }

    const entry = {
      event: event,
      step: step,
      message: message,
      timestamp: new Date().toISOString()
    };

    state.history.push(entry);

    writeJson(filePath, state);

    return {
      success: true,
      entry: entry,
      history_length: state.history.length
    };
  } catch (e) {
    return {
      success: false,
      error: 'HISTORY-ERROR',
      message: e.message
    };
  }
}

/**
 * Update loop iteration
 */
function updateLoop(filePath, increment) {
  try {
    const state = readJson(filePath);
    if (!state) {
      return {
        success: false,
        error: 'STATE-NOT-FOUND',
        message: `State file not found: ${filePath}`
      };
    }

    if (!state.context) {
      state.context = {};
    }

    if (!state.context.pipeline_loop_control) {
      state.context.pipeline_loop_control = {
        current_iteration: 0,
        max_iterations: 5
      };
    }

    if (increment) {
      state.context.pipeline_loop_control.current_iteration++;
    }

    writeJson(filePath, state);

    return {
      success: true,
      current_iteration: state.context.pipeline_loop_control.current_iteration,
      max_iterations: state.context.pipeline_loop_control.max_iterations,
      updated_at: new Date().toISOString()
    };
  } catch (e) {
    return {
      success: false,
      error: 'LOOP-ERROR',
      message: e.message
    };
  }
}

/**
 * Main execution
 */
function main() {
  const args = parseArgs();

  try {
    let output = { success: true };

    switch (args.mode) {
      case 'save':
        if (!args.filePath || !args.dataFile) {
          output = {
            success: false,
            error: 'MISSING-ARGS',
            message: '--path and --data arguments required'
          };
          break;
        }
        output = saveState(args.filePath, args.dataFile);
        break;

      case 'load':
        if (!args.filePath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--path argument required'
          };
          break;
        }
        output = loadState(args.filePath);
        break;

      case 'update-step':
        if (!args.filePath || !args.step || !args.status) {
          output = {
            success: false,
            error: 'MISSING-ARGS',
            message: '--path, --step, and --status arguments required'
          };
          break;
        }
        output = updateStep(args.filePath, args.step, args.status);
        break;

      case 'add-history':
        if (!args.filePath || !args.event || !args.step) {
          output = {
            success: false,
            error: 'MISSING-ARGS',
            message: '--path, --event, and --step arguments required'
          };
          break;
        }
        output = addHistory(args.filePath, args.event, args.step, args.message || '');
        break;

      case 'update-loop':
        if (!args.filePath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--path argument required'
          };
          break;
        }
        output = updateLoop(args.filePath, args.increment);
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-MODE',
          message: 'Specify --save, --load, --update-step, --add-history, or --update-loop'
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
