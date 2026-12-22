#!/usr/bin/env node
'use strict';
/**
 * context-weight.js
 *
 * Measures what the framework itself costs in context: the CLAUDE.md files and
 * rules loaded at start, the skill and command descriptions that are always listed, the size of each skill, command and agent
 * when it is loaded, and the agents that preload skills.
 *
 * Read-only. Prints one JSON document on stdout.
 *
 * Usage: node .claude/skills/mais_token_audit/scripts/context-weight.js [--root <dir>] [--top <n>]
 *
 * Token figures are an estimate: characters / 4.
 */

const fs = require('fs');
const path = require('path');

const CHARS_PER_TOKEN = 4;
const DEFAULT_TOP = 5;
const INDEX_FILES = ['CLAUDE.md', 'README.md'];

function estimateTokens(text) {
  return Math.round(text.length / CHARS_PER_TOKEN);
}

function stripQuotes(value) {
  const trimmed = value.trim();
  const first = trimmed.charAt(0);
  const last = trimmed.charAt(trimmed.length - 1);
  const quoted = (first === '"' && last === '"') || (first === "'" && last === "'");
  return quoted ? trimmed.slice(1, -1) : trimmed;
}

/**
 * Reads the top-level scalar fields of a YAML frontmatter block.
 * Nested blocks and lists are reported as present with an empty value.
 */
function readFrontmatter(content) {
  const fields = {};
  if (!content.startsWith('---')) return fields;

  const closing = content.indexOf('\n---', 3);
  if (closing === -1) return fields;

  const block = content.slice(3, closing);
  const lines = block.split('\n');
  for (const line of lines) {
    const match = line.match(/^([A-Za-z_][\w-]*):(.*)$/);
    if (!match) continue;
    fields[match[1]] = stripQuotes(match[2]);
  }
  return fields;
}

function isTrue(value) {
  const normalized = String(value || '').toLowerCase();
  return ['true', 'yes', 'on', '1'].includes(normalized);
}

function describeFile(filePath, name) {
  const content = fs.readFileSync(filePath, 'utf8');
  const frontmatter = readFrontmatter(content);
  const description = frontmatter.description || '';
  const hidden = isTrue(frontmatter['disable-model-invocation']);
  return {
    name,
    declared_name: frontmatter.name || '',
    tokens: estimateTokens(content),
    description_chars: description.length,
    listed: !hidden,
    preloads_skills: Object.prototype.hasOwnProperty.call(frontmatter, 'skills')
  };
}

function listSkills(root) {
  const skillsDir = path.join(root, '.claude', 'skills');
  if (!fs.existsSync(skillsDir)) return [];

  const entries = fs.readdirSync(skillsDir, { withFileTypes: true });
  const skills = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const skillFile = path.join(skillsDir, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillFile)) continue;
    skills.push(describeFile(skillFile, entry.name));
  }
  return skills;
}

function listMarkdown(root, folder) {
  const dir = path.join(root, '.claude', folder);
  if (!fs.existsSync(dir)) return [];

  const names = fs.readdirSync(dir);
  const items = [];
  for (const fileName of names) {
    if (!fileName.endsWith('.md')) continue;
    if (INDEX_FILES.includes(fileName)) continue;
    const filePath = path.join(dir, fileName);
    const name = fileName.slice(0, -3);
    items.push(describeFile(filePath, name));
  }
  return items;
}

function listRuleFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true, recursive: true });
  const markdown = entries.filter(entry => entry.isFile() && entry.name.endsWith('.md'));
  return markdown.map(entry => path.join(entry.parentPath, entry.name)).sort();
}

/**
 * Files Claude Code loads whole when a session starts: both project CLAUDE.md
 * files and every rule. A rule with `paths` in its frontmatter waits until a
 * matching file is read, so it is reported apart.
 */
function measureMemoryFiles(root, top) {
  const claudeFiles = [path.join(root, 'CLAUDE.md'), path.join(root, '.claude', 'CLAUDE.md')];
  const ruleFiles = listRuleFiles(path.join(root, '.claude', 'rules'));
  const present = [...claudeFiles, ...ruleFiles].filter(filePath => fs.existsSync(filePath));
  const files = present.map(filePath => {
    const content = fs.readFileSync(filePath, 'utf8');
    const frontmatter = readFrontmatter(content);
    const relative = path.relative(root, filePath);
    return {
      name: relative.split(path.sep).join('/'),
      tokens: estimateTokens(content),
      on_demand: Object.prototype.hasOwnProperty.call(frontmatter, 'paths')
    };
  });
  const atStart = files.filter(file => !file.on_demand);
  const onDemand = files.filter(file => file.on_demand);
  return {
    count: atStart.length,
    tokens: sum(atStart, 'tokens'),
    heaviest: heaviest(atStart, 'tokens', top),
    on_demand_count: onDemand.length,
    on_demand_tokens: sum(onDemand, 'tokens')
  };
}

function sum(items, field) {
  return items.reduce((total, item) => total + item[field], 0);
}

function heaviest(items, field, top) {
  const sorted = items.slice().sort((a, b) => b[field] - a[field]);
  const picked = sorted.slice(0, top);
  return picked.map(item => ({ name: item.name, [field]: item[field] }));
}

function summarize(items, top) {
  const listed = items.filter(item => item.listed);
  return {
    count: items.length,
    listed_count: listed.length,
    listed_description_chars: sum(listed, 'description_chars'),
    total_tokens_if_all_loaded: sum(items, 'tokens'),
    heaviest: heaviest(items, 'tokens', top),
    longest_descriptions: heaviest(listed, 'description_chars', top)
  };
}

function measure(root, top) {
  const skills = listSkills(root);
  const commands = listMarkdown(root, 'commands');
  // Claude Code only loads an agent file that declares `name` in its frontmatter.
  // Supporting documents kept in the same folder are not agents and are not counted.
  const agentFiles = listMarkdown(root, 'agents');
  const agents = agentFiles.filter(file => file.declared_name !== '');
  const preloading = agents.filter(agent => agent.preloads_skills);

  const skillSummary = summarize(skills, top);
  const commandSummary = summarize(commands, top);
  const listedChars = skillSummary.listed_description_chars + commandSummary.listed_description_chars;

  return {
    root,
    estimate: 'tokens = characters / 4',
    always_in_context: {
      listed_description_chars: listedChars,
      listed_description_tokens: Math.round(listedChars / CHARS_PER_TOKEN),
      memory_files: measureMemoryFiles(root, top)
    },
    skills: skillSummary,
    commands: commandSummary,
    agents: {
      count: agents.length,
      total_tokens_if_all_loaded: sum(agents, 'tokens'),
      description_chars: sum(agents, 'description_chars'),
      heaviest: heaviest(agents, 'tokens', top),
      preloading_skills: preloading.map(agent => agent.name)
    }
  };
}

function parseArgs(argv) {
  const options = { root: process.cwd(), top: DEFAULT_TOP };
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === '--root') options.root = path.resolve(argv[++index]);
    else if (arg === '--top') options.top = Number(argv[++index]);
  }
  return options;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const validTop = Number.isInteger(options.top) && options.top > 0;
  if (!validTop) {
    const error = { error: 'INVALID_TOP', message: '--top must be a positive integer' };
    console.log(JSON.stringify(error, null, 2));
    process.exitCode = 1;
    return;
  }

  const result = measure(options.root, options.top);
  console.log(JSON.stringify(result, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { measure, readFrontmatter, estimateTokens };
