#!/usr/bin/env node
'use strict';
// @owner mais_tech_excell
// @module context-tree-generator
// @domain build

/**
 * context-tree-generator.js
 * MAIS+ Framework
 *
 * Generates hierarchical context tree from cascade CLAUDE.md files.
 * Output: .claude/core/context/context_tree.json
 *
 * Usage:
 *   node .claude/core/scripts/build/context-tree-generator.js
 *
 * Schema:
 * {
 *   version: "string",
 *   timestamp: "ISO8601",
 *   framework_version: "string",
 *   cascade: {
 *     agents: { count, path, description, hierarchy },
 *     commands: { count, path, description, list },
 *     skills: { count, path, description, categories },
 *     core: { count, path, description, utilities },
 *     templates: { count, path, description, structure },
 *     framework: { count, path, description, artifacts },
 *     memory: { count, path, description, files },
 *     rules: { count, path, description, modules }
 *   }
 * }
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = process.cwd();
const CASCADE_FILES = [
  { name: 'agents', path: '.claude/agents/CLAUDE.md' },
  { name: 'commands', path: '.claude/commands/CLAUDE.md' },
  { name: 'skills', path: '.claude/skills/CLAUDE.md' },
  { name: 'core', path: '.claude/core/CLAUDE.md' },
  { name: 'templates', path: '.claude/templates/CLAUDE.md' },
  { name: 'framework', path: '.claude/Framework/CLAUDE.md' },
  { name: 'memory', path: '.claude/Memory/CLAUDE.md' },
  { name: 'rules', path: '.claude/rules/rules.md' }
];

function extractFrameworkVersion(content) {
  const match = content.match(/MAIS\+\s+Framework\s+v([\d.]+)|\*MAIS\+\s+Framework\s+v([\d.]+)\*/);
  return match ? (match[1] || match[2]) : 'unknown';
}

function readAgentIndex() {
  const indexPath = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'agents.json');
  if (!fs.existsSync(indexPath)) {
    return [];
  }
  const raw = fs.readFileSync(indexPath, 'utf-8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed.agents) ? parsed.agents : [];
}

function extractAgentsData() {
  // Counts come from the generated index (agents.json), never from a literal.
  const agents = readAgentIndex();
  const specialists = agents.filter(agent => agent.tier === 'specialist');
  const skillScoped = agents.filter(agent => agent.tier === 'skill-scoped');

  return {
    count: agents.length,
    hierarchy: 'None: specialists are dispatched from the main conversation. See agents/CLAUDE.md',
    breakdown: `${specialists.length} specialists | ${skillScoped.length} skill-scoped`
  };
}

function extractCommandsData(content) {
  const tableMatch = content.match(/\|\s*Command\s*\|[^|]+\|[^|]+\|[\s\S]+?(?=\n\n|\n---)/);
  const countMatch = content.match(/##\s+Commands\s+\((\d+)\)/);

  return {
    count: countMatch ? parseInt(countMatch[1]) : 14,
    table: tableMatch ? tableMatch[0].trim() : 'See full command list in commands/CLAUDE.md'
  };
}

function extractSkillsData(content) {
  const categoriesMatch = content.match(/###\s+Categories[\s\S]+?(?=\n###|\n---|\n##)/);
  const countMatch = content.match(/Total\s+skills:\s+(\d+)/);

  return {
    count: countMatch ? parseInt(countMatch[1]) : 32,
    categories: categoriesMatch ? categoriesMatch[0].trim() : 'See skills index'
  };
}

function extractCoreData(content) {
  const utilsCountMatch = content.match(/##\s+Shared\s+Utilities\s+\((\d+)\)/);
  const scriptsMatch = content.match(/##\s+Directory\s+Structure[\s\S]+?(?=\n##|\n---)/);
  // The count comes from the heading of core/CLAUDE.md so it cannot drift from the docs.
  const sharedUtilities = utilsCountMatch ? Number(utilsCountMatch[1]) : null;

  return {
    shared_utilities: sharedUtilities,
    structure: scriptsMatch ? scriptsMatch[0].trim() : 'See core/CLAUDE.md'
  };
}

function extractTemplatesData(content) {
  const promptsMatch = content.match(/##\s+Prompts\s+Library[\s\S]+?(?=\n##|\n---)/);
  const structureMatch = content.match(/##\s+Directory\s+Structure[\s\S]+?(?=\n##|\n---)/);

  return {
    total_prompts: 187,
    domains: 'Generation (147) | Operational (37)',
    structure: structureMatch ? structureMatch[0].trim() : 'See templates/CLAUDE.md'
  };
}

function extractFrameworkData(content) {
  const inventarioMatch = content.match(/###\s+Inventario[\s\S]+?(?=\n###|\n---|\n##)/);
  const structureMatch = content.match(/##\s+Directory\s+Structure[\s\S]+?(?=\n##|\n---)/);

  return {
    temp_path: '.claude/Framework/temp/',
    inventario: inventarioMatch ? inventarioMatch[0].trim() : 'See Framework/CLAUDE.md',
    structure: structureMatch ? structureMatch[0].trim() : 'See Framework/CLAUDE.md'
  };
}

function extractMemoryData(content) {
  const filesMatch = content.match(/##\s+Memory\s+Files[\s\S]+?(?=\n##|\n---)/);

  return {
    files: ['frameworkMemory.json', 'maisMemory.json', 'agentMemory.json'],
    structure: filesMatch ? filesMatch[0].trim() : 'See Memory/CLAUDE.md'
  };
}

function extractRulesData(content) {
  const categoriesMatch = content.match(/##\s+Rule\s+Categories[\s\S]+?(?=\n---|\n\*MAIS)/);

  return {
    total_modules: 16,
    base_file: 'rules.md',
    structure: categoriesMatch ? categoriesMatch[0].trim() : 'See rules/README.md'
  };
}

function parseCascadeFile(filePath, componentName) {
  const fullPath = path.join(PROJECT_ROOT, filePath);

  if (!fs.existsSync(fullPath)) {
    return { error: `File not found: ${filePath}` };
  }

  const content = fs.readFileSync(fullPath, 'utf-8');
  const lines = content.split('\n');
  const firstHeading = lines.find(line => line.startsWith('#'));
  const description = firstHeading ? firstHeading.replace(/^#+\s*/, '').split(' -- ')[0] : componentName.toUpperCase();

  const data = {
    path: filePath,
    description: description,
    lines: lines.length,
    last_modified: fs.statSync(fullPath).mtime.toISOString()
  };

  switch (componentName) {
    case 'agents':
      return { ...data, ...extractAgentsData() };
    case 'commands':
      return { ...data, ...extractCommandsData(content) };
    case 'skills':
      return { ...data, ...extractSkillsData(content) };
    case 'core':
      return { ...data, ...extractCoreData(content) };
    case 'templates':
      return { ...data, ...extractTemplatesData(content) };
    case 'framework':
      return { ...data, ...extractFrameworkData(content) };
    case 'memory':
      return { ...data, ...extractMemoryData(content) };
    case 'rules':
      return { ...data, ...extractRulesData(content) };
    default:
      return data;
  }
}

function generateContextTree() {
  const mainSotPath = path.join(PROJECT_ROOT, '.claude', 'CLAUDE.md');
  const mainContent = fs.readFileSync(mainSotPath, 'utf-8');
  const frameworkVersion = extractFrameworkVersion(mainContent);

  const cascade = {};
  let totalFiles = 0;
  let totalLines = 0;

  CASCADE_FILES.forEach(({ name, path: filePath }) => {
    cascade[name] = parseCascadeFile(filePath, name);
    if (!cascade[name].error) {
      totalFiles++;
      totalLines += cascade[name].lines || 0;
    }
  });

  const contextTree = {
    version: '2.0.0',
    timestamp: new Date().toISOString(),
    framework_version: frameworkVersion,
    project_root: PROJECT_ROOT,
    summary: {
      total_cascade_files: totalFiles,
      total_lines: totalLines,
      generation_method: 'context-tree-generator.js'
    },
    cascade
  };

  return contextTree;
}

function main() {
  const outputDir = path.join(PROJECT_ROOT, '.claude', 'core', 'context');
  // NOTE: outputs to cascade-metadata.json — do NOT overwrite context_tree.json
  // context_tree.json uses the hierarchical schema required by cascade-bridge.js
  const outputPath = path.join(outputDir, 'cascade-metadata.json');

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const contextTree = generateContextTree();
  fs.writeFileSync(outputPath, JSON.stringify(contextTree, null, 2));





  return 0;
}

if (require.main === module) {
  try {
    process.exit(main());
  } catch (error) {
    console.error(`[FAIL] Context tree generation failed:`, error.message);
    process.exit(1);
  }
}

module.exports = { generateContextTree };
