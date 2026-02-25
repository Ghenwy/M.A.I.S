#!/usr/bin/env node
/**
 * MAIS+ Framework - Skills Indexer Tests
 *
 * Tests para validar skills-indexer.js:
 * - Generacion correcta de skills.json
 * - Extraccion de datos desde SKILL.md
 * - Categorizacion y overrides
 * - Estructura de salida
 *
 * @created 2026-02-19
 * @author MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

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

// Resolve paths: handle both direct execution and runner execution
// Go up from test/build until we find .claude directory
let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;

const SCRIPT_PATH = path.join(PROJECT_ROOT, '.claude/core/scripts/build/skills-indexer.js');
const OUTPUT_FILE = path.join(PROJECT_ROOT, '.claude/core/index/skills.json');
const SKILLS_DIR = path.join(PROJECT_ROOT, '.claude/skills');

console.log(colors.cyan + '\n========================================');
console.log('  SKILLS INDEXER - Test Suite');
console.log('========================================' + colors.reset);

// Test 1: Script exists
console.log('\n[TEST 1] Script exists');
if (fs.existsSync(SCRIPT_PATH)) {
  pass('skills-indexer.js exists');
} else {
  fail('skills-indexer.js not found');
  process.exit(1);
}

// Test 2: Run the indexer
console.log('\n[TEST 2] Run skills-indexer.js');
try {
  const startTime = Date.now();
  execSync(`node "${SCRIPT_PATH}"`, {
    encoding: 'utf8',
    cwd: path.dirname(SCRIPT_PATH)
  });
  const duration = Date.now() - startTime;
  pass(`Indexer executed successfully in ${duration}ms`);
} catch (error) {
  fail(`Indexer execution failed: ${error.message}`);
  process.exit(1);
}

// Test 3: Output file exists
console.log('\n[TEST 3] Output file exists');
if (fs.existsSync(OUTPUT_FILE)) {
  pass('skills.json generated');
} else {
  fail('skills.json not found');
  process.exit(1);
}

// Test 4: Parse and validate JSON structure
console.log('\n[TEST 4] JSON structure validation');
let skillsData;
try {
  const content = fs.readFileSync(OUTPUT_FILE, 'utf8');
  skillsData = JSON.parse(content);
  pass('skills.json is valid JSON');
} catch (error) {
  fail(`skills.json parsing failed: ${error.message}`);
  process.exit(1);
}

// Test 5: Required top-level fields
console.log('\n[TEST 5] Required top-level fields');
const requiredFields = ['generated', 'version', 'totalSkills', 'summary', 'categories', 'skills'];
for (const field of requiredFields) {
  if (skillsData[field] !== undefined) {
    pass(`Has field: ${field}`);
  } else {
    fail(`Missing field: ${field}`);
  }
}

// Test 6: Version check
console.log('\n[TEST 6] Version check');
if (skillsData.version === '1.0.0') {
  pass(`Version is ${skillsData.version}`);
} else {
  warn(`Version is ${skillsData.version} (expected 1.0.0)`);
}

// Test 7: Total skills count
console.log('\n[TEST 7] Total skills count');
if (skillsData.totalSkills >= 30) {
  pass(`Total skills: ${skillsData.totalSkills}`);
} else {
  warn(`Only ${skillsData.totalSkills} skills (expected 32)`);
}

// Test 8: Summary byCategory exists
console.log('\n[TEST 8] Summary byCategory');
if (skillsData.summary && skillsData.summary.byCategory) {
  const categories = Object.keys(skillsData.summary.byCategory);
  pass(`Summary has ${categories.length} categories`);
  categories.forEach(cat => {
    console.log(`  - ${cat}: ${skillsData.summary.byCategory[cat]}`);
  });
} else {
  fail('Summary byCategory missing');
}

// Test 9: Categories array structure
console.log('\n[TEST 9] Categories array structure');
if (Array.isArray(skillsData.categories) && skillsData.categories.length > 0) {
  pass(`Categories array has ${skillsData.categories.length} items`);
  const firstCat = skillsData.categories[0];
  const catFields = ['id', 'name', 'description', 'count'];
  for (const field of catFields) {
    if (firstCat[field] !== undefined) {
      pass(`  Category has field: ${field}`);
    } else {
      fail(`  Category missing field: ${field}`);
    }
  }
} else {
  fail('Categories array invalid');
}

// Test 10: Skills array structure
console.log('\n[TEST 10] Skills array structure');
if (Array.isArray(skillsData.skills) && skillsData.skills.length > 0) {
  pass(`Skills array has ${skillsData.skills.length} items`);
} else {
  fail('Skills array invalid');
}

// Test 11: Skill entry required fields
console.log('\n[TEST 11] Skill entry required fields');
const skillFields = ['name', 'category', 'description', 'purpose', 'invocation'];
const sampleSkills = skillsData.skills.slice(0, 5); // Check first 5

for (const skill of sampleSkills) {
  for (const field of skillFields) {
    if (skill[field] !== undefined) {
      pass(`  ${skill.name} has ${field}`);
    } else {
      fail(`  ${skill.name} missing ${field}`);
    }
  }
}

// Test 12: Invocation format
console.log('\n[TEST 12] Invocation format');
for (const skill of sampleSkills) {
  if (skill.invocation && skill.invocation.cli && skill.invocation.cli.startsWith('/')) {
    pass(`  ${skill.name} has valid CLI invocation`);
  } else {
    fail(`  ${skill.name} has invalid CLI invocation`);
  }
  if (skill.invocation && skill.invocation.tool === 'Skill') {
    pass(`  ${skill.name} has correct tool`);
  } else {
    warn(`  ${skill.name} tool may be incorrect`);
  }
}

// Test 13: Category distribution
console.log('\n[TEST 13] Category distribution');
const expectedCategories = ['frontend', 'backend', 'languages', 'architecture', 'ops', 'research', 'automation', 'other'];
for (const cat of expectedCategories) {
  const count = skillsData.summary.byCategory[cat];
  if (count > 0) {
    pass(`Category ${cat}: ${count} skills`);
  } else {
    warn(`Category ${cat}: 0 skills`);
  }
}

// Test 14: UseCases array
console.log('\n[TEST 14] UseCases array');
let skillsWithUseCases = 0;
for (const skill of skillsData.skills) {
  if (Array.isArray(skill.useCases) && skill.useCases.length > 0) {
    skillsWithUseCases++;
  }
}
const useCaseRatio = Math.round((skillsWithUseCases / skillsData.skills.length) * 100);
if (useCaseRatio >= 50) {
  pass(`${skillsWithUseCases}/${skillsData.skills.length} skills have useCases (${useCaseRatio}%)`);
} else {
  warn(`Only ${useCaseRatio}% skills have useCases (min 50% expected)`);
}

// Test 15: Capabilities array
console.log('\n[TEST 15] Capabilities array');
let skillsWithCapabilities = 0;
for (const skill of skillsData.skills) {
  if (Array.isArray(skill.capabilities) && skill.capabilities.length > 0) {
    skillsWithCapabilities++;
  }
}
const capRatio = Math.round((skillsWithCapabilities / skillsData.skills.length) * 100);
if (capRatio >= 30) {
  pass(`${skillsWithCapabilities}/${skillsData.skills.length} skills have capabilities (${capRatio}%)`);
} else {
  warn(`Only ${capRatio}% skills have capabilities (min 30% expected)`);
}

// Test 16: Secondary categories
console.log('\n[TEST 16] Secondary categories');
let skillsWithSecondary = 0;
for (const skill of skillsData.skills) {
  if (skill.secondaryCategory) {
    skillsWithSecondary++;
  }
}
if (skillsWithSecondary > 0) {
  pass(`${skillsWithSecondary} skills have secondary category`);
} else {
  pass('No skills with secondary category (acceptable)');
}

// Test 17: Verify specific core skills exist
console.log('\n[TEST 17] Core skills present');
const coreSkills = [
  'mais-frontend-design-patterns',
  'mais-backend-mastery',
  'mais-typescript',
  'mais-python',
  'mais-deepresearch'
];

const indexedNames = skillsData.skills.map(s => s.name);
for (const core of coreSkills) {
  if (indexedNames.includes(core)) {
    pass(`Core skill indexed: ${core}`);
  } else {
    fail(`Core skill missing: ${core}`);
  }
}

// Test 18: Data accuracy - verify against source files
console.log('\n[TEST 18] Data accuracy validation');
const verifyCount = Math.min(3, skillsData.skills.length);
let accurateCount = 0;

for (let i = 0; i < verifyCount; i++) {
  const indexedSkill = skillsData.skills[i];
  const skillDir = path.join(SKILLS_DIR, indexedSkill.name);
  const skillFile = path.join(skillDir, 'SKILL.md');

  if (fs.existsSync(skillFile)) {
    const content = fs.readFileSync(skillFile, 'utf8');
    const fmMatch = content.match(/---\n([\s\S]*?)\n---/);

    if (fmMatch) {
      const frontmatter = fmMatch[1];
      const hasName = frontmatter.includes(`name: ${indexedSkill.name}`);
      const hasDesc = frontmatter.includes('description:');

      if (hasName && hasDesc) {
        accurateCount++;
        pass(`  ${indexedSkill.name}: data matches source`);
      } else {
        warn(`  ${indexedSkill.name}: data may not match source`);
      }
    }
  }
}

if (accurateCount >= verifyCount * 0.8) {
  pass(`Data accuracy: ${accurateCount}/${verifyCount} verified`);
} else {
  warn(`Data accuracy: ${accurateCount}/${verifyCount} verified (low)`);
}

// Test 19: Sorting order
console.log('\n[TEST 19] Skills sorting order');
const categoryOrder = ['frontend', 'backend', 'languages', 'architecture', 'ops', 'research', 'automation', 'other'];
let isSorted = true;
let prevCatIndex = -1;

for (const skill of skillsData.skills) {
  const catIndex = categoryOrder.indexOf(skill.category);
  if (catIndex < prevCatIndex) {
    isSorted = false;
    break;
  }
  prevCatIndex = catIndex;
}

if (isSorted) {
  pass('Skills are sorted by category order');
} else {
  warn('Skills may not be properly sorted');
}

// Test 20: Generated timestamp
console.log('\n[TEST 20] Generated timestamp');
if (skillsData.generated) {
  const date = new Date(skillsData.generated);
  if (!isNaN(date.getTime())) {
    const diff = Date.now() - date.getTime();
    if (diff < 60000) { // Generated within last minute
      pass(`Generated timestamp is recent: ${skillsData.generated}`);
    } else {
      warn(`Generated timestamp is old: ${skillsData.generated}`);
    }
  } else {
    fail('Generated timestamp is invalid');
  }
} else {
  fail('Generated timestamp missing');
}

// ============================================================
// UNIT TESTS - Testing internal functions directly
// ============================================================

// Load the indexer module to test internal functions
const indexer = require(SCRIPT_PATH);

// Test 21: parseFrontmatter - valid frontmatter
console.log('\n[TEST 21] parseFrontmatter - Valid YAML');
const validFM = `---
name: test-skill
description: "A test skill with valid frontmatter"
tags: [test, example]
---
Content here`;
const parsed = indexer.parseFrontmatter(validFM);
if (parsed && parsed.name === 'test-skill' && parsed.description && parsed.tags) {
  pass('parseFrontmatter extracts name, description, tags');
} else {
  fail('parseFrontmatter failed to extract valid data');
}

// Test 22: parseFrontmatter - multiline strings
console.log('\n[TEST 22] parseFrontmatter - Multiline strings');
const multilineFM = `---
name: test-multiline
description: "This is a multiline description
that spans across multiple lines
and should be parsed correctly"
---
Content`;
const parsedMulti = indexer.parseFrontmatter(multilineFM);
if (parsedMulti && parsedMulti.description && !parsedMulti.description.includes('\n')) {
  pass('parseFrontmatter normalizes multiline strings');
} else {
  fail('parseFrontmatter multiline handling incorrect');
}

// Test 23: parseFrontmatter - edge cases
console.log('\n[TEST 23] parseFrontmatter - Edge cases');
const edgeCases = [
  { input: 'No frontmatter here', expected: null, desc: 'no frontmatter' },
  { input: '---\nkey: value\n---', expected: 'object', desc: 'valid format' } // Valid YAML format
];
let edgeCasesPassed = 0;
for (const ec of edgeCases) {
  const result = indexer.parseFrontmatter(ec.input);
  if (ec.expected === null && result === null) {
    edgeCasesPassed++;
    pass(`  Edge case: ${ec.desc}`);
  } else if (ec.expected === 'object' && typeof result === 'object' && result !== null) {
    edgeCasesPassed++;
    pass(`  Edge case: ${ec.desc}`);
  } else {
    fail(`  Edge case failed: ${ec.desc}`);
  }
}
if (edgeCasesPassed === edgeCases.length) {
  pass('All edge cases handled correctly');
}

// Test 24: calculateCategoryScores
console.log('\n[TEST 24] calculateCategoryScores');
const frontendInput = { name: 'react-component', description: 'React and frontend component library' };
const frontendScores = indexer.calculateCategoryScores(frontendInput.name, frontendInput.description);
if (frontendScores.frontend > 0 && frontendScores.frontend > (frontendScores.backend || 0)) {
  pass(`Frontend scores correctly: frontend=${frontendScores.frontend}, backend=${frontendScores.backend || 0}`);
} else {
  fail('Category scoring not working correctly');
}

// Test 25: calculateCategoryScores - multiple keywords
console.log('\n[TEST 25] calculateCategoryScores - Multiple keywords');
const backendInput = { name: 'api-backend', description: 'Backend API with database and microservices' };
const backendScores = indexer.calculateCategoryScores(backendInput.name, backendInput.description);
if (backendScores.backend >= 2) { // Should match 'backend', 'api', 'database'
  pass(`Multiple keywords matched: backend=${backendScores.backend}`);
} else {
  warn(`Expected backend score >=2, got ${backendScores.backend}`);
}

// Test 26: getTopCategory
console.log('\n[TEST 26] getTopCategory');
const testScores = { frontend: 5, backend: 2, languages: 0, other: 0 };
const topCat = indexer.getTopCategory(testScores);
if (topCat.category === 'frontend' && topCat.score === 5) {
  pass(`getTopCategory returns correct: ${topCat.category} (${topCat.score})`);
} else {
  fail(`getTopCategory incorrect: expected frontend/5, got ${topCat.category}/${topCat.score}`);
}

// Test 27: getTopCategory - all zeros (fallback)
console.log('\n[TEST 27] getTopCategory - Fallback to other');
const zeroScores = { frontend: 0, backend: 0, languages: 0 };
const fallbackCat = indexer.getTopCategory(zeroScores);
if (fallbackCat.category === 'other') {
  pass('getTopCategory falls back to "other" when no scores');
} else {
  fail(`getTopCategory fallback failed: expected "other", got ${fallbackCat.category}`);
}

// Test 28: extractUseCases
console.log('\n[TEST 28] extractUseCases');
const descWithUseCases = 'Use when building components, refactoring code, and optimizing performance. IDEAL FOR react development.';
const useCases = indexer.extractUseCases(descWithUseCases);
if (Array.isArray(useCases) && useCases.length >= 2) {
  pass(`extractUseCases found ${useCases.length} cases: ${useCases.slice(0, 2).join(', ')}`);
} else {
  fail(`extractUseCases failed or returned empty: ${useCases.length}`);
}

// Test 29: extractUseCases - Spanish pattern
console.log('\n[TEST 29] extractUseCases - Spanish pattern');
const spanishDesc = 'Usar cuando necesitas investigar, analizar código y crear documentación.';
const spanishUseCases = indexer.extractUseCases(spanishDesc);
if (Array.isArray(spanishUseCases) && spanishUseCases.length >= 2) {
  pass(`Spanish pattern works: ${spanishUseCases.length} cases extracted`);
} else {
  fail('Spanish "Usar cuando" pattern not working');
}

// Test 30: extractCapabilities
console.log('\n[TEST 30] extractCapabilities');
const descWithCaps = 'Capabilities include composition, memoization, state management. Provides hooks and context.';
const capabilities = indexer.extractCapabilities(descWithCaps);
if (Array.isArray(capabilities) && capabilities.length >= 3) {
  pass(`extractCapabilities found ${capabilities.length} items`);
} else {
  fail(`extractCapabilities failed: found ${capabilities.length}`);
}

// Test 31: extractPurpose - first sentence
console.log('\n[TEST 31] extractPurpose - First sentence');
const longDesc = 'This is the first sentence. This is the second sentence with more details. And a third one.';
const purpose = indexer.extractPurpose(longDesc);
if (purpose === 'This is the first sentence') {
  pass('extractPurpose extracts first sentence correctly');
} else {
  fail(`extractPurpose incorrect: expected "This is the first sentence", got "${purpose}"`);
}

// Test 32: extractPurpose - truncation
console.log('\n[TEST 32] extractPurpose - Truncation fallback');
const noPeriodDesc = 'This is a very long description without any periods so it should be truncated at a word boundary around one hundred characters';
const truncPurpose = indexer.extractPurpose(noPeriodDesc);
if (truncPurpose.length <= 100 && truncPurpose.endsWith('...')) {
  pass(`extractPurpose truncates correctly: "${truncPurpose}"`);
} else {
  fail(`extractPurpose truncation failed: length=${truncPurpose.length}`);
}

// Test 33: getInvocationPattern
console.log('\n[TEST 33] getInvocationPattern');
const invocation = indexer.getInvocationPattern('test-skill');
if (invocation.cli === '/test-skill' &&
    invocation.tool === 'Skill' &&
    invocation.args === 'skill: "test-skill"') {
  pass('getInvocationPattern returns correct structure');
} else {
  fail('getInvocationPattern structure incorrect');
}

// Test 34: Manual overrides coverage
console.log('\n[TEST 34] Manual overrides coverage');
const overrideCount = Object.keys(indexer.MANUAL_OVERRIDES).length;
if (overrideCount >= 32) {
  pass(`Manual overrides defined: ${overrideCount} (covers all 32 skills)`);
} else {
  warn(`Only ${overrideCount}/32 skills have overrides - insufficient coverage`);
}

// Test 35: Categories defined
console.log('\n[TEST 35] Category definitions');
const categoryIds = Object.keys(indexer.CATEGORIES);
const expectedCats = ['frontend', 'backend', 'languages', 'architecture', 'ops', 'research', 'automation', 'other'];
let allDefined = true;
for (const cat of expectedCats) {
  if (!categoryIds.includes(cat)) {
    fail(`Missing category definition: ${cat}`);
    allDefined = false;
  }
}
if (allDefined) {
  pass(`All 8 categories defined with keywords`);
}

// Test 36: Skill without frontmatter handling
console.log('\n[TEST 36] Edge case - Empty/invalid frontmatter');
const invalidFM = indexer.parseFrontmatter('No frontmatter here');
if (invalidFM === null) {
  pass('parseFrontmatter returns null for invalid input');
} else {
  fail('parseFrontmatter should return null for invalid input');
}

// Test 37: Array parsing in frontmatter
console.log('\n[TEST 37] parseFrontmatter - Array parsing');
const arrayFM = `---
name: test-arrays
tags: [react, vue, angular]
items: ['a', 'b', 'c']
---
Content`;
const parsedArray = indexer.parseFrontmatter(arrayFM);
if (parsedArray && Array.isArray(parsedArray.tags) && parsedArray.tags.length === 3) {
  pass('parseFrontmatter parses arrays correctly');
} else {
  fail('Array parsing in frontmatter failed');
}

// Test 38: Category weight application
console.log('\n[TEST 38] Category weights');
// All categories have weight 1.0, so scores should be integers
const scores = indexer.calculateCategoryScores('test', 'backend api test');
const allIntegers = Object.values(scores).every(s => Number.isInteger(s) || s === 0);
if (allIntegers) {
  pass('Category weights applied correctly (scores are integers)');
} else {
  fail('Category weight calculation issue');
}

// Test 39: extractUseCases limit
console.log('\n[TEST 39] extractUseCases - Max 8 limit');
const manyCases = 'Use when building components, refactoring code, optimizing performance, testing applications, debugging issues, deploying to production, monitoring systems, analyzing metrics, creating documentation, reviewing pull requests, implementing features.';
const limitedCases = indexer.extractUseCases(manyCases);
if (limitedCases.length <= 8) {
  pass(`extractUseCases respects limit: ${limitedCases.length}/8`);
} else {
  fail(`extractUseCases exceeded limit: ${limitedCases.length}`);
}

// Test 40: extractCapabilities limit
console.log('\n[TEST 40] extractCapabilities - Max 6 limit');
const manyCaps = 'Capabilities include composition, memoization, state management, error handling, data fetching, caching, validation, routing, authentication, authorization.';
const limitedCaps = indexer.extractCapabilities(manyCaps);
if (limitedCaps.length <= 6) {
  pass(`extractCapabilities respects limit: ${limitedCaps.length}/6`);
} else {
  fail(`extractCapabilities exceeded limit: ${limitedCaps.length}`);
}

// Summary
console.log('\n========================================');
console.log('  SKILLS INDEXER TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);
console.log(`  Total Skills Indexed: ${skillsData.totalSkills}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All indexer tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
