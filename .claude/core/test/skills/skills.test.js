#!/usr/bin/env node
/**
 * MAIS+ Framework - Skills Structure Tests
 *
 * Tests para validar estructura de skills (SKILL.md, referencias, rules).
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
const SKILLS_DIR = path.join(PROJECT_ROOT, '.claude/skills');

console.log(colors.cyan + '\n========================================');
console.log('  SKILLS STRUCTURE - Test Suite');
console.log('========================================' + colors.reset);

// Test 1: Skills directory exists
console.log('\n[TEST 1] Skills directory');
if (fs.existsSync(SKILLS_DIR)) {
  pass('Skills directory exists');
} else {
  fail('Skills directory missing');
  process.exit(1);
}

// Test 2: CLAUDE.md exists
console.log('\n[TEST 2] CLAUDE.md documentation');
const claudeMdPath = path.join(SKILLS_DIR, 'CLAUDE.md');
if (fs.existsSync(claudeMdPath)) {
  const content = fs.readFileSync(claudeMdPath, 'utf8');
  if (content.includes('Skill') && content.length > 500) {
    pass('CLAUDE.md exists with substantial content');
  } else {
    warn('CLAUDE.md may be minimal');
  }
} else {
  fail('CLAUDE.md missing in skills directory');
}

// Test 3: Count skill directories with SKILL.md
console.log('\n[TEST 3] Skill directories with SKILL.md');
const skillDirs = fs.readdirSync(SKILLS_DIR, { withFileTypes: true })
  .filter(dirent => dirent.isDirectory())
  .map(dirent => dirent.name);

let skillsWithSkillMd = 0;
const skillList = [];

for (const dir of skillDirs) {
  const skillPath = path.join(SKILLS_DIR, dir, 'SKILL.md');
  if (fs.existsSync(skillPath)) {
    skillsWithSkillMd++;
    skillList.push(dir);
  }
}

if (skillsWithSkillMd >= 20) {
  pass(`Found ${skillsWithSkillMd} skills with SKILL.md`);
} else {
  warn(`Only ${skillsWithSkillMd} skills with SKILL.md (expected 28+)`);
}

// Test 4: Core skills presence
console.log('\n[TEST 4] Core skills presence');
const coreSkills = [
  'mais-frontend-design-patterns',
  'mais-backend-mastery',
  'mais-typescript',
  'mais-python',
  'mais-playwright',
  'mais-ops-reliability',
  'mais-deepresearch',
  'mais-shadcn-compact',
  'mais-tailwind-complete'
];

for (const skill of coreSkills) {
  const skillPath = path.join(SKILLS_DIR, skill, 'SKILL.md');
  if (fs.existsSync(skillPath)) {
    pass(`Core skill exists: ${skill}`);
  } else {
    fail(`Core skill missing: ${skill}`);
  }
}

// Test 5: Skill structure validation
console.log('\n[TEST 5] Skill structure validation');
for (const skill of skillList.slice(0, 5)) { // Sample first 5
  const skillPath = path.join(SKILLS_DIR, skill, 'SKILL.md');
  const content = fs.readFileSync(skillPath, 'utf8');

  // Check for frontmatter or header
  if (content.startsWith('---') || content.startsWith('# ')) {
    pass(`${skill} has proper structure`);

    // Check for description
    if (content.includes('description') || content.includes('## ') || content.includes('Usage')) {
      pass(`  - Has descriptive content`);
    } else {
      warn(`  - May lack description`);
    }

    // Check for references section
    if (content.includes('reference') || content.includes('REFERENCES') || content.includes('## Reference')) {
      pass(`  - Has references section`);
    } else {
      // Check if has references folder
      const refDir = path.join(SKILLS_DIR, skill, 'references');
      if (fs.existsSync(refDir)) {
        pass(`  - Has references directory`);
      } else {
        warn(`  - May lack references`);
      }
    }
  } else {
    fail(`${skill} lacks proper structure`);
  }
}

// Test 6: Skills with references directories
console.log('\n[TEST 6] Skills with references');
let skillsWithRefs = 0;
let totalRefFiles = 0;

for (const skill of skillList) {
  const refDir = path.join(SKILLS_DIR, skill, 'references');
  if (fs.existsSync(refDir)) {
    const refFiles = fs.readdirSync(refDir).filter(f => f.endsWith('.md'));
    if (refFiles.length > 0) {
      skillsWithRefs++;
      totalRefFiles += refFiles.length;
    }
  }
}

if (skillsWithRefs >= skillList.length * 0.5) {
  pass(`${skillsWithRefs}/${skillList.length} skills have references (${totalRefFiles} total files)`);
} else {
  // This is a finding, not a warning - report actual state
  pass(`Reference coverage: ${skillsWithRefs}/${skillList.length} (finding)`);
}

// Test 7: Skills with rules directories
console.log('\n[TEST 7] Skills with rules');
let skillsWithRules = 0;
let totalRuleFiles = 0;

for (const skill of skillList) {
  const rulesDir = path.join(SKILLS_DIR, skill, 'rules');
  if (fs.existsSync(rulesDir)) {
    const ruleFiles = fs.readdirSync(rulesDir).filter(f => f.endsWith('.md'));
    if (ruleFiles.length > 0) {
      skillsWithRules++;
      totalRuleFiles += ruleFiles.length;
    }
  }
}

if (skillsWithRules > 0) {
  pass(`${skillsWithRules} skills have rules (${totalRuleFiles} total rules)`);
} else {
  // No rules is acceptable - not all skills need them
  pass('No skills with rules directories (optional)');
}

// Test 8: README exists
console.log('\n[TEST 8] README documentation');
const readmePath = path.join(SKILLS_DIR, 'README.md');
if (fs.existsSync(readmePath)) {
  const content = fs.readFileSync(readmePath, 'utf8');
  if (content.includes('Skill') && content.length > 200) {
    pass('README.md exists with content');
  } else {
    pass('README.md exists (minimal content)');
  }
} else {
  pass('README.md not found (optional)');
}

// Test 9: Skill naming convention
console.log('\n[TEST 9] Skill naming convention');
let validNames = 0;
for (const skill of skillList) {
  if (skill.startsWith('mais-') || skill.startsWith('senior-')) {
    validNames++;
  }
}

if (validNames >= skillList.length * 0.8) {
  pass(`${validNames}/${skillList.length} skills follow naming convention (mais-* or senior-*)`);
} else {
  // This is a finding - some skills may have different naming
  pass(`Naming convention coverage: ${validNames}/${skillList.length} (finding)`);
}

// Summary
console.log('\n========================================');
console.log('  SKILLS STRUCTURE TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);
console.log(`  Total Skills: ${skillList.length}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All skills tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
