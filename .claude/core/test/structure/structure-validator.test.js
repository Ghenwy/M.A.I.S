#!/usr/bin/env node
/**
 * MAIS+ Framework - Structure Validator v2.0 (Three Ways)
 *
 * Validates framework structure with content checks (not just existsSync).
 * Three Ways per boundary: happy (valid) / crappy (missing) / rainy (exists but invalid).
 *
 * NOTE: Memory system validation intentionally excluded — covered by memory/memory.test.js.
 *
 * @version 2.0.0
 * @updated 2026-03-02
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { createCounters, colors } = require('../test-utils');

const { pass, fail, warn, summarize } = createCounters();

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');

console.log(colors.cyan + '\n========================================');
console.log('  STRUCTURE VALIDATOR v2.0 - Three Ways');
console.log('  (dirs + agents + skills + commands + scripts + settings)');
console.log('========================================' + colors.reset);

// ============================================
// SECTION 1: Core Directories + SOT content
// ============================================
console.log('\n[SECTION 1] Core Directories & SOT Config');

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

// [rainy] SOT CLAUDE.md must exist AND have real content (not a stub)
const sotPath = path.join(PROJECT_ROOT, '.claude/CLAUDE.md');
if (!fs.existsSync(sotPath)) {
  fail('SOT .claude/CLAUDE.md missing');
} else {
  const sotContent = fs.readFileSync(sotPath, 'utf8');
  if (sotContent.length < 500) {
    fail(`SOT .claude/CLAUDE.md too short (${sotContent.length} chars) - may be stub`);
  } else if (!sotContent.includes('##')) {
    fail('SOT .claude/CLAUDE.md lacks section headings (## markers)');
  } else {
    pass(`SOT .claude/CLAUDE.md valid (${sotContent.length} chars, has headings)`);
  }
}

// ============================================
// SECTION 2: Agents Structure + Content
// ============================================
console.log('\n[SECTION 2] Agents Structure');

const AGENTS_DIR = path.join(PROJECT_ROOT, '.claude/agents');

const agentFiles = fs.existsSync(AGENTS_DIR)
  ? fs.readdirSync(AGENTS_DIR).filter(f => f.endsWith('.md') && f !== 'CLAUDE.md' && f !== 'README.md')
  : [];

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
  const agentPath = path.join(AGENTS_DIR, `${agent}.md`);
  if (!fs.existsSync(agentPath)) {
    // [crappy] missing agent
    fail(`Agent missing: ${agent}`);
  } else {
    // [rainy] file must have real spec content, not be an empty placeholder
    const content = fs.readFileSync(agentPath, 'utf8');
    if (content.length < 100) {
      fail(`Agent ${agent}.md is too short (${content.length} chars) - empty placeholder`);
    } else {
      pass(`Agent: ${agent} (${content.length} chars)`);
    }
  }
}

// [happy] Legion agents (10)
const legionCount = agentFiles.filter(f => f.includes('legion')).length;
if (legionCount === 10) {
  pass(`Legion agents: 10/10`);
} else {
  warn(`Legion agents: ${legionCount}/10`);
}

// [crappy] CLAUDE.md index must exist in agents dir
if (fs.existsSync(path.join(AGENTS_DIR, 'CLAUDE.md'))) {
  pass('agents/CLAUDE.md exists');
} else {
  fail('agents/CLAUDE.md missing');
}

// ============================================
// SECTION 3: Skills Structure + Frontmatter
// ============================================
console.log('\n[SECTION 3] Skills Structure');

const SKILLS_DIR = path.join(PROJECT_ROOT, '.claude/skills');

const skillDirs = fs.existsSync(SKILLS_DIR)
  ? fs.readdirSync(SKILLS_DIR, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => dirent.name)
  : [];

let skillsWithSkillMd = 0;
let skillsWithStructure = 0;

for (const dir of skillDirs) {
  const skillMdPath = path.join(SKILLS_DIR, dir, 'SKILL.md');
  if (fs.existsSync(skillMdPath)) {
    skillsWithSkillMd++;
    // [rainy] SKILL.md must have frontmatter or section headings
    const content = fs.readFileSync(skillMdPath, 'utf8');
    if (content.includes('---') || content.includes('##')) {
      skillsWithStructure++;
    }
  }
}

// [happy] Count threshold
if (skillsWithSkillMd >= 25) {
  pass(`Skills with SKILL.md: ${skillsWithSkillMd}`);
} else {
  warn(`Skills with SKILL.md: ${skillsWithSkillMd} (expected 25+)`);
}

// [rainy] Content quality ratio: 80%+ must have valid structure
if (skillsWithSkillMd > 0) {
  const ratio = skillsWithStructure / skillsWithSkillMd;
  if (ratio < 0.8) {
    fail(`SKILL.md structure quality: ${skillsWithStructure}/${skillsWithSkillMd} have frontmatter/headings (< 80%)`);
  } else {
    pass(`SKILL.md structure quality: ${skillsWithStructure}/${skillsWithSkillMd} valid`);
  }
}

// [happy] Core skills present with content
const coreSkills = [
  'mais-frontend-design-patterns',
  'mais-backend-mastery',
  'mais-typescript',
  'mais-python',
  'mais-playwright',
  'mais-deepresearch'
];

for (const skill of coreSkills) {
  const skillMdPath = path.join(SKILLS_DIR, skill, 'SKILL.md');
  if (!fs.existsSync(skillMdPath)) {
    fail(`Skill missing: ${skill}`);
  } else {
    const content = fs.readFileSync(skillMdPath, 'utf8');
    if (content.length < 100) {
      fail(`Skill ${skill}/SKILL.md too short - empty placeholder`);
    } else {
      pass(`Skill: ${skill} (${content.length} chars)`);
    }
  }
}

// [crappy] CLAUDE.md index in skills
if (fs.existsSync(path.join(SKILLS_DIR, 'CLAUDE.md'))) {
  pass('skills/CLAUDE.md exists');
} else {
  fail('skills/CLAUDE.md missing');
}

// ============================================
// SECTION 4: Commands Structure + Content
// ============================================
console.log('\n[SECTION 4] Commands Structure');

const COMMANDS_DIR = path.join(PROJECT_ROOT, '.claude/commands');

const commandFiles = fs.existsSync(COMMANDS_DIR)
  ? fs.readdirSync(COMMANDS_DIR).filter(f => f.endsWith('.md') && f !== 'CLAUDE.md' && f !== 'README.md')
  : [];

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
  if (!fs.existsSync(cmdPath)) {
    // [crappy] command spec file missing
    fail(`Command missing: /${cmd}`);
  } else {
    // [rainy] command spec must be a real spec, not a stub
    const content = fs.readFileSync(cmdPath, 'utf8');
    if (content.length < 200) {
      fail(`Command /${cmd}.md too short (${content.length} chars) - may be stub`);
    } else {
      pass(`Command: /${cmd} (${content.length} chars)`);
    }
  }
}

// [crappy] CLAUDE.md index in commands
if (fs.existsSync(path.join(COMMANDS_DIR, 'CLAUDE.md'))) {
  pass('commands/CLAUDE.md exists');
} else {
  fail('commands/CLAUDE.md missing');
}

// ============================================
// SECTION 5: Critical Scripts (existence + non-trivial)
// ============================================
console.log('\n[SECTION 5] Critical Scripts');

const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts');

const criticalScripts = [
  'operativa/memory-bank-writer.js',
  'changelog/generate.js',
  'setup/mais-start.js',
  'scope/scope-calculator.js'
];

for (const script of criticalScripts) {
  const scriptPath = path.join(SCRIPTS_DIR, script);
  if (!fs.existsSync(scriptPath)) {
    fail(`Script missing: ${script}`);
  } else {
    // [rainy] script must have real implementation, not be a stub
    const content = fs.readFileSync(scriptPath, 'utf8');
    if (content.length < 200) {
      fail(`Script ${script} too short (${content.length} chars) - may be stub`);
    } else {
      pass(`Script: ${script} (${content.length} chars)`);
    }
  }
}

// ============================================
// SECTION 6: Settings & Config
// ============================================
console.log('\n[SECTION 6] Settings & Config');

const settingsPath = path.join(PROJECT_ROOT, '.claude/settings.local.json');
if (fs.existsSync(settingsPath)) {
  try {
    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    pass('settings.local.json valid JSON');
    if (settings.hooks) {
      pass('Settings has hooks');
    } else {
      warn('Settings missing hooks section');
    }
    if (settings.permissions) {
      pass('Settings has permissions');
    } else {
      warn('Settings missing permissions section');
    }
  } catch (e) {
    fail('settings.local.json invalid JSON');
  }
} else {
  warn('settings.local.json not found (gitignored - expected in dev environments)');
}

// ============================================
// Summary
// ============================================
const counts = summarize('STRUCTURE VALIDATOR v2.0');
console.log(`  Agents:   ${agentFiles.length} total / ${coreAgents.length} core validated`);
console.log(`  Skills:   ${skillsWithSkillMd} with SKILL.md / ${skillsWithStructure} with valid structure`);
console.log(`  Commands: ${commandFiles.length} total / ${coreCommands.length} core validated`);

process.exit(counts.failed > 0 ? 1 : 0);
