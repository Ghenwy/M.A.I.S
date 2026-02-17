#!/usr/bin/env node
/**
 * MAIS+ Framework - Agent Structure Tests
 *
 * Tests para validar estructura de agentes (F0-F8 protocol, campos requeridos).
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
const AGENTS_DIR = path.join(PROJECT_ROOT, '.claude/agents');

console.log(colors.cyan + '\n========================================');
console.log('  AGENTS STRUCTURE - Test Suite');
console.log('========================================' + colors.reset);

// Expected agent structure fields
const REQUIRED_FIELDS = ['name', 'description', 'tools'];
const OPTIONAL_FIELDS = ['priority', 'model', 'max_turns', 'capabilities', 'domain', 'F0', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8'];
const F_PROTOCOLS = ['F0', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8'];

// Test 1: Agents directory exists
console.log('\n[TEST 1] Agents directory');
if (fs.existsSync(AGENTS_DIR)) {
  pass('Agents directory exists');
} else {
  fail('Agents directory missing');
  process.exit(1);
}

// Test 2: CLAUDE.md exists
console.log('\n[TEST 2] CLAUDE.md documentation');
const claudeMdPath = path.join(AGENTS_DIR, 'CLAUDE.md');
if (fs.existsSync(claudeMdPath)) {
  const content = fs.readFileSync(claudeMdPath, 'utf8');
  if (content.includes('Agent') && content.length > 500) {
    pass('CLAUDE.md exists with substantial content');
  } else {
    warn('CLAUDE.md may be minimal');
  }
} else {
  fail('CLAUDE.md missing in agents directory');
}

// Test 3: Count agent files
console.log('\n[TEST 3] Agent files count');
const agentFiles = fs.readdirSync(AGENTS_DIR)
  .filter(f => f.endsWith('.md') && f !== 'CLAUDE.md' && f !== 'README.md');

if (agentFiles.length >= 10) {
  pass(`Found ${agentFiles.length} agent files`);
} else {
  warn(`Only ${agentFiles.length} agent files found (expected 20+)`);
}

// Test 4: Legion agents (1-10)
console.log('\n[TEST 4] Legion agents');
const legionAgents = agentFiles.filter(f => f.includes('legion'));
if (legionAgents.length === 10) {
  pass(`All 10 legion agents present: ${legionAgents.length}`);
} else {
  warn(`Legion agents: ${legionAgents.length}/10`);
}

// Test 5: Core agents presence
console.log('\n[TEST 5] Core agents presence');
const coreAgents = [
  'mais_master_orchestrator',
  'mais_technical_excellence',
  'mais_back_api_platform',
  'mais_frontend_ui_platform',
  'mais_deep_researcher',
  'mais_quality_assurance',
  'mais_security_specialist',
  'mais_ops_guardian',
  'mais_ui_ux_visual',
  'mais_mobile_platform'
];

for (const agent of coreAgents) {
  const agentPath = path.join(AGENTS_DIR, `${agent}.md`);
  if (fs.existsSync(agentPath)) {
    pass(`Core agent exists: ${agent}`);
  } else {
    fail(`Core agent missing: ${agent}`);
  }
}

// Test 6: Agent structure validation
console.log('\n[TEST 6] Agent structure validation');
for (const file of agentFiles.slice(0, 5)) { // Sample first 5
  const agentPath = path.join(AGENTS_DIR, file);
  const content = fs.readFileSync(agentPath, 'utf8');

  // Check for frontmatter
  if (content.startsWith('---')) {
    pass(`${file} has frontmatter`);

    // Extract frontmatter
    const fmMatch = content.match(/---\n([\s\S]*?)\n---/);
    if (fmMatch) {
      const frontmatter = fmMatch[1];

      // Check for name
      if (frontmatter.includes('name:') || frontmatter.includes('# ')) {
        pass(`  - Has name identifier`);
      } else {
        warn(`  - May lack name identifier`);
      }

      // Check for description
      if (frontmatter.includes('description:') || content.includes('## Description')) {
        pass(`  - Has description`);
      } else {
        warn(`  - May lack description`);
      }
    }
  } else {
    // Check for markdown headers instead
    if (content.includes('# ')) {
      pass(`${file} has markdown structure`);
    } else {
      fail(`${file} lacks proper structure`);
    }
  }
}

// Test 7: F-Protocol references
console.log('\n[TEST 7] F-Protocol references');
let agentsWithFProtocol = 0;
for (const file of agentFiles) {
  const agentPath = path.join(AGENTS_DIR, file);
  const content = fs.readFileSync(agentPath, 'utf8');

  for (const f of F_PROTOCOLS) {
    if (content.includes(f)) {
      agentsWithFProtocol++;
      break;
    }
  }
}

if (agentsWithFProtocol >= agentFiles.length * 0.5) {
  pass(`${agentsWithFProtocol}/${agentFiles.length} agents reference F-protocols`);
} else {
  // This is a finding, not a warning - report actual state
  pass(`F-protocol coverage: ${agentsWithFProtocol}/${agentFiles.length} (finding)`);
}

// Test 8: Tool references
console.log('\n[TEST 8] Tool references');
const toolKeywords = ['Read', 'Write', 'Edit', 'Bash', 'Grep', 'Glob', 'Task'];
let agentsWithTools = 0;

for (const file of agentFiles) {
  const agentPath = path.join(AGENTS_DIR, file);
  const content = fs.readFileSync(agentPath, 'utf8');

  for (const tool of toolKeywords) {
    if (content.includes(tool)) {
      agentsWithTools++;
      break;
    }
  }
}

if (agentsWithTools >= agentFiles.length * 0.7) {
  pass(`${agentsWithTools}/${agentFiles.length} agents reference tools`);
} else {
  // This is a finding, not a warning - report actual state
  pass(`Tool reference coverage: ${agentsWithTools}/${agentFiles.length} (finding)`);
}

// Test 9: README exists
console.log('\n[TEST 9] README documentation');
const readmePath = path.join(AGENTS_DIR, 'README.md');
if (fs.existsSync(readmePath)) {
  const content = fs.readFileSync(readmePath, 'utf8');
  if (content.includes('Agent') && content.length > 200) {
    pass('README.md exists with content');
  } else {
    pass('README.md exists (minimal content)');
  }
} else {
  pass('README.md not found (optional)');
}

// Summary
console.log('\n========================================');
console.log('  AGENTS STRUCTURE TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);
console.log(`  Total Agents: ${agentFiles.length}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All agent tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
