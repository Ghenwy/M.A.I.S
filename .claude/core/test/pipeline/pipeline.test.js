#!/usr/bin/env node
/**
 * MAIS+ Framework - Pipeline Command Tests
 *
 * Tests para validar el comando /mais_dev_team y su infraestructura.
 *
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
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
const TEMPLATES_DIR = path.join(PROJECT_ROOT, '.claude/core/templates/pipeline');
const OUTPUT_DIR = path.join(PROJECT_ROOT, '.claude/Framework/commands/mais_dev_team');

console.log(colors.cyan + '\n========================================');
console.log('  PIPELINE COMMAND - Test Suite');
console.log('========================================' + colors.reset);

// Test 1: Command file exists
console.log('\n[TEST 1] Command file exists');
const cmdPath = path.join(COMMANDS_DIR, 'mais_dev_team.md');
if (fs.existsSync(cmdPath)) {
  pass('mais_dev_team.md exists');
} else {
  fail('mais_dev_team.md not found');
  process.exit(1);
}

// Test 2: Command structure
console.log('\n[TEST 2] Command structure');
const cmdContent = fs.readFileSync(cmdPath, 'utf8');

// Check frontmatter
if (cmdContent.startsWith('---')) {
  pass('Has YAML frontmatter');

  // Validate frontmatter fields
  if (cmdContent.includes('name: mais_dev_team')) pass('  - name field correct');
  else fail('  - name field missing or incorrect');

  if (cmdContent.includes('agent: mais_master_orchestrator')) pass('  - agent field correct');
  else fail('  - agent field missing or incorrect');

  if (cmdContent.includes('context: fork')) pass('  - context field correct');
  else fail('  - context field missing or incorrect');
} else {
  fail('Missing YAML frontmatter');
}

// Test 3: Protocol D0-D9
console.log('\n[TEST 3] Protocol D0-D9');
const protocols = ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9'];
let protocolsFound = 0;

for (const protocol of protocols) {
  // Look for protocol headers like "### D0:" or "## D0:"
  const regex = new RegExp(`##\\s*${protocol}:|###\\s*${protocol}:`, 'i');
  if (regex.test(cmdContent)) {
    protocolsFound++;
  }
}

if (protocolsFound >= 10) {
  pass(`All 10 protocols found (D0-D9)`);
} else {
  fail(`Only ${protocolsFound}/10 protocols found`);
}

// Test 4: Pipeline context schema
console.log('\n[TEST 4] Pipeline context schema');
const schemaPath = path.join(TEMPLATES_DIR, 'pipeline_context.json');
if (fs.existsSync(schemaPath)) {
  pass('pipeline_context.json schema exists');

  try {
    const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));

    // Validate required fields
    const requiredFields = ['pipeline_id', 'metadata', 'state', 'artifacts', 'context', 'steps', 'history'];
    let fieldsFound = 0;
    for (const field of requiredFields) {
      if (schema.properties && schema.properties[field]) {
        fieldsFound++;
      }
    }

    if (fieldsFound === requiredFields.length) {
      pass(`All ${requiredFields.length} required schema fields present`);
    } else {
      warn(`Only ${fieldsFound}/${requiredFields.length} required schema fields found`);
    }
  } catch (e) {
    fail('Schema is not valid JSON');
  }
} else {
  fail('pipeline_context.json schema not found');
}

// Test 5: Pipeline context template
console.log('\n[TEST 5] Pipeline context template');
const templatePath = path.join(TEMPLATES_DIR, 'pipeline_context_template.json');
if (fs.existsSync(templatePath)) {
  pass('pipeline_context_template.json exists');

  try {
    const template = JSON.parse(fs.readFileSync(templatePath, 'utf8'));

    // Validate template structure
    if (template.pipeline_id && template.metadata && template.state && template.steps) {
      pass('Template has valid structure');
    } else {
      fail('Template missing required fields');
    }

    // Validate initial state
    if (template.state && template.state.current_step === 'IDLE') {
      pass('Template starts in IDLE state');
    } else {
      warn('Template should start in IDLE state');
    }
  } catch (e) {
    fail('Template is not valid JSON');
  }
} else {
  fail('pipeline_context_template.json not found');
}

// Test 6: Output directory
console.log('\n[TEST 6] Output directory');
if (fs.existsSync(OUTPUT_DIR)) {
  pass('Output directory exists');
} else {
  fail('Output directory not found');
}

// Test 7: Sequence file
console.log('\n[TEST 7] Sequence file');
const seqPath = path.join(OUTPUT_DIR, '.sequence');
if (fs.existsSync(seqPath)) {
  pass('.sequence file exists');

  try {
    const seq = JSON.parse(fs.readFileSync(seqPath, 'utf8'));

    if (typeof seq.last_sequence === 'number') {
      pass('last_sequence is numeric');
    } else {
      fail('last_sequence should be numeric');
    }

    if (seq.by_project && typeof seq.by_project === 'object') {
      pass('by_project object exists');
    } else {
      fail('by_project object missing');
    }

    if (seq.updated) {
      pass('updated timestamp exists');
    } else {
      warn('updated timestamp missing');
    }
  } catch (e) {
    fail('.sequence is not valid JSON');
  }
} else {
  fail('.sequence file not found');
}

// Test 8: Error codes defined
console.log('\n[TEST 8] Error codes');
const errorCodes = [
  'PIPELINE-CORE-SKIP-NOT-ALLOWED',
  'PIPELINE-NOT-RESUMABLE',
  'PIPELINE-PRD-NO-OUTPUT',
  'PIPELINE-PRD-FAILED',
  'PIPELINE-PLAN-NO-OUTPUT',
  'PIPELINE-EXEC-NO-OUTPUT',
  'PIPELINE-FAILED'
];

let codesFound = 0;
for (const code of errorCodes) {
  if (cmdContent.includes(code)) {
    codesFound++;
  }
}

if (codesFound >= errorCodes.length * 0.8) {
  pass(`Error codes defined (${codesFound}/${errorCodes.length})`);
} else {
  warn(`Only ${codesFound}/${errorCodes.length} error codes found`);
}

// Test 9: State transitions defined
console.log('\n[TEST 9] State transitions');
const states = [
  'IDLE', 'PRD_RUNNING', 'PRD_COMPLETE',
  'PLAN_RUNNING', 'PLAN_COMPLETE',
  'EXEC_RUNNING', 'EXEC_COMPLETE',
  'ANALYST_RUNNING', 'ANALYST_COMPLETE',
  'FIXER_RUNNING', 'FIXER_COMPLETE',
  'PIPELINE_COMPLETE', 'PIPELINE_FAILED', 'PAUSED', 'ABORTED'
];

let statesFound = 0;
for (const state of states) {
  if (cmdContent.includes(state)) {
    statesFound++;
  }
}

if (statesFound >= states.length) {
  pass(`All ${states.length} states defined`);
} else {
  warn(`Only ${statesFound}/${states.length} states found`);
}

// Test 10: DoD section
console.log('\n[TEST 10] DoD section');
if (cmdContent.includes('## DoD') || cmdContent.includes('## DoD (Hard)')) {
  pass('DoD section exists');

  if (cmdContent.includes('Pre-Flight') && cmdContent.includes('Finalization')) {
    pass('DoD has Pre-Flight and Finalization sections');
  } else {
    warn('DoD may be incomplete');
  }
} else {
  fail('DoD section missing');
}

// Test 11: Resume functionality
console.log('\n[TEST 11] Resume functionality');
if (cmdContent.includes('--resume') && cmdContent.includes('D8:')) {
  pass('Resume functionality defined');

  if (cmdContent.includes('can_resume') && cmdContent.includes('PAUSED')) {
    pass('Resume state handling present');
  } else {
    warn('Resume state handling may be incomplete');
  }
} else {
  fail('Resume functionality not properly defined');
}

// Test 12: Integration with existing commands
console.log('\n[TEST 12] Integration with existing commands');
const integratedCommands = [
  'mais_prd_gen',
  'mais_plan_creator',
  'mais_executor',
  'mais_analyst_debug',
  'mais_fixer'
];

let integrated = 0;
for (const cmd of integratedCommands) {
  if (cmdContent.includes(cmd)) {
    integrated++;
  }
}

if (integrated === integratedCommands.length) {
  pass(`All ${integratedCommands.length} commands integrated`);
} else {
  fail(`Only ${integrated}/${integratedCommands.length} commands referenced`);
}

// Summary
console.log('\n========================================');
console.log('  PIPELINE COMMAND TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All pipeline tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
