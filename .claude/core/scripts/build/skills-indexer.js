#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Framework Skills Indexer v1.0
 * Generates skills.json index with category detection and extraction
 *
 * Output: .claude/core/index/skills.json
 */

const fs = require('fs');
const path = require('path');

// Configuration
const { getProjectRoot } = require(path.join(__dirname, '../shared/project-root'));
const _root = getProjectRoot();
const SKILLS_DIR = path.join(_root, '.claude', 'skills');
const DEFAULT_OUTPUT_FILE = path.join(_root, '.claude', 'core', 'index', 'skills.json');
const OUTPUT_FLAG = '--output=';
const VERSION = '1.0.0';

// Category definitions with keyword matching
const CATEGORIES = {
  frontend: {
    id: 'frontend',
    name: 'Frontend',
    description: 'React, Vue, Angular, CSS, Tailwind, component patterns',
    keywords: ['react', 'next.js', 'vue', 'angular', 'frontend', 'component', 'css', 'tailwind', 'shadcn', 'design system', 'html', 'slides', 'ui', 'a11y', 'accessibility'],
    weight: 1.0
  },
  backend: {
    id: 'backend',
    name: 'Backend',
    description: 'API, database, security, microservices, architecture',
    keywords: ['backend', 'api', 'database', 'microservice', 'security', 'owasp', 'oauth', 'jwt', 'migration', 'controller', 'service layer'],
    weight: 1.0
  },
  languages: {
    id: 'languages',
    name: 'Languages',
    description: 'TypeScript, Python, Java, JavaScript, language-specific patterns',
    keywords: ['typescript', 'python', 'java', 'javascript', 'node.js', 'js', 'ts', 'spring boot', 'language', 'programming'],
    weight: 1.0
  },
  architecture: {
    id: 'architecture',
    name: 'Architecture & Design',
    description: 'System design, architecture assessment, ADRs, technical decisions',
    keywords: ['architecture', 'architect', 'design system', 'adr', 'system design', 'technical decision', 'solution architect', 'debt'],
    weight: 1.0
  },
  ops: {
    id: 'ops',
    name: 'Ops',
    description: 'SRE, observability, monitoring, testing, deployment',
    keywords: ['sre', 'observability', 'monitoring', 'playwright', 'e2e', 'testing', 'ops', 'reliability', 'incident', 'runbook', 'automation'],
    weight: 1.0
  },
  research: {
    id: 'research',
    name: 'Research & Planning',
    description: 'Deep research, ideation, planning, brainstorming',
    keywords: ['research', 'deep research', 'brainstorming', 'ideation', 'planning', 'game-changing', 'investigate', 'synthesize'],
    weight: 1.0
  },
  automation: {
    id: 'automation',
    name: 'Automation & Tooling',
    description: 'Git, changelog, dispatching, code analysis, quality tools',
    keywords: ['git', 'changelog', 'dispatch', 'parallel', 'agent', 'code analysis', 'quality', 'security tools', 'dashboard', 'context', 'enhance', 'learn', 'sync'],
    weight: 1.0
  },
  other: {
    id: 'other',
    name: 'Other',
    description: 'Mobile, frameworks, specialized tools',
    keywords: ['astro', 'mobile', 'pwa', 'framework', 'specialized'],
    weight: 1.0
  }
};

// Manual overrides for skills that need explicit categorization
const MANUAL_OVERRIDES = {
  'mais-frontend-design-patterns': { primary: 'frontend', secondary: null },
  'mais-shadcn-compact': { primary: 'frontend', secondary: null },
  'mais-tailwind-complete': { primary: 'frontend', secondary: null },
  'mais-frontend-slides': { primary: 'frontend', secondary: null },
  'mais-backend-mastery': { primary: 'backend', secondary: null },
  'senior-backend': { primary: 'backend', secondary: null },
  'mais-typescript': { primary: 'languages', secondary: null },
  'mais-python': { primary: 'languages', secondary: null },
  'mais-java': { primary: 'languages', secondary: null },
  'mais-js': { primary: 'languages', secondary: null },
  'senior-architect': { primary: 'architecture', secondary: null },
  'mais-design-system-intelligence': { primary: 'architecture', secondary: 'frontend' },
  'mais-docs': { primary: 'automation', secondary: null },
  'mais-telegram': { primary: 'automation', secondary: null },
  'mais_token_audit': { primary: 'automation', secondary: null },
  'mais_analyst_debug': { primary: 'architecture', secondary: null },
  'mais_fixer': { primary: 'automation', secondary: null },
  'mais_prd_gen': { primary: 'architecture', secondary: null },
  'mais_plan_creator': { primary: 'architecture', secondary: null },
  'mais_plan_creator_atdd': { primary: 'architecture', secondary: null },
  'mais_executor': { primary: 'automation', secondary: null },
  'mais_dev_team': { primary: 'automation', secondary: null },
  'mais-ui-a11y-tools': { primary: 'architecture', secondary: 'frontend' },
  'mais-ops-reliability': { primary: 'ops', secondary: null },
  'mais-ops-tools': { primary: 'ops', secondary: null },
  'mais-playwright': { primary: 'ops', secondary: null },
  'mais-council': { primary: 'automation', secondary: null },
  'mais-deepresearch': { primary: 'research', secondary: null },
  'mais-deepresearchmicro': { primary: 'research', secondary: null },
  'mais-game-changing-features': { primary: 'research', secondary: null },
  'mais-brainstorming': { primary: 'research', secondary: null },
  'mais-planning-tools': { primary: 'research', secondary: null },
  'mais-dispatching-parallel-agents': { primary: 'automation', secondary: null },
  'changelog': { primary: 'automation', secondary: null },
  'mais-git-sync': { primary: 'automation', secondary: null },
  'mais-github-actions': { primary: 'automation', secondary: null },
  'mais-enhance': { primary: 'automation', secondary: null },
  'mais-learn': { primary: 'automation', secondary: null },
  'mais-code-analysis': { primary: 'automation', secondary: null },
  'mais-cleancode-enforcement': { primary: 'automation', secondary: 'architecture' },
  'mais-quality-tools': { primary: 'automation', secondary: null },
  'mais-security-tools': { primary: 'automation', secondary: null },
  'mais-dashboard': { primary: 'automation', secondary: null },
  'mais-context': { primary: 'automation', secondary: null },
  'mais-skill-creator': { primary: 'automation', secondary: null },
  'mais-astro': { primary: 'other', secondary: 'frontend' },
  'senior-frontend': { primary: 'other', secondary: 'frontend' }
};

/**
 * @owner mais_tech_one
 * Parse frontmatter from markdown (multiline-aware)
 * Reused from agent-indexer.js
 */
function parseFrontmatter(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;

  const frontmatter = {};
  const lines = match[1].split('\n');
  let currentKey = null;
  let currentValue = '';
  let inMultilineString = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (inMultilineString) {
      if (line.includes('"') && !line.endsWith('\\')) {
        currentValue += ' ' + line.trim();
        frontmatter[currentKey] = currentValue.replace(/^"|"$/g, '').replace(/\s+/g, ' ');
        inMultilineString = false;
        currentKey = null;
        currentValue = '';
      } else {
        currentValue += ' ' + line.trim();
      }
      continue;
    }

    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;

    const key = line.slice(0, colonIndex).trim();
    let value = line.slice(colonIndex + 1).trim();

    if (value.startsWith('[') && value.endsWith(']')) {
      frontmatter[key] = value.slice(1, -1).split(',').map(s => s.trim().replace(/['"]/g, ''));
    }
    else if (value.startsWith('"')) {
      if (value.endsWith('"') && value.length > 1) {
        frontmatter[key] = value.slice(1, -1);
      } else {
        inMultilineString = true;
        currentKey = key;
        currentValue = value;
      }
    }
    else if (value.startsWith("'") && value.endsWith("'")) {
      frontmatter[key] = value.slice(1, -1);
    }
    else {
      frontmatter[key] = value;
    }
  }

  return frontmatter;
}

/**
 * @owner mais_tech_one
 * Calculate category scores based on keyword matching
 */
function calculateCategoryScores(name, description) {
  const scores = {};
  const textLower = ((name || '') + ' ' + (description || '')).toLowerCase();

  for (const [catId, config] of Object.entries(CATEGORIES)) {
    let score = 0;

    for (const keyword of config.keywords) {
      const regex = new RegExp(keyword.toLowerCase(), 'gi');
      const matches = (textLower.match(regex) || []).length;
      score += matches;
    }

    scores[catId] = Math.round(score * config.weight * 10) / 10;
  }

  return scores;
}

/**
 * @owner mais_tech_one
 * Get top category for a skill
 */
function getTopCategory(scores) {
  const entries = Object.entries(scores)
    .filter(([_, score]) => score > 0)
    .sort((a, b) => b[1] - a[1]);

  return entries.length > 0
    ? { category: entries[0][0], score: entries[0][1] }
    : { category: 'other', score: 0 };
}

/**
 * @owner mais_tech_one
 * Extract use cases from description
 */
function extractUseCases(description) {
  const useCases = [];

  // Patterns to match
  const patterns = [
    /Use when[:\s]+([^.]*)/i,
    /Usar cuando[:\s]+([^.]*)/i,
    /IDEAL FOR[:\s]+([^.]*)/i,
    /Typical cases[:\s]+([^.]*)/i
  ];

  for (const pattern of patterns) {
    const match = description.match(pattern);
    if (match) {
      const items = match[1]
        .split(/,|\band\b/i)
        .map(s => s.trim())
        .filter(s => s.length > 3 && s.length < 100);
      useCases.push(...items);
    }
  }

  // Remove duplicates and limit
  return [...new Set(useCases)].slice(0, 8);
}

/**
 * @owner mais_tech_one
 * Extract capabilities from description
 */
function extractCapabilities(description) {
  const capabilities = [];

  // Patterns to match
  const patterns = [
    /Capabilities include[:\s]+([^\n]*)/i,
    /Features[:\s]+([^\n]*)/i,
    /Provides[:\s]+([^\n]*)/i
  ];

  for (const pattern of patterns) {
    const match = description.match(pattern);
    if (match) {
      const items = match[1]
        .split(/,|\band\b/i)
        .map(s => s.trim())
        .filter(s => s.length > 2 && s.length < 80);
      capabilities.push(...items);
    }
  }

  return [...new Set(capabilities)].slice(0, 6);
}

/**
 * @owner mais_tech_one
 * Extract purpose from description
 */
function extractPurpose(description) {
  // Get first sentence or first 100 chars
  const firstSentence = description.match(/^([^.]*)\./);
  if (firstSentence && firstSentence[1].length < 150) {
    return firstSentence[1].trim();
  }

  // Fallback: truncate at word boundary
  const truncated = description.slice(0, 100);
  const lastSpace = truncated.lastIndexOf(' ');
  return truncated.slice(0, lastSpace).trim() + '...';
}

/**
 * @owner mais_tech_one
 * Get invocation pattern for a skill
 */
function getInvocationPattern(name) {
  return {
    cli: `/${name}`,
    tool: 'Skill',
    args: `skill: "${name}"`
  };
}

/**
 * --output=<file> lets tests run the indexer without rewriting the tracked index.
 * @param {string[]} cliArgs CLI arguments (without node and script path).
 * @returns {string} Absolute path of the file to write.
 */
function resolveOutputFile(cliArgs) {
  const outputArg = cliArgs.find(arg => arg.startsWith(OUTPUT_FLAG));
  if (!outputArg) {
    return DEFAULT_OUTPUT_FILE;
  }
  const outputValue = outputArg.slice(OUTPUT_FLAG.length);
  return path.resolve(outputValue);
}

/**
 * @owner mais_tech_one
 * Main indexing function
 * @param {string[]} [cliArgs] CLI arguments; only --output=<file> is read.
 */
function indexSkills(cliArgs = []) {
  console.log('MAIS+ Skills Indexer v1.0');
  console.log('=========================');

  const skills = [];

  // Read skill directories
  const skillDirs = fs.readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory())
    .map(dirent => dirent.name);

  console.log(`Found ${skillDirs.length} skill directories`);

  for (const dirName of skillDirs) {
    const skillPath = path.join(SKILLS_DIR, dirName);

    // Try multiple file name variations
    const possibleFiles = [
      path.join(skillPath, 'SKILL.md'),
      path.join(skillPath, 'skill.md'),
      path.join(SKILLS_DIR, `${dirName}.md`)  // Handle flat structure like mais-dashboard.md
    ];

    let content = null;
    let sourceFile = null;

    for (const filePath of possibleFiles) {
      if (fs.existsSync(filePath)) {
        content = fs.readFileSync(filePath, 'utf-8');
        sourceFile = filePath;
        break;
      }
    }

    if (!content) {
      console.log(`Skipping ${dirName}: No SKILL.md found`);
      continue;
    }

    const frontmatter = parseFrontmatter(content);

    if (!frontmatter || !frontmatter.name) {
      console.log(`Skipping ${dirName}: No valid frontmatter`);
      continue;
    }

    const name = frontmatter.name;
    const description = frontmatter.description || '';

    // Determine category (manual override first, then auto-detect)
    let category, secondaryCategory;
    const override = MANUAL_OVERRIDES[name];

    if (override) {
      category = override.primary;
      secondaryCategory = override.secondary;
      console.log(`  [override] ${name}: ${category}${secondaryCategory ? ', ' + secondaryCategory : ''}`);
    } else {
      const scores = calculateCategoryScores(name, description);
      const top = getTopCategory(scores);
      category = top.category;
      secondaryCategory = null;
      console.log(`  [auto] ${name}: ${category} (${top.score})`);
    }

    // Extract components
    const useCases = extractUseCases(description);
    const capabilities = extractCapabilities(description);
    const purpose = extractPurpose(description);

    const skillEntry = {
      name: name,
      category: category,
      secondaryCategory: secondaryCategory,
      description: description.slice(0, 400) + (description.length > 400 ? '...' : ''),
      purpose: purpose,
      useCases: useCases,
      capabilities: capabilities,
      invocation: getInvocationPattern(name)
    };

    skills.push(skillEntry);
  }

  // Sort by category, then by name
  const categoryOrder = ['frontend', 'backend', 'languages', 'architecture', 'ops', 'research', 'automation', 'other'];
  skills.sort((a, b) => {
    const catDiff = categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category);
    if (catDiff !== 0) return catDiff;
    return a.name.localeCompare(b.name);
  });

  // Build output
  const output = {
    generated: new Date().toISOString(),
    version: VERSION,
    totalSkills: skills.length,
    summary: {
      byCategory: {}
    },
    categories: categoryOrder.map(id => ({
      ...CATEGORIES[id],
      count: skills.filter(s => s.category === id).length
    })),
    skills: skills
  };

  // Count by category
  for (const skill of skills) {
    output.summary.byCategory[skill.category] = (output.summary.byCategory[skill.category] || 0) + 1;
  }

  // Write output
  const outputFile = resolveOutputFile(cliArgs);
  const outputJson = JSON.stringify(output, null, 2);
  fs.writeFileSync(outputFile, outputJson);
  console.log(`\nGenerated: ${outputFile}`);
  console.log(`Total: ${skills.length} skills`);

  // Print category summary
  console.log('\nCategory Summary:');
  for (const [cat, count] of Object.entries(output.summary.byCategory)) {
    console.log(`  ${cat}: ${count}`);
  }

  // Print diagnostics
  const withSecondary = skills.filter(s => s.secondaryCategory).length;
  const avgUseCases = skills.length > 0 ? Math.round(skills.reduce((sum, s) => sum + s.useCases.length, 0) / skills.length) : 0;
  const avgCapabilities = skills.length > 0 ? Math.round(skills.reduce((sum, s) => sum + s.capabilities.length, 0) / skills.length) : 0;
  const missingUseCases = skills.filter(s => s.useCases.length === 0).length;
  const missingCapabilities = skills.filter(s => s.capabilities.length === 0).length;

  console.log('\nDiagnostics:');
  console.log(`  Skills with secondary category: ${withSecondary}`);
  console.log(`  Average use cases per skill: ${avgUseCases}`);
  console.log(`  Average capabilities per skill: ${avgCapabilities}`);
  console.log(`  Skills without use cases: ${missingUseCases}`);
  console.log(`  Skills without capabilities: ${missingCapabilities}`);

  return output;
}

// Execute if called directly (not required as module)
if (require.main === module) {
  const cliArgs = process.argv.slice(2);
  indexSkills(cliArgs);
}

// Export functions for unit testing
module.exports = {
  parseFrontmatter,
  calculateCategoryScores,
  getTopCategory,
  extractUseCases,
  extractCapabilities,
  extractPurpose,
  getInvocationPattern,
  indexSkills,
  CATEGORIES,
  MANUAL_OVERRIDES
};
