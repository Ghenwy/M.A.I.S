#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ ATDD Cycle Tracker v1.0
 * Tracks RED -> GREEN -> REFACTOR cycle states for acceptance tests
 *
 * Usage:
 *   node atdd-cycle-tracker.js --init --project-id {id} --tests {count}
 *   node atdd-cycle-tracker.js --update --project-id {id} --test-id {id} --state {RED|GREEN|REFACTOR}
 *   node atdd-cycle-tracker.js --status --project-id {id}
 *   node atdd-cycle-tracker.js --validate --project-id {id}
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');
const { parseCliArgs } = require('../shared/arg-parser');

const FRAMEWORK_ROOT = path.join(__dirname, '..', '..', '..', '..', '.claude', 'Framework');
const OUTPUT_DIR = path.join(FRAMEWORK_ROOT, 'commands', 'mais_plan_creator_atdd');

// ATDD cycle states
const STATES = {
  RED: 'RED',           // Test written, failing
  GREEN: 'GREEN',       // Implementation done, test passing
  REFACTOR: 'REFACTOR', // Code improved, still passing
  BLOCKED: 'BLOCKED',   // Cannot proceed
  SKIP: 'SKIP'          // Explicitly skipped
};

const VALID_TRANSITIONS = {
  'RED': ['GREEN', 'BLOCKED', 'SKIP'],
  'GREEN': ['REFACTOR', 'BLOCKED'],
  'REFACTOR': ['GREEN', 'BLOCKED'],
  'BLOCKED': ['RED', 'GREEN', 'SKIP'],
  'SKIP': ['RED']
};

/**
 * @owner mais_tech_one
 * Get progress file path for project
 */
function getProgressPath(projectId) {
  return path.join(OUTPUT_DIR, projectId, '.progress_atdd.json');
}

/**
 * @owner mais_tech_one
 * Initialize ATDD tracking for a project
 */
function initTracking(projectId, testCount, options = {}) {
  const progressPath = getProgressPath(projectId);
  const dir = path.dirname(progressPath);

  // Ensure directory exists
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // Create initial progress structure
  const progress = {
    project_id: projectId,
    methodology: 'ATDD',
    initialized: new Date().toISOString(),
    updated: new Date().toISOString(),
    cycle: {
      total_tests: testCount,
      red: testCount,      // All tests start RED
      green: 0,
      refactor: 0,
      blocked: 0,
      skipped: 0
    },
    tests: {},
    history: []
  };

  // Initialize test entries if provided
  if (options.tests && Array.isArray(options.tests)) {
    options.tests.forEach(test => {
      progress.tests[test.id] = {
        id: test.id,
        acceptance_criterion: test.acceptance_criterion || null,
        type: test.type || 'UNIT',
        state: 'RED',
        transitions: [{
          from: null,
          to: 'RED',
          timestamp: new Date().toISOString()
        }]
      };
    });
  }

  fs.writeFileSync(progressPath, JSON.stringify(progress, null, 2));

  return {
    success: true,
    path: progressPath,
    cycle: progress.cycle
  };
}

/**
 * @owner mais_tech_one
 * Update test state
 */
function updateTestState(projectId, testId, newState, reason = '') {
  const progressPath = getProgressPath(projectId);

  if (!fs.existsSync(progressPath)) {
    return { success: false, error: 'NOT_INITIALIZED', message: 'Project not initialized. Run --init first.' };
  }

  const progress = readJson(progressPath);

  // Validate state
  if (!STATES[newState]) {
    return { success: false, error: 'INVALID_STATE', message: `Invalid state: ${newState}. Valid: ${Object.keys(STATES).join(', ')}` };
  }

  // Check if test exists
  if (!progress.tests[testId]) {
    return { success: false, error: 'TEST_NOT_FOUND', message: `Test not found: ${testId}` };
  }

  const oldState = progress.tests[testId].state;

  // Validate transition
  if (!VALID_TRANSITIONS[oldState].includes(newState)) {
    return {
      success: false,
      error: 'INVALID_TRANSITION',
      message: `Cannot transition from ${oldState} to ${newState}. Valid: ${VALID_TRANSITIONS[oldState].join(', ')}`
    };
  }

  // Update test state
  progress.tests[testId].state = newState;
  progress.tests[testId].transitions.push({
    from: oldState,
    to: newState,
    timestamp: new Date().toISOString(),
    reason: reason || null
  });

  // Update cycle counts
  progress.cycle[oldState.toLowerCase()]--;
  progress.cycle[newState.toLowerCase()]++;

  // Update timestamp
  progress.updated = new Date().toISOString();

  // Add to history
  progress.history.push({
    timestamp: new Date().toISOString(),
    action: 'STATE_CHANGE',
    test_id: testId,
    from: oldState,
    to: newState,
    reason: reason
  });

  fs.writeFileSync(progressPath, JSON.stringify(progress, null, 2));

  return {
    success: true,
    test_id: testId,
    old_state: oldState,
    new_state: newState,
    cycle: progress.cycle
  };
}

/**
 * @owner mais_tech_one
 * Get current status
 */
function getStatus(projectId) {
  const progressPath = getProgressPath(projectId);

  if (!fs.existsSync(progressPath)) {
    return { success: false, error: 'NOT_INITIALIZED' };
  }

  const progress = readJson(progressPath);

  // Calculate percentages
  const total = progress.cycle.total_tests;
  const percentages = {
    red: total > 0 ? Math.round((progress.cycle.red / total) * 100) : 0,
    green: total > 0 ? Math.round((progress.cycle.green / total) * 100) : 0,
    refactor: total > 0 ? Math.round((progress.cycle.refactor / total) * 100) : 0,
    blocked: total > 0 ? Math.round((progress.cycle.blocked / total) * 100) : 0,
    skipped: total > 0 ? Math.round((progress.cycle.skipped / total) * 100) : 0
  };

  return {
    success: true,
    project_id: projectId,
    methodology: 'ATDD',
    initialized: progress.initialized,
    updated: progress.updated,
    cycle: progress.cycle,
    percentages: percentages,
    all_green: progress.cycle.green + progress.cycle.refactor === total,
    blocked_count: progress.cycle.blocked
  };
}

/**
 * @owner mais_tech_one
 * Validate ATDD completion
 */
function validateCompletion(projectId) {
  const progressPath = getProgressPath(projectId);

  if (!fs.existsSync(progressPath)) {
    return { valid: false, error: 'NOT_INITIALIZED' };
  }

  const progress = readJson(progressPath);
  const total = progress.cycle.total_tests;

  const issues = [];

  // Check for blocked tests
  if (progress.cycle.blocked > 0) {
    issues.push(`${progress.cycle.blocked} tests are BLOCKED`);
  }

  // Check for remaining RED tests
  if (progress.cycle.red > 0) {
    issues.push(`${progress.cycle.red} tests still RED (not implemented)`);
  }

  // Check if all CORE tests are green
  const coreTests = Object.values(progress.tests).filter(t => t.id.includes('CORE'));
  const coreGreen = coreTests.filter(t => t.state === 'GREEN' || t.state === 'REFACTOR').length;

  if (coreTests.length > 0 && coreGreen < coreTests.length) {
    issues.push(`CORE tests incomplete: ${coreGreen}/${coreTests.length} GREEN`);
  }

  const valid = issues.length === 0 && (progress.cycle.green + progress.cycle.refactor) === total;

  return {
    valid: valid,
    project_id: projectId,
    total_tests: total,
    green_count: progress.cycle.green + progress.cycle.refactor,
    red_count: progress.cycle.red,
    blocked_count: progress.cycle.blocked,
    issues: issues,
    can_proceed: valid
  };
}

/**
 * @owner mais_tech_one
 * Add test to tracking
 */
function addTest(projectId, testId, options = {}) {
  const progressPath = getProgressPath(projectId);

  if (!fs.existsSync(progressPath)) {
    return { success: false, error: 'NOT_INITIALIZED' };
  }

  const progress = readJson(progressPath);

  if (progress.tests[testId]) {
    return { success: false, error: 'TEST_EXISTS', message: `Test already exists: ${testId}` };
  }

  progress.tests[testId] = {
    id: testId,
    acceptance_criterion: options.acceptance_criterion || null,
    type: options.type || 'UNIT',
    state: 'RED',
    transitions: [{
      from: null,
      to: 'RED',
      timestamp: new Date().toISOString()
    }]
  };

  progress.cycle.total_tests++;
  progress.cycle.red++;
  progress.updated = new Date().toISOString();

  fs.writeFileSync(progressPath, JSON.stringify(progress, null, 2));

  return {
    success: true,
    test_id: testId,
    cycle: progress.cycle
  };
}

/**
 * @owner mais_tech_one
 * Build default test array from count
 */
function buildDefaultTests(count) {
  const tests = [];
  for (let i = 1; i <= count; i++)
    tests.push({ id: `AT-CORE-${String(i).padStart(3, '0')}`, type: 'UNIT' });
  return tests;
}

/**
 * @owner mais_tech_one
 * Execute command based on parsed arguments
 */
function executeCommand(command, parsed) {
  let result;

  switch (command) {
    case 'init':
      if (!parsed['project-id']) {
        result = { success: false, error: 'MISSING_PROJECT_ID' };
      } else {
        const initTests = (parsed.tests.length === 0 && parsed.testCount > 0)
          ? buildDefaultTests(parsed.testCount)
          : parsed.tests;
        result = initTracking(parsed['project-id'], parsed.testCount, { tests: initTests });
      }
      break;

    case 'update':
      if (!parsed['project-id'] || !parsed['test-id'] || !parsed.state) {
        result = { success: false, error: 'MISSING_ARGS', message: 'Requires --project-id, --test-id, --state' };
      } else {
        result = updateTestState(parsed['project-id'], parsed['test-id'], parsed.state, parsed.reason);
      }
      break;

    case 'status':
      if (!parsed['project-id']) {
        result = { success: false, error: 'MISSING_PROJECT_ID' };
      } else {
        result = getStatus(parsed['project-id']);
      }
      break;

    case 'validate':
      if (!parsed['project-id']) {
        result = { success: false, error: 'MISSING_PROJECT_ID' };
      } else {
        result = validateCompletion(parsed['project-id']);
      }
      break;

    case 'add-test':
      if (!parsed['project-id'] || !parsed['test-id']) {
        result = { success: false, error: 'MISSING_ARGS', message: 'Requires --project-id, --test-id' };
      } else {
        result = addTest(parsed['project-id'], parsed['test-id'], {
          acceptance_criterion: parsed.ac || null,
          type: parsed.type || 'UNIT'
        });
      }
      break;

    default:
      result = {
        usage: `
MAIS+ ATDD Cycle Tracker v1.0
=============================

Usage: node atdd-cycle-tracker.js <command> [options]

Commands:
  --init                    Initialize tracking for project
  --update                  Update test state
  --status                  Get current status
  --validate                Validate ATDD completion
  --add-test                Add new test to tracking

Options:
  --project-id <id>         Project identifier (required)
  --test-id <id>            Test identifier (for --update, --add-test)
  --state <STATE>           New state: RED, GREEN, REFACTOR, BLOCKED, SKIP
  --tests <count>           Total test count (for --init)
  --tests-file <path>       JSON file with test definitions (for --init)
  --reason <text>           Reason for state change
  --ac <id>                 Acceptance criterion ID (for --add-test)
  --type <TYPE>             Test type: E2E, INTEGRATION, UNIT
  --output json|text        Output format (default: text)

Examples:
  # Initialize tracking
  node atdd-cycle-tracker.js --init --project-id auth-feature-0024 --tests 5

  # Update test state
  node atdd-cycle-tracker.js --update --project-id auth-feature-0024 --test-id AT-CORE-001 --state GREEN

  # Get status
  node atdd-cycle-tracker.js --status --project-id auth-feature-0024

  # Validate completion
  node atdd-cycle-tracker.js --validate --project-id auth-feature-0024
`
      };
  }

  return result;
}

/**
 * @owner mais_tech_one
 * CLI Interface
 */
function cli() {
  const rawArgs = process.argv.slice(2);
  const command = (rawArgs[0] || '').replace(/^--/, '');

  // Parse CLI arguments
  const ARG_DEFS = [
    { flag: '--project-id', type: 'string', default: null },
    { flag: '--test-id', type: 'string', default: null },
    { flag: '--state', type: 'string', default: null },
    { flag: '--tests', type: 'number', default: 0 },
    { flag: '--reason', type: 'string', default: '' },
    { flag: '--output', type: 'string', default: 'text' },
    { flag: '--tests-file', type: 'string', default: null },
    { flag: '--ac', type: 'string', default: null },
    { flag: '--type', type: 'string', default: 'UNIT' }
  ];

  const parsed = parseCliArgs(ARG_DEFS, rawArgs.slice(1));

  // Save test count (number) before overwriting parsed.tests with array
  parsed.testCount = parsed.tests;

  // Load tests from file if provided
  let tests = [];
  if (parsed['tests-file'] && fs.existsSync(parsed['tests-file'])) {
    tests = readJson(parsed['tests-file']);
  }
  parsed.tests = tests;

  // Normalize state to uppercase
  if (parsed.state) {
    parsed.state = parsed.state.toUpperCase();
  }

  // Execute command
  const result = executeCommand(command, parsed);

  // Output
  if (parsed.output === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    if (result.usage) {
      console.log(result.usage);
    } else if (result.success === false) {
      console.log(`[ERROR] ${result.error}`);
      if (result.message) console.log(`  ${result.message}`);
    } else if (result.success) {
      console.log('[OK] Operation completed');
      if (result.cycle) {
        console.log(`  Cycle: RED=${result.cycle.red}, GREEN=${result.cycle.green}, REFACTOR=${result.cycle.refactor}`);
      }
      if (result.path) {
        console.log(`  Path: ${result.path}`);
      }
    } else if (result.valid !== undefined) {
      console.log(result.valid ? '[VALID] ATDD cycle complete' : '[INVALID] ATDD cycle incomplete');
      if (result.issues) {
        result.issues.forEach(issue => console.log(`  - ${issue}`));
      }
    }
  }

  process.exit(result.success === false || result.valid === false ? 1 : 0);
}

// Export for module use
module.exports = {
  initTracking,
  updateTestState,
  getStatus,
  validateCompletion,
  addTest,
  STATES
};

// Run CLI if called directly
if (require.main === module) {
  cli();
}

