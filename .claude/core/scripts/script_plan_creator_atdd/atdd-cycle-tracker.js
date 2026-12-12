#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * MAIS+ ATDD Cycle Tracker v1.0
 * P0: Track ATDD cycle states (RED -> GREEN -> REFACTOR) with validation
 *
 * Usage:
 *   node atdd-cycle-tracker.js --init --project-id <id> --tests <count>
 *   node atdd-cycle-tracker.js --update --project-id <id> --test-id <id> --state <STATE>
 *   node atdd-cycle-tracker.js --status --project-id <id>
 *   node atdd-cycle-tracker.js --validate --project-id <id>
 *   node atdd-cycle-tracker.js --add-test --project-id <id> --test-id <id> [--type <type>]
 *
 * Output: JSON { success, cycle, new_state, valid, issues, ... }
 */

const fs = require('fs');
const path = require('path');

// Import shared utilities
const { readJson, writeJson, ensureDir } = require('../shared/file-utils');
const { getFrameworkRoot } = require('../shared/project-root');
const logger = require('../../utils/logger');

// Constants
const STATES = {
  RED: 'RED',
  GREEN: 'GREEN',
  REFACTOR: 'REFACTOR'
};

// Valid state transitions
const VALID_TRANSITIONS = {
  RED: [STATES.GREEN],
  GREEN: [STATES.REFACTOR],
  REFACTOR: [STATES.RED]
};

// Maps (not plain objects) so arguments like 'constructor' never match inherited keys.
const COMMAND_FLAGS = new Map([
  ['--init', 'init'],
  ['--update', 'update'],
  ['--status', 'status'],
  ['--validate', 'validate'],
  ['--add-test', 'add-test'],
  ['--help', 'help']
]);

const asIs = value => value;
const asInt = value => parseInt(value, 10);

const VALUE_FLAGS = new Map([
  ['--project-id', { key: 'projectId', convert: asIs }],
  ['--test-id', { key: 'testId', convert: asIs }],
  ['--state', { key: 'state', convert: asIs }],
  ['--tests', { key: 'tests', convert: asInt }],
  ['--type', { key: 'type', convert: asIs }],
  ['--output', { key: 'output', convert: asIs }]
]);

/**
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    command: null,
    projectId: null,
    testId: null,
    state: null,
    tests: null,
    type: 'UNIT',
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const commandName = COMMAND_FLAGS.get(arg);
    if (commandName) {
      result.command = commandName;
      continue;
    }

    // A value flag without a following value is ignored, as before.
    const valueFlag = VALUE_FLAGS.get(arg);
    if (valueFlag && args[i + 1]) {
      i++;
      result[valueFlag.key] = valueFlag.convert(args[i]);
    }
  }

  return result;
}

/**
 * Get tracking file path for project
 */
function getTrackingFile(projectId) {
  const trackingRoot = process.env.MAIS_ATDD_TRACKING_ROOT ||
    path.join(getFrameworkRoot(), 'commands', 'mais_plan_creator_atdd');
  const trackingDir = path.join(trackingRoot, projectId);
  return path.join(trackingDir, 'atdd-tracking.json');
}

/**
 * Initialize tracking for new project
 */
function initTracking(projectId, numTests) {
  const trackingFile = getTrackingFile(projectId);
  ensureDir(path.dirname(trackingFile));

  const tests = {};
  for (let i = 1; i <= numTests; i++) {
    const testId = `AT-CORE-${String(i).padStart(3, '0')}`;
    tests[testId] = {
      id: testId,
      state: STATES.RED,
      type: 'UNIT',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
  }

  const tracking = {
    project_id: projectId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    tests,
    cycle: calculateCycleStatus(tests)
  };

  writeJson(trackingFile, tracking);

  return {
    success: true,
    project_id: projectId,
    cycle: tracking.cycle
  };
}

/**
 * Calculate cycle status from tests
 */
function calculateCycleStatus(tests) {
  const counts = {
    total_tests: Object.keys(tests).length,
    red: 0,
    green: 0,
    refactor: 0
  };

  Object.values(tests).forEach(test => {
    if (test.state === STATES.RED) counts.red++;
    else if (test.state === STATES.GREEN) counts.green++;
    else if (test.state === STATES.REFACTOR) counts.refactor++;
  });

  return counts;
}

/**
 * Update test state with validation
 */
function updateTestState(projectId, testId, newState) {
  const trackingFile = getTrackingFile(projectId);
  const tracking = readJson(trackingFile);

  if (!tracking) {
    return {
      success: false,
      error: 'PROJECT_NOT_FOUND',
      message: `Project ${projectId} not initialized`
    };
  }

  if (!tracking.tests[testId]) {
    return {
      success: false,
      error: 'TEST_NOT_FOUND',
      message: `Test ${testId} not found`
    };
  }

  const test = tracking.tests[testId];
  const currentState = test.state;

  // Validate transition
  if (!VALID_TRANSITIONS[currentState] || !VALID_TRANSITIONS[currentState].includes(newState)) {
    return {
      success: false,
      error: 'INVALID_TRANSITION',
      message: `Cannot transition from ${currentState} to ${newState}. Valid transitions: ${VALID_TRANSITIONS[currentState].join(', ')}`
    };
  }

  test.state = newState;
  test.updated_at = new Date().toISOString();

  tracking.updated_at = new Date().toISOString();
  tracking.cycle = calculateCycleStatus(tracking.tests);

  writeJson(trackingFile, tracking);

  return {
    success: true,
    test_id: testId,
    old_state: currentState,
    new_state: newState,
    updated_at: test.updated_at
  };
}

/**
 * Get project status
 */
function getStatus(projectId) {
  const trackingFile = getTrackingFile(projectId);
  const tracking = readJson(trackingFile);

  if (!tracking) {
    return {
      success: false,
      error: 'PROJECT_NOT_FOUND',
      message: `Project ${projectId} not initialized`
    };
  }

  return {
    success: true,
    project_id: projectId,
    cycle: tracking.cycle,
    created_at: tracking.created_at,
    updated_at: tracking.updated_at
  };
}

/**
 * Validate cycle completion
 */
function validateCompletion(projectId) {
  const trackingFile = getTrackingFile(projectId);
  const tracking = readJson(trackingFile);

  if (!tracking) {
    return {
      success: false,
      valid: false,
      issues: ['Project not found']
    };
  }

  const issues = [];
  const { tests, cycle } = tracking;

  // Check if all tests are completed
  if (cycle.red > 0) {
    issues.push(`${cycle.red} tests still in RED state`);
  }

  // Check if any tests are in progress
  Object.entries(tests).forEach(([testId, test]) => {
    if (test.state === STATES.REFACTOR) {
      issues.push(`Test ${testId} incomplete (REFACTOR state)`);
    }
  });

  const valid = issues.length === 0;

  return {
    success: true,
    valid,
    project_id: projectId,
    issues,
    cycle
  };
}

/**
 * Add test dynamically
 */
function addTest(projectId, testId, type = 'UNIT') {
  const trackingFile = getTrackingFile(projectId);
  const tracking = readJson(trackingFile);

  if (!tracking) {
    return {
      success: false,
      error: 'PROJECT_NOT_FOUND',
      message: `Project ${projectId} not initialized`
    };
  }

  if (tracking.tests[testId]) {
    return {
      success: false,
      error: 'TEST_EXISTS',
      message: `Test ${testId} already exists`
    };
  }

  tracking.tests[testId] = {
    id: testId,
    state: STATES.RED,
    type,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  tracking.updated_at = new Date().toISOString();
  tracking.cycle = calculateCycleStatus(tracking.tests);

  writeJson(trackingFile, tracking);

  return {
    success: true,
    test_id: testId,
    state: STATES.RED,
    type,
    created_at: tracking.tests[testId].created_at
  };
}

/**
 * Show help
 */
function showHelp() {
  const help = `
ATDD Cycle Tracker v1.0

Usage:
  node atdd-cycle-tracker.js --init --project-id <id> --tests <count>
  node atdd-cycle-tracker.js --update --project-id <id> --test-id <id> --state <STATE>
  node atdd-cycle-tracker.js --status --project-id <id>
  node atdd-cycle-tracker.js --validate --project-id <id>
  node atdd-cycle-tracker.js --add-test --project-id <id> --test-id <id> [--type <type>]
  node atdd-cycle-tracker.js --help

Commands:
  --init           Initialize tracking for new project
  --update         Update test state (RED->GREEN->REFACTOR->RED)
  --status         Get project status
  --validate       Validate cycle completion
  --add-test       Add test dynamically
  --help           Show this help message

Options:
  --project-id     Project identifier
  --test-id        Test identifier
  --state          New state (RED, GREEN, REFACTOR)
  --tests          Number of tests (for --init)
  --type           Test type (default: UNIT)
  --output         Output format (json or text, default: json)

Exit codes:
  0 - Success
  1 - Error
`;

  console.log(help);
  return { success: true };
}

/**
 * Command table: required arg names (checked for truthiness), the
 * MISSING-ARGS message, and the runner.
 */
const COMMANDS = {
  init: {
    required: ['projectId', 'tests'],
    message: '--project-id and --tests required for init',
    run: args => initTracking(args.projectId, args.tests)
  },
  update: {
    required: ['projectId', 'testId', 'state'],
    message: '--project-id, --test-id, and --state required for update',
    run: args => updateTestState(args.projectId, args.testId, args.state)
  },
  status: {
    required: ['projectId'],
    message: '--project-id required for status',
    run: args => getStatus(args.projectId)
  },
  validate: {
    required: ['projectId'],
    message: '--project-id required for validate',
    run: args => validateCompletion(args.projectId)
  },
  'add-test': {
    required: ['projectId', 'testId'],
    message: '--project-id and --test-id required for add-test',
    run: args => addTest(args.projectId, args.testId, args.type)
  }
};

/**
 * Run the selected command; unknown or missing commands show help.
 */
function runCommand(args) {
  const entry = COMMANDS[args.command];
  if (!entry) {
    return showHelp();
  }

  const missing = entry.required.some(name => !args[name]);
  if (missing) {
    return {
      success: false,
      error: 'MISSING-ARGS',
      message: entry.message
    };
  }

  return entry.run(args);
}

/**
 * Main execution
 */
function main() {
  const args = parseArgs();

  try {
    const output = runCommand(args);

    // Output result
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

    if (args.output === 'json') {
      console.log(JSON.stringify(output));
    } else {
      logger.error(`[ERROR] ${output.error}: ${output.message}`);
    }

    process.exit(1);
  }
}

// Export for testing
module.exports = {
  initTracking,
  updateTestState,
  getStatus,
  validateCompletion,
  addTest,
  STATES,
  parseArgs,
  calculateCycleStatus
};

// Run if executed directly
if (require.main === module) {
  main();
}
