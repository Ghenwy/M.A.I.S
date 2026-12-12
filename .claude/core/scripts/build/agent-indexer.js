#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * agent-indexer.js - builds .claude/core/index/agents.json from .claude/agents/*.md
 *
 * Every field comes from the agent file itself (frontmatter) or from its name.
 * There is no hierarchy: agents are dispatched from the main conversation.
 *
 * Usage: node .claude/core/scripts/build/agent-indexer.js
 */

const fs = require('fs');
const path = require('path');
const { parseFrontmatter } = require('../shared/frontmatter-parser');

const AGENTS_DIR = path.join(__dirname, '..', '..', '..', 'agents');
const OUTPUT_FILE = path.join(__dirname, '..', '..', 'index', 'agents.json');
const INDEX_VERSION = '4.0.0';
const NAME_PREFIX = 'mais_';
const SKILL_SCOPED_PREFIX = 'mais_rag_';
const WRITE_TOOLS = ['Edit', 'Write', 'NotebookEdit'];

function toList(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value !== 'string') return [];
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

function domainOf(name) {
  if (name.startsWith(SKILL_SCOPED_PREFIX)) return 'rag';
  if (name.startsWith(NAME_PREFIX)) return name.slice(NAME_PREFIX.length);
  return name;
}

function tierOf(name) {
  return name.startsWith(SKILL_SCOPED_PREFIX) ? 'skill-scoped' : 'specialist';
}

function isReadOnly(tools, disallowedTools) {
  const inheritsAll = tools.length === 0;
  const blocked = new Set(disallowedTools);
  const candidates = inheritsAll ? WRITE_TOOLS : tools.filter((tool) => WRITE_TOOLS.includes(tool));
  return candidates.every((tool) => blocked.has(tool));
}

function buildEntry(frontmatter) {
  const name = frontmatter.name;
  const tools = toList(frontmatter.tools);
  const disallowedTools = toList(frontmatter.disallowedTools);
  return {
    name,
    description: frontmatter.description || '',
    tier: tierOf(name),
    domain: domainOf(name),
    model: frontmatter.model || 'inherit',
    tools,
    disallowedTools,
    readOnly: isReadOnly(tools, disallowedTools),
    invocation: {
      tool: 'Agent',
      syntax: `Agent(subagent_type: "${name}", prompt: "<task, files in scope, what to return>")`
    }
  };
}

function readAgents() {
  const files = fs.readdirSync(AGENTS_DIR).filter((file) => file.endsWith('.md') && !file.endsWith('.backup.md'));
  const agents = [];
  for (const file of files) {
    const content = fs.readFileSync(path.join(AGENTS_DIR, file), 'utf-8');
    const parsed = parseFrontmatter(content);
    const frontmatter = parsed.frontmatter;
    if (!frontmatter || !frontmatter.name) continue;
    agents.push(buildEntry(frontmatter));
  }
  agents.sort((left, right) => left.name.localeCompare(right.name));
  return agents;
}

function countBy(agents, key) {
  const counts = {};
  for (const agent of agents) counts[agent[key]] = (counts[agent[key]] || 0) + 1;
  return counts;
}

function indexAgents() {
  const agents = readAgents();
  const output = {
    generated: new Date().toISOString(),
    version: INDEX_VERSION,
    totalAgents: agents.length,
    summary: {
      byTier: countBy(agents, 'tier'),
      byDomain: countBy(agents, 'domain'),
      readOnly: agents.filter((agent) => agent.readOnly).length
    },
    agents
  };
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2) + '\n');
  return output;
}

if (require.main === module) {
  const result = indexAgents();
  process.stderr.write(`agents.json: ${result.totalAgents} agents\n`);
}

module.exports = { indexAgents, buildEntry, domainOf, tierOf, isReadOnly };
