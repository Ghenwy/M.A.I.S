#!/usr/bin/env node
/**
 * MAIS+ Framework Skills Indexer v2.0
 * Writes .claude/core/index/skills.json: one entry per .claude/skills/<dir>/SKILL.md with what
 * its frontmatter declares (name, description, argument hint, whether the model may invoke it).
 * The output is a pure function of the skill files: no timestamp, no inferred fields.
 *
 * Usage: node skills-indexer.js [--output=<file>]
 * Stdout: { output, totalSkills, skipped } | diagnostics on stderr.
 */

const fs = require('fs');
const path = require('path');

const { getProjectRoot } = require(path.join(__dirname, '../shared/project-root'));
const _root = getProjectRoot();
const SKILLS_DIR = path.join(_root, '.claude', 'skills');
const DEFAULT_OUTPUT_FILE = path.join(_root, '.claude', 'core', 'index', 'skills.json');
const OUTPUT_FLAG = '--output=';
const VERSION = '2.0.0';

/**
 * Parse frontmatter from markdown (multiline-aware)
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
 * Build the index entry of one skill from its frontmatter.
 * @param {object} frontmatter Parsed frontmatter with at least `name`.
 * @returns {{name: string, description: string, argumentHint: string|null, modelInvocable: boolean, invocation: object}}
 */
function buildSkillEntry(frontmatter) {
  const name = frontmatter.name;
  const disableFlag = String(frontmatter['disable-model-invocation'] || '').toLowerCase();
  return {
    name: name,
    description: frontmatter.description || '',
    argumentHint: frontmatter['argument-hint'] || null,
    modelInvocable: disableFlag !== 'true',
    invocation: getInvocationPattern(name)
  };
}

/**
 * Read every skill directory and return its entries plus the directories skipped.
 * @param {string} skillsDir Absolute path of the skills directory.
 * @returns {{skills: object[], skipped: Array<{dir: string, reason: string}>}}
 */
function readSkills(skillsDir) {
  const skills = [];
  const skipped = [];
  const dirents = fs.readdirSync(skillsDir, { withFileTypes: true });
  const skillDirs = dirents.filter(dirent => dirent.isDirectory());

  for (const dirent of skillDirs) {
    const skillFile = path.join(skillsDir, dirent.name, 'SKILL.md');
    if (!fs.existsSync(skillFile)) {
      skipped.push({ dir: dirent.name, reason: 'NO_SKILL_MD' });
      continue;
    }
    const content = fs.readFileSync(skillFile, 'utf-8');
    const frontmatter = parseFrontmatter(content);
    if (!frontmatter || !frontmatter.name) {
      skipped.push({ dir: dirent.name, reason: 'NO_FRONTMATTER_NAME' });
      continue;
    }
    const entry = buildSkillEntry(frontmatter);
    skills.push(entry);
  }

  skills.sort((a, b) => a.name.localeCompare(b.name));
  return { skills: skills, skipped: skipped };
}

/**
 * Main indexing function
 * @param {string[]} [cliArgs] CLI arguments; only --output=<file> is read.
 * @param {string} [skillsDir] Skills directory; defaults to the repository's.
 * @returns {{version: string, totalSkills: number, skills: object[]}}
 */
function indexSkills(cliArgs = [], skillsDir = SKILLS_DIR) {
  const result = readSkills(skillsDir);
  const output = {
    version: VERSION,
    totalSkills: result.skills.length,
    skills: result.skills
  };

  const outputFile = resolveOutputFile(cliArgs);
  const outputJson = JSON.stringify(output, null, 2);
  fs.writeFileSync(outputFile, outputJson + '\n');

  for (const entry of result.skipped) {
    process.stderr.write(`[WARN] skipped ${entry.dir}: ${entry.reason}\n`);
  }
  const report = { output: outputFile, totalSkills: output.totalSkills, skipped: result.skipped };
  process.stdout.write(JSON.stringify(report) + '\n');
  return output;
}

if (require.main === module) {
  const cliArgs = process.argv.slice(2);
  indexSkills(cliArgs);
}

module.exports = {
  parseFrontmatter,
  getInvocationPattern,
  buildSkillEntry,
  readSkills,
  indexSkills
};
