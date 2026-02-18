#!/usr/bin/env node
/**
 * MAIS+ Framework - Commands Structure Tests
 *
 * Tests para validar estructura de comandos del framework.
 *
 * @created 2026-02-16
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

console.log(colors.cyan + '\n========================================');
console.log('  COMMANDS STRUCTURE - Test Suite');
console.log('========================================' + colors.reset);

// Test 1: Commands directory exists
console.log('\n[TEST 1] Commands directory');
if (fs.existsSync(COMMANDS_DIR)) {
  pass('Commands directory exists');
} else {
  fail('Commands directory missing');
  process.exit(1);
}

// Test 2: CLAUDE.md exists
console.log('\n[TEST 2] CLAUDE.md documentation');
const claudeMdPath = path.join(COMMANDS_DIR, 'CLAUDE.md');
if (fs.existsSync(claudeMdPath)) {
  const content = fs.readFileSync(claudeMdPath, 'utf8');
  if (content.includes('Command') && content.length > 300) {
    pass('CLAUDE.md exists with substantial content');
  } else {
    warn('CLAUDE.md may be minimal');
  }
} else {
  fail('CLAUDE.md missing in commands directory');
}

// Test 3: Count command files
console.log('\n[TEST 3] Command files count');
const commandFiles = fs.readdirSync(COMMANDS_DIR)
  .filter(f => f.endsWith('.md') && f !== 'CLAUDE.md' && f !== 'README.md');

if (commandFiles.length >= 9) {
  pass(`Found ${commandFiles.length} command files`);
} else {
  warn(`Only ${commandFiles.length} command files (expected 9+)`);
}

// Test 4: Core commands presence
console.log('\n[TEST 4] Core commands presence');
const coreCommands = [
  'mais_start',
  'mais_prd_gen',
  'mais_plan_creator',
  'mais_executor',
  'mais_analyst_debug',
  'mais_fixer',
  'mais_dev_team',
  'tui'
];

for (const cmd of coreCommands) {
  const cmdPath = path.join(COMMANDS_DIR, `${cmd}.md`);
  if (fs.existsSync(cmdPath)) {
    pass(`Core command exists: /${cmd}`);
  } else {
    fail(`Core command missing: /${cmd}`);
  }
}

// Test 5: Command structure validation
console.log('\n[TEST 5] Command structure validation');
const requiredSections = ['description', 'usage', 'example'];

for (const file of commandFiles.slice(0, 5)) { // Sample first 5
  const cmdPath = path.join(COMMANDS_DIR, file);
  const content = fs.readFileSync(cmdPath, 'utf8');

  // Check for frontmatter or header
  if (content.startsWith('---') || content.startsWith('# ')) {
    pass(`${file} has proper structure`);

    // Check for description
    const contentLower = content.toLowerCase();
    if (contentLower.includes('description') || contentLower.includes('purpose') || contentLower.includes('usage')) {
      pass(`  - Has descriptive content`);
    } else {
      warn(`  - May lack description`);
    }

    // Check for workflow or steps
    if (contentLower.includes('step') || contentLower.includes('workflow') || contentLower.includes('phase')) {
      pass(`  - Has workflow/steps`);
    } else {
      warn(`  - May lack workflow definition`);
    }
  } else {
    fail(`${file} lacks proper structure`);
  }
}

// Test 6: Workflow chain validation
console.log('\n[TEST 6] Workflow chain');
const workflowCommands = ['mais_prd_gen', 'mais_plan_creator', 'mais_executor'];
let workflowComplete = 0;

for (const cmd of workflowCommands) {
  const cmdPath = path.join(COMMANDS_DIR, `${cmd}.md`);
  if (fs.existsSync(cmdPath)) {
    const content = fs.readFileSync(cmdPath, 'utf8').toLowerCase();

    // Check for references to other commands in workflow
    if (workflowCommands.some(c => content.includes(c) && c !== cmd)) {
      workflowComplete++;
    }
  }
}

if (workflowComplete >= 2) {
  pass(`Workflow chain references present (${workflowComplete}/${workflowCommands.length})`);
} else {
  warn(`Workflow chain may be disconnected`);
}

// Test 7: README exists
console.log('\n[TEST 7] README documentation');
const readmePath = path.join(COMMANDS_DIR, 'README.md');
if (fs.existsSync(readmePath)) {
  const content = fs.readFileSync(readmePath, 'utf8');
  if (content.includes('Command') && content.length > 200) {
    pass('README.md exists with content');
  } else {
    warn('README.md may be minimal');
  }
} else {
  warn('README.md not found (optional)');
}

// Test 8: Command naming convention
console.log('\n[TEST 8] Command naming convention');
let validNames = 0;
for (const file of commandFiles) {
  const name = file.replace('.md', '');
  if (name.startsWith('mais_') || name === 'tui') {
    validNames++;
  }
}

if (validNames >= commandFiles.length * 0.9) {
  pass(`${validNames}/${commandFiles.length} commands follow naming convention`);
} else {
  warn(`Only ${validNames}/${commandFiles.length} follow naming convention`);
}

// Summary
console.log('\n========================================');
console.log('  COMMANDS STRUCTURE TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);
console.log(`  Total Commands: ${commandFiles.length}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All commands tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
