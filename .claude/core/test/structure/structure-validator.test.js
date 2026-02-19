#!/usr/bin/env node
/**
 * MAIS+ Framework - Structure Validator (Consolidated)
 *
 * Fusion de tests de baja calidad: agents, skills, commands, operativa, setup, planning.
 * Valida estructura de archivos, directorios y convenciones en una sola pasada.
 *
 * @created 2026-02-19
 * @author MAIS+ Agent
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

console.log(colors.cyan + '\n========================================');
console.log('  STRUCTURE VALIDATOR - Consolidated Test');
console.log('  (agents + skills + commands + operativa + setup + planning)');
console.log('========================================' + colors.reset);

// ============================================
// SECTION 1: Core Directories
// ============================================
console.log('\n[SECTION 1] Core Directories');
const requiredDirs = [
  '.claude',
  '.claude/Memory',
  '.claude/Framework',
  '.claude/core',
  '.claude/core/scripts',
  '.claude/core/context',
  '.claude/agents',
  '.claude/skills',
  '.claude/commands'
];

for (const dir of requiredDirs) {
  const fullPath = path.join(PROJECT_ROOT, dir);
  if (fs.existsSync(fullPath)) {
    pass(`Directory: ${dir}`);
  } else {
    fail(`Directory missing: ${dir}`);
  }
}

// ============================================
// SECTION 2: Agents Structure
// ============================================
console.log('\n[SECTION 2] Agents Structure');
const AGENTS_DIR = path.join(PROJECT_ROOT, '.claude/agents');

const agentFiles = fs.existsSync(AGENTS_DIR)
  ? fs.readdirSync(AGENTS_DIR).filter(f => f.endsWith('.md') && f !== 'CLAUDE.md' && f !== 'README.md')
  : [];

// Core agents check
const coreAgents = [
  'mais_master_orchestrator',
  'mais_technical_excellence',
  'mais_back_api_platform',
  'mais_frontend_ui_platform',
  'mais_deep_researcher',
  'mais_quality_assurance',
  'mais_security_specialist',
  'mais_ops_guardian'
];

for (const agent of coreAgents) {
  if (fs.existsSync(path.join(AGENTS_DIR, `${agent}.md`))) {
    pass(`Agent: ${agent}`);
  } else {
    fail(`Agent missing: ${agent}`);
  }
}

// Legion agents (10)
const legionCount = agentFiles.filter(f => f.includes('legion')).length;
if (legionCount === 10) {
  pass(`Legion agents: 10/10`);
} else {
  warn(`Legion agents: ${legionCount}/10`);
}

// CLAUDE.md in agents
if (fs.existsSync(path.join(AGENTS_DIR, 'CLAUDE.md'))) {
  pass('agents/CLAUDE.md exists');
} else {
  fail('agents/CLAUDE.md missing');
}

// ============================================
// SECTION 3: Skills Structure
// ============================================
console.log('\n[SECTION 3] Skills Structure');
const SKILLS_DIR = path.join(PROJECT_ROOT, '.claude/skills');

const skillDirs = fs.existsSync(SKILLS_DIR)
  ? fs.readdirSync(SKILLS_DIR, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => dirent.name)
  : [];

let skillsWithSkillMd = 0;
for (const dir of skillDirs) {
  if (fs.existsSync(path.join(SKILLS_DIR, dir, 'SKILL.md'))) {
    skillsWithSkillMd++;
  }
}

if (skillsWithSkillMd >= 25) {
  pass(`Skills with SKILL.md: ${skillsWithSkillMd}`);
} else {
  warn(`Skills with SKILL.md: ${skillsWithSkillMd} (expected 28+)`);
}

// Core skills
const coreSkills = [
  'mais-frontend-design-patterns',
  'mais-backend-mastery',
  'mais-typescript',
  'mais-python',
  'mais-playwright',
  'mais-deepresearch'
];

for (const skill of coreSkills) {
  if (fs.existsSync(path.join(SKILLS_DIR, skill, 'SKILL.md'))) {
    pass(`Skill: ${skill}`);
  } else {
    fail(`Skill missing: ${skill}`);
  }
}

// CLAUDE.md in skills
if (fs.existsSync(path.join(SKILLS_DIR, 'CLAUDE.md'))) {
  pass('skills/CLAUDE.md exists');
} else {
  fail('skills/CLAUDE.md missing');
}

// ============================================
// SECTION 4: Commands Structure
// ============================================
console.log('\n[SECTION 4] Commands Structure');
const COMMANDS_DIR = path.join(PROJECT_ROOT, '.claude/commands');

const commandFiles = fs.existsSync(COMMANDS_DIR)
  ? fs.readdirSync(COMMANDS_DIR).filter(f => f.endsWith('.md') && f !== 'CLAUDE.md' && f !== 'README.md')
  : [];

// Core commands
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
  if (fs.existsSync(path.join(COMMANDS_DIR, `${cmd}.md`))) {
    pass(`Command: /${cmd}`);
  } else {
    fail(`Command missing: /${cmd}`);
  }
}

// CLAUDE.md in commands
if (fs.existsSync(path.join(COMMANDS_DIR, 'CLAUDE.md'))) {
  pass('commands/CLAUDE.md exists');
} else {
  fail('commands/CLAUDE.md missing');
}

// ============================================
// SECTION 5: Memory System
// ============================================
console.log('\n[SECTION 5] Memory System');
const MEMORY_DIR = path.join(PROJECT_ROOT, '.claude/Memory');

// Required memory files (always present in repo or created from templates)
const memoryFiles = [
  'agentMemory.json',
  'frameworkMemory.json',
  'maisMemory.json'
];

for (const file of memoryFiles) {
  const fullPath = path.join(MEMORY_DIR, file);
  if (fs.existsSync(fullPath)) {
    try {
      JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      pass(`Memory file valid: ${file}`);
    } catch (e) {
      fail(`Memory file invalid JSON: ${file}`);
    }
  } else {
    fail(`Memory file missing: ${file}`);
  }
}

// LD files are optional (gitignored, generated at runtime)
// Check for templates instead
const ldTemplates = [
  { template: 'agentMemoryLD.template.json', description: 'Agent LT template' },
  { template: 'frameworkMemoryLD.template.json', description: 'Framework LT template' }
];

for (const item of ldTemplates) {
  const templatePath = path.join(MEMORY_DIR, item.template);
  if (fs.existsSync(templatePath)) {
    pass(`${item.description} exists`);
  } else {
    fail(`${item.template} missing`);
  }
}

// ============================================
// SECTION 6: Scripts Structure
// ============================================
console.log('\n[SECTION 6] Scripts Structure');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts');

const criticalScripts = [
  'operativa/memory-bank-writer.js',
  'changelog/generate.js',
  'setup/mais-start.js',
  'scope/scope-calculator.js'
];

for (const script of criticalScripts) {
  if (fs.existsSync(path.join(SCRIPTS_DIR, script))) {
    pass(`Script: ${script}`);
  } else {
    fail(`Script missing: ${script}`);
  }
}

// ============================================
// SECTION 7: Settings & Config
// ============================================
console.log('\n[SECTION 7] Settings & Config');

const settingsPath = path.join(PROJECT_ROOT, '.claude/settings.local.json');
if (fs.existsSync(settingsPath)) {
  try {
    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    pass('settings.local.json exists and valid');
    if (settings.hooks) pass('Settings has hooks');
    if (settings.permissions) pass('Settings has permissions');
  } catch (e) {
    fail('settings.local.json invalid JSON');
  }
} else {
  warn('settings.local.json not found (may be gitignored)');
}

// ============================================
// Summary
// ============================================
console.log('\n========================================');
console.log('  STRUCTURE VALIDATOR SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);
console.log(`  Agents:   ${agentFiles.length}`);
console.log(`  Skills:   ${skillsWithSkillMd}`);
console.log(`  Commands: ${commandFiles.length}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All structure validations passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some validations failed' + colors.reset);
  process.exit(1);
}
