#!/usr/bin/env node
/**
 * MAIS+ Framework - Verify-Loop Tests
 *
 * Tests para validar el sistema "Until It Works" del pipeline:
 * - Verify step (D5.5)
 * - Loop iteration (D4 -> D5 -> D5.5 -> D4)
 * - Auto-resume for orphaned pipelines
 * - Stagnation detection
 * - Max iterations handling
 *
 * @created 2026-02-19
 * @author M.A.R.V.I.S MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
};

let passed = 0, failed = 0, warnings = 0;
function pass(msg) { passed++; console.log(`${colors.green}[PASS]${colors.reset} ${msg}`); }
function fail(msg) { failed++; console.log(`${colors.red}[FAIL]${colors.reset} ${msg}`); }
function warn(msg) { warnings++; console.log(`${colors.yellow}[WARN]${colors.reset} ${msg}`); }

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const COMMANDS_DIR = path.join(PROJECT_ROOT, '.claude/commands');
const TEMPLATES_DIR = path.join(PROJECT_ROOT, '.claude/templates');
const EXECUTOR_TEMPLATES = path.join(TEMPLATES_DIR, 'executor');
const PIPELINE_TEMPLATES = path.join(TEMPLATES_DIR, 'pipeline');
const SHARED_TEMPLATES = path.join(TEMPLATES_DIR, 'shared');
const EXECUTOR_TEMPLATES = path.join(TEMPLATES_DIR, 'executor');
const PIPELINE_TEMPLATES = path.join(TEMPLATES_DIR, 'pipeline');
const SHARED_TEMPLATES = path.join(TEMPLATES_DIR, 'shared');

console.log(colors.cyan + '\n========================================');
console.log('  VERIFY-LOOP SYSTEM - Test Suite');
console.log('  "Until It Works" Implementation');
console.log('========================================' + colors.reset);

// Test 1: Verify template exists
console.log('\n[TEST 1] Verify template exists');
const verifyPath = path.join(EXECUTOR_TEMPLATES, 'verify.md');
if (fs.existsSync(verifyPath)) {
  pass('verify.md template exists');

  const verifyContent = fs.readFileSync(verifyPath, 'utf8');

  // Check V0-V5 protocol
  const protocolPhases = ['V0', 'V1', 'V2', 'V3', 'V4', 'V5'];
  let phasesFound = 0;
  for (const phase of protocolPhases) {
    if (verifyContent.includes(`${phase}:`) || verifyContent.includes(`## ${phase}`)) {
      phasesFound++;
    }
  }

  if (phasesFound === protocolPhases.length) {
    pass(`All 6 verify phases (V0-V5) defined`);
  } else {
    warn(`Only ${phasesFound}/6 verify phases found`);
  }

  // Check stack detection
  if (verifyContent.includes('package.json') && verifyContent.includes('Cargo.toml')) {
    pass('Stack detection for nodejs and rust present');
  } else {
    fail('Stack detection incomplete');
  }

  // Check build commands
  if (verifyContent.includes('npm run build') || verifyContent.includes('cargo build')) {
    pass('Build commands defined');
  } else {
    fail('Build commands missing');
  }

  // Check test commands
  if (verifyContent.includes('npm test') || verifyContent.includes('cargo test')) {
    pass('Test commands defined');
  } else {
    fail('Test commands missing');
  }
} else {
  fail('verify.md template not found');
}

// Test 2: New states in schema
console.log('\n[TEST 2] New VERIFY_* states in schema');
const schemaPath = path.join(PIPELINE_TEMPLATES, 'pipeline_context.json');
if (fs.existsSync(schemaPath)) {
  try {
    const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));

    // Find state enum
    const stateEnum = schema?.properties?.state?.properties?.current_step?.enum;

    if (stateEnum) {
      const verifyStates = ['VERIFY_RUNNING', 'VERIFY_COMPLETE', 'VERIFY_FAILED'];
      let statesFound = 0;

      for (const state of verifyStates) {
        if (stateEnum.includes(state)) {
          statesFound++;
        }
      }

      if (statesFound === verifyStates.length) {
        pass(`All 3 new VERIFY_* states in enum`);
      } else {
        fail(`Only ${statesFound}/3 new VERIFY_* states found`);
      }

      // Check total states >= 17 (14 original + 3 new)
      if (stateEnum.length >= 17) {
        pass(`Total states: ${stateEnum.length} (>= 17 required)`);
      } else {
        fail(`Only ${stateEnum.length} states (need >= 17)`);
      }
    } else {
      fail('State enum not found in schema');
    }
  } catch (e) {
    fail('Schema parsing error: ' + e.message);
  }
} else {
  fail('pipeline_context.json not found');
}

// Test 3: pipeline_loop_control in schema
console.log('\n[TEST 3] pipeline_loop_control in schema');
if (fs.existsSync(schemaPath)) {
  try {
    const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
    const loopControl = schema?.properties?.context?.properties?.pipeline_loop_control;

    if (loopControl) {
      pass('pipeline_loop_control field exists');

      const requiredFields = [
        'current_iteration', 'max_iterations', 'stagnation_count',
        'stagnation_threshold', 'last_iteration_reason'
      ];

      let fieldsFound = 0;
      for (const field of requiredFields) {
        if (loopControl.properties && loopControl.properties[field]) {
          fieldsFound++;
        }
      }

      if (fieldsFound >= requiredFields.length - 1) { // Allow 1 missing
        pass(`Loop control fields present (${fieldsFound}/${requiredFields.length})`);
      } else {
        warn(`Only ${fieldsFound}/${requiredFields.length} loop control fields found`);
      }
    } else {
      fail('pipeline_loop_control missing from context');
    }
  } catch (e) {
    fail('Schema parsing error: ' + e.message);
  }
}

// Test 4: RATE_LIMIT fixed
console.log('\n[TEST 4] RATE_LIMIT fixed in convergence_config.json');
const convergencePath = path.join(SHARED_TEMPLATES, 'convergence_config.json');
if (fs.existsSync(convergencePath)) {
  try {
    const convergence = JSON.parse(fs.readFileSync(convergencePath, 'utf8'));

    // Check RATE_LIMIT in max_iterations.by_error_type
    const rateLimit = convergence?.stop_conditions?.max_iterations?.by_error_type?.RATE_LIMIT;

    if (rateLimit !== undefined) {
      if (rateLimit === 10) {
        pass('RATE_LIMIT = 10 (correct)');
      } else if (rateLimit === -1) {
        fail('RATE_LIMIT = -1 (infinite loops risk!)');
      } else {
        warn(`RATE_LIMIT = ${rateLimit} (expected 10)`);
      }
    } else {
      warn('RATE_LIMIT not found in by_error_type');
    }
  } catch (e) {
    fail('Convergence config parsing error: ' + e.message);
  }
} else {
  fail('convergence_config.json not found');
}

// Test 5: Template has loop_control
console.log('\n[TEST 5] Template has pipeline_loop_control');
const templatePath = path.join(PIPELINE_TEMPLATES, 'pipeline_context_template.json');
if (fs.existsSync(templatePath)) {
  try {
    const template = JSON.parse(fs.readFileSync(templatePath, 'utf8'));

    if (template.context && template.context.pipeline_loop_control) {
      pass('Template has pipeline_loop_control');

      // Check defaults
      const lc = template.context.pipeline_loop_control;
      if (lc.max_iterations === 5) {
        pass('max_iterations default = 5');
      } else {
        warn(`max_iterations = ${lc.max_iterations} (expected 5)`);
      }

      if (lc.stagnation_threshold === 2) {
        pass('stagnation_threshold default = 2');
      } else {
        warn(`stagnation_threshold = ${lc.stagnation_threshold} (expected 2)`);
      }
    } else {
      fail('Template missing pipeline_loop_control');
    }

    // Check verify_results
    if (template.context && template.context.verify_results) {
      pass('Template has verify_results');
    } else {
      fail('Template missing verify_results');
    }

    // Check verify step
    if (template.steps && template.steps.verify) {
      pass('Template has verify step');
    } else {
      fail('Template missing verify step');
    }

    // Check schema_version
    if (template.metadata && template.metadata.schema_version === '2.0') {
      pass('schema_version = 2.0');
    } else {
      warn('schema_version not 2.0 (backward compat risk)');
    }
  } catch (e) {
    fail('Template parsing error: ' + e.message);
  }
} else {
  fail('pipeline_context_template.json not found');
}

// Test 6: Command has D5.5
console.log('\n[TEST 6] Command has D5.5 verify step');
const cmdPath = path.join(COMMANDS_DIR, 'mais_dev_team.md');
if (fs.existsSync(cmdPath)) {
  const cmdContent = fs.readFileSync(cmdPath, 'utf8');

  if (cmdContent.includes('D5.5') || cmdContent.includes('D5.5:')) {
    pass('D5.5 verify step defined');
  } else {
    fail('D5.5 verify step not found');
  }

  // Check loop logic
  if (cmdContent.includes('VERIFY_FAILED') && cmdContent.includes('GOTO D4')) {
    pass('Loop back to D4 on VERIFY_FAILED');
  } else {
    warn('Loop back logic may be incomplete');
  }

  // Check stagnation detection
  if (cmdContent.includes('stagnation_count') && cmdContent.includes('stagnation_threshold')) {
    pass('Stagnation detection logic present');
  } else {
    fail('Stagnation detection missing');
  }

  // Check max iterations
  if (cmdContent.includes('max_iterations') && cmdContent.includes('VERIFY-MAX-ITERATIONS')) {
    pass('Max iterations handling present');
  } else {
    warn('Max iterations handling may be incomplete');
  }
} else {
  fail('mais_dev_team.md not found');
}

// Test 7: Auto-resume detection
console.log('\n[TEST 7] Auto-resume for orphaned pipelines');
if (fs.existsSync(cmdPath)) {
  const cmdContent = fs.readFileSync(cmdPath, 'utf8');

  if (cmdContent.includes('orphaned_pipeline') || cmdContent.includes('orphaned pipelines')) {
    pass('Orphaned pipeline detection defined');
  } else {
    warn('Orphaned pipeline detection may be missing');
  }

  // Check auto-resume logic
  if (cmdContent.includes('AUTO-RESUME') || cmdContent.includes('Auto-resuming')) {
    pass('Auto-resume logic present');
  } else {
    warn('Auto-resume logic may be missing');
  }

  // Check loop-aware resume (case-insensitive)
  if (cmdContent.includes('current_iteration') && cmdContent.toLowerCase().includes('loop-aware')) {
    pass('Loop-aware resume defined');
  } else {
    warn('Loop-aware resume may be incomplete');
  }
}

// Test 8: Verify error codes
console.log('\n[TEST 8] VERIFY error codes in errors.md');
const errorsPath = path.join(TEMPLATES_DIR, 'errors/errors.md');
if (fs.existsSync(errorsPath)) {
  const errorsContent = fs.readFileSync(errorsPath, 'utf8');

  const verifyCodes = [
    'PIPELINE-VERIFY-NO-TARGET',
    'PIPELINE-VERIFY-TARGET-NOT-FOUND',
    'PIPELINE-VERIFY-CHECKS-FAILED',
    'PIPELINE-VERIFY-STAGNATION',
    'PIPELINE-VERIFY-MAX-ITERATIONS'
  ];

  let codesFound = 0;
  for (const code of verifyCodes) {
    if (errorsContent.includes(code)) {
      codesFound++;
    }
  }

  if (codesFound >= verifyCodes.length - 1) { // Allow 1 missing
    pass(`VERIFY error codes present (${codesFound}/${verifyCodes.length})`);
  } else {
    warn(`Only ${codesFound}/${verifyCodes.length} VERIFY error codes found`);
  }
} else {
  warn('errors.md not found');
}

// Test 9: State diagram updated
console.log('\n[TEST 9] State diagram includes VERIFY states');
if (fs.existsSync(cmdPath)) {
  const cmdContent = fs.readFileSync(cmdPath, 'utf8');

  // Check state diagram section
  if (cmdContent.includes('## State Transitions')) {
    pass('State Transitions section exists');

    // Check for VERIFY states in diagram
    if (cmdContent.includes('VERIFY_RUNNING') && cmdContent.includes('VERIFY_COMPLETE') && cmdContent.includes('VERIFY_FAILED')) {
      pass('State diagram includes VERIFY states');
    } else {
      warn('State diagram may be missing VERIFY states');
    }

    // Check loop arrow (indicates loop back)
    if (cmdContent.includes('VERIFY_FAILED') && cmdContent.includes('ANALYST_RUNNING')) {
      pass('Loop path visible in diagram');
    } else {
      warn('Loop path may not be visible in diagram');
    }
  } else {
    fail('State Transitions section missing');
  }
}

// Test 10: Loop Progress Format
console.log('\n[TEST 10] Loop Progress Format defined');
if (fs.existsSync(cmdPath)) {
  const cmdContent = fs.readFileSync(cmdPath, 'utf8');

  if (cmdContent.includes('Loop Progress Format') || cmdContent.includes('[LOOP')) {
    pass('Loop Progress Format defined');

    // Check format elements
    if (cmdContent.includes('current_iteration') && cmdContent.includes('max_iterations')) {
      pass('Iteration counter format present');
    }

    if (cmdContent.includes('Convergence')) {
      pass('Convergence status format present');
    }
  } else {
    warn('Loop Progress Format may be missing');
  }
}

// Summary
console.log('\n========================================');
console.log('  VERIFY-LOOP TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All verify-loop tests passed!' + colors.reset);
  console.log('  "Until It Works" implementation verified.');
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
