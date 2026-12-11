'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Shared Pre-Flight Protocol
 * Standardized F0 phase for all commands
 *
 * Eliminates ~180 lines of duplication across mais_prd_gen, mais_plan_creator, mais_executor
 *
 * @version 1.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');
const { fileExists, readJson } = require('./file-utils');

/**
 * @owner mais_tech_excell
 * Load file with context error handling
 *
 * @param {string} filePath - Relative path from project root
 * @param {string} basePath - Base directory (default: .claude)
 * @returns {Object|null} File content or null if not found
 */
function loadWithContext(filePath, basePath = '.claude') {
  const fullPath = path.join(basePath, filePath);

  if (!fileExists(fullPath)) {
    return null;
  }

  const ext = path.extname(fullPath);

  try {
    if (ext === '.json') {
      return readJson(fullPath);
    }
    return fs.readFileSync(fullPath, 'utf8');
  } catch (e) {
    return null;
  }
}

/**
 * @owner mais_tech_excell
 * Verify MCP tool availability
 *
 * @param {string[]} mcpNames - Array of MCP tool names to check
 * @returns {Object} { ok, available, missing }
 */
function verifyMCP(mcpNames) {
  // RUNNABILITY_GAP: MCP tool availability cannot be verified from a Node.js script.
  // MCP tools are injected by Claude Code runtime and are not accessible via require().
  // This function reports all requested MCPs as unchecked with a gap declaration.
  const unchecked = [];

  for (const name of mcpNames) {
    unchecked.push(name);
  }

  return {
    ok: true,
    available: [],
    unchecked,
    missing: [],
    runnability_gap: 'MCP availability depends on Claude Code runtime; cannot verify from script'
  };
}

/**
 * @owner mais_tech_excell
 * Execute pre-flight protocol for command
 *
 * @param {string} commandType - Command type (mais_prd_gen, mais_plan_creator, mais_executor)
 * @param {Object} options - Preflight options
 * @returns {Object} { context, errors, warnings }
 */
async function executePreflight(commandType, options = {}) {
  const defaults = {
    memory: false,
    agents: false,
    templates: [],
    mcp: true,
    basePath: '.claude'
  };

  const opts = { ...defaults, ...options };

  const context = {
    commandType,
    loadedAt: new Date().toISOString()
  };

  const errors = [];
  const warnings = [];

  // Load core files (always required)
  context.rules = loadWithContext('rules/rules.md', opts.basePath);
  if (!context.rules) {
    errors.push('rules.md not found');
  }

  context.claude = loadWithContext('CLAUDE.md', opts.basePath);
  if (!context.claude) {
    errors.push('CLAUDE.md not found');
  }

  // Optional: Load memory
  if (opts.memory) {
    context.frameworkMemory = loadWithContext('Memory/frameworkMemory.json', opts.basePath);
    context.agentMemory = loadWithContext('Memory/agentMemory.json', opts.basePath);
    context.maisMemory = loadWithContext('Memory/maisMemory.json', opts.basePath);

    if (!context.frameworkMemory) warnings.push('frameworkMemory.json not found');
    if (!context.agentMemory) warnings.push('agentMemory.json not found');
    if (!context.maisMemory) warnings.push('maisMemory.json not found');
  }

  // Optional: Load agents
  if (opts.agents) {
    context.agents = loadWithContext('core/index/agents.json', opts.basePath);
    if (!context.agents) {
      errors.push('agents.json not found');
    }
  }

  // Optional: Load templates
  for (const tmpl of opts.templates) {
    const tmplPath = tmpl.startsWith('templates/') ? tmpl : `templates/${tmpl}`;
    context[tmpl.replace(/[^a-zA-Z0-9]/g, '_')] = loadWithContext(tmplPath, opts.basePath);

    if (!context[tmpl.replace(/[^a-zA-Z0-9]/g, '_')]) {
      warnings.push(`Template ${tmpl} not found`);
    }
  }

  // MCP verification
  if (opts.mcp) {
    const mcpStatus = verifyMCP(['desktopCommander', 'playwright']);
    if (!mcpStatus.ok) {
      warnings.push(`MCP tools not available: ${mcpStatus.missing.join(', ')}`);
    }
    context.mcp = mcpStatus;
  }

  return {
    context,
    errors,
    warnings,
    status: errors.length > 0 ? 'ERROR' : 'OK'
  };
}

/**
 * @owner mais_tech_excell
 * Reduce a preflight result to what a caller needs to decide: status, errors,
 * warnings and which inputs were found. The file contents stay out of the CLI
 * output on purpose: they are tens of kilobytes the session already has.
 *
 * @param {Object} result - Output of executePreflight
 * @returns {Object} { status, command, errors, warnings, loaded, mcp }
 */
function summarizePreflight(result) {
  const context = result.context;
  const skippedKeys = ['commandType', 'loadedAt', 'mcp'];
  const loaded = {};

  for (const key of Object.keys(context)) {
    if (skippedKeys.includes(key)) continue;
    const value = context[key];
    const found = value !== null && value !== undefined;
    const serialized = typeof value === 'string' ? value : JSON.stringify(value || '');
    loaded[key] = { found, bytes: found ? Buffer.byteLength(serialized) : 0 };
  }

  return {
    status: result.status,
    command: context.commandType,
    errors: result.errors,
    warnings: result.warnings,
    loaded,
    mcp: context.mcp || null
  };
}

/**
 * @owner mais_tech_excell
 * CLI entry point
 */
async function main() {
  const args = process.argv.slice(2);

  const options = {
    command: null,
    memory: false,
    agents: false,
    templates: [],
    mcp: true,
    output: 'text'
  };

  // Parse args
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--command') options.command = args[++i];
    else if (arg === '--memory') options.memory = true;
    else if (arg === '--agents') options.agents = true;
    else if (arg === '--templates') options.templates = args[++i].split(',');
    else if (arg === '--no-mcp') options.mcp = false;
    else if (arg === '--output') options.output = args[++i];
  }

  if (!options.command) {
    console.error('Error: --command is required');
    process.exit(1);
  }

  const result = await executePreflight(options.command, options);

  const summary = summarizePreflight(result);
  const payload = JSON.stringify(summary, null, 2);
  console.log(payload);

  if (options.output !== 'json') {
    if (result.status === 'ERROR') {
      console.error('PREFLIGHT ERRORS:');
      result.errors.forEach(e => console.error('  -', e));
    }
    if (result.warnings.length > 0) {
      console.warn('PREFLIGHT WARNINGS:');
      result.warnings.forEach(w => console.warn('  -', w));
    }

  }

  // exitCode instead of process.exit(): lets stdout drain when it is a pipe
  process.exitCode = result.status === 'ERROR' ? 1 : 0;
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  executePreflight,
  summarizePreflight,
  loadWithContext,
  verifyMCP
};
