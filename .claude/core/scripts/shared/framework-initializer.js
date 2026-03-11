#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Framework Initializer Core v1.0
 * Core initialization logic extracted from mais-start.js
 *
 * Provides framework initialization, directory creation, and template management.
 * Extracted from mais-start.js for single responsibility principle.
 *
 * @module framework-initializer
 */

const fs = require('fs');
const path = require('path');

const VERSION = '10.3.2';
const PROJECT_ROOT = process.cwd();
const CLAUDE_DIR = path.join(PROJECT_ROOT, '.claude');

const REQUIRED_DIRS = [
  '.claude/Memory',
  '.claude/Framework/temp/agents',
  '.claude/Framework/temp/scripts',
  '.claude/Framework/temp/logs',
  '.claude/Framework/temp/cache',
  '.claude/Framework/preflight/certificates',
  '.claude/Framework/preflight/escalations',
  '.claude/Framework/agents',
  '.claude/Framework/commands',
  '.claude/Framework/docs',
  '.claude/Framework/research'
];

/**
 * Build memory templates for initialization
 *
 * @returns {Object} Memory templates
 */
function buildMemoryTemplates() {
  const ts = new Date().toISOString();
  const fwEntry = {
    id: 'K-INIT-001',
    timestamp: ts,
    details: 'MAIS+ Framework initialized',
    trigger: 'mais_start_initialization',
    decision_rule: 'framework_initialized',
    evidence: { source: 'mais-start.js', version: VERSION }
  };
  const posEntry = {
    id: 'P-INIT-001',
    timestamp: ts,
    confidence: 0.95,
    pattern: 'Run /mais_start after cloning repository',
    result: 'Framework fully initialized and operational'
  };
  const negEntry = {
    id: 'N-INIT-001',
    timestamp: ts,
    confidence: 0.95,
    pattern: 'Skipping framework initialization',
    result: 'Degraded functionality, missing files',
    avoid: 'Always run /mais_start after clone or update'
  };
  const mbEntry = {
    id: 'MB-INIT-001',
    timestamp: ts,
    agent: 'mais_start',
    scope: 'initialization',
    metrics: { status: 'initialized', source: 'mais-start.js' },
    refs: [],
    refs_missing: false,
    notes: 'Framework initialized via /mais_start command'
  };
  return {
    'frameworkMemory.json': { knowledge_base: { version: '1.0', entries: [fwEntry] } },
    'maisMemory.json': { behaviors: { version: '1.0', positive: [posEntry], negative: [negEntry] } },
    'agentMemory.json': { memory_bank: { version: '1.0', entries: [mbEntry] } }
  };
}

/**
 * Get settings template
 *
 * @returns {Object} Settings template
 */
function getSettingsTemplate() {
  return {
    env: {
      ANTHROPIC_DEFAULT_HAIKU_MODEL: 'glm-4.6',
      ANTHROPIC_DEFAULT_SONNET_MODEL: 'glm-4.7',
      ANTHROPIC_DEFAULT_OPUS_MODEL: 'glm-5',
      ANTHROPIC_DEFAULT_MODEL: 'glm-4.7',
      CLAUDE_BASH_MAINTAIN_PROJECT_WORKING_DIR: '1',
      DISABLE_NON_ESSENTIAL_MODEL_CALLS: '1',
      CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: '85',
      USE_BUILTIN_RIPGREP: '1',
      BASH_DEFAULT_TIMEOUT_MS: '60000',
      BASH_MAX_TIMEOUT_MS: '600000',
      ANTHROPIC_BASE_URL: '__BASE_URL_FROM_ENV__',
      ANTHROPIC_AUTH_TOKEN: '__AUTH_TOKEN_FROM_ENV__'
    },
    permissions: {
      allow: [
        'Bash(node:*)', 'Bash(npx:*)', 'Bash(claude:*)',
        'Bash(git:*)', 'Bash(npm:*)', 'Bash(rg:*)',
        'mcp__desktopCommander__*', 'mcp__playwright__*', 'WebSearch'
      ],
      defaultMode: 'default'
    },
    model: 'glm-4.7',
    hooks: {
      SessionStart: [], SubagentStart: [], TaskCompleted: [],
      SubagentStop: [], SessionEnd: []
    },
    statusLine: {
      type: 'command',
      command: 'node .claude/core/scripts/operativa/status-line.js'
    },
    outputStyle: 'mais-montse',
    spinnerTipsEnabled: true,
    alwaysThinkingEnabled: true,
    autoUpdatesChannel: 'stable',
    minimumVersion: '2.1.0'
  };
}

/**
 * Ensure required directories exist
 *
 * @param {Object} results - Results object to track
 * @returns {Object} Directory creation results
 */
function ensureRequiredDirectories(results = { dirs: { created: [], existing: [], failed: [] } }) {
  for (const dir of REQUIRED_DIRS) {
    const fullPath = path.join(PROJECT_ROOT, dir);
    try {
      if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
        results.dirs.created.push(dir);
      } else {
        results.dirs.existing.push(dir);
      }
    } catch (error) {
      results.dirs.failed.push({ dir, error: error.message });
    }
  }
  return results;
}

/**
 * Ensure memory files exist with templates
 *
 * @param {Object} results - Results object to track
 * @returns {Object} File creation results
 */
function ensureMemoryFiles(results = { files: { created: [], existing: [], failed: [] } }) {
  const memoryDir = path.join(CLAUDE_DIR, 'Memory');
  const templates = buildMemoryTemplates();

  for (const [filename, content] of Object.entries(templates)) {
    const filePath = path.join(memoryDir, filename);
    try {
      if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify(content, null, 2));
        results.files.created.push(filename);
      } else {
        results.files.existing.push(filename);
      }
    } catch (error) {
      results.files.failed.push({ file: filename, error: error.message });
    }
  }
  return results;
}

/**
 * Get framework version from CLAUDE.md
 *
 * @returns {string} Framework version
 */
function getFrameworkVersion() {
  try {
    const claudeMd = fs.readFileSync(path.join(CLAUDE_DIR, 'CLAUDE.md'), 'utf8');
    const match = claudeMd.match(/Framework\s+v([\d.]+)/);
    return match ? match[1] : VERSION;
  } catch {
    return VERSION;
  }
}

module.exports = {
  VERSION,
  PROJECT_ROOT,
  CLAUDE_DIR,
  REQUIRED_DIRS,
  buildMemoryTemplates,
  getSettingsTemplate,
  ensureRequiredDirectories,
  ensureMemoryFiles,
  getFrameworkVersion
};
