#!/usr/bin/env node
/**
 * MaisRag Checker -- mixin: validates that the MaisRag assets shipped in this
 * repository are complete (agents, the mais-rag skill, its scripts and their
 * dependencies). Read-only: nothing is installed or copied.
 * Follows the N/A scoring pattern (same as webos in mais-validator.js).
 * Usage: mixed-in as methods onto MaisInitializer via applyTo(instance).
 */
'use strict';

const fs = require('fs');
const path = require('path');

const RAG_AGENTS = [
  'mais_rag_analyst', 'mais_rag_explorer',
  'mais_rag_updater', 'mais_rag_validator', 'mais_rag_verifier'
];
const RAG_SKILL = 'mais-rag';
const REQUIRED_SCRIPTS = [
  'build.js', 'health-scanner.js', 'intent-router.js', 'registry.js',
  'schemas.js', 'staleness.js', 'validate-findings.js', 'yaml-io.js'
];
const SCRIPT_DEPENDENCIES = ['zod', 'js-yaml'];
const SCORE_PER_ISSUE = 10;
const MIN_SCORE = 40;

/**
 * @param {string} claudeDir - Absolute path to .claude/
 * @returns {string[]} one message per missing asset; empty when complete
 */
function findMissingAssets(claudeDir) {
  const missing = [];
  for (const agent of RAG_AGENTS) {
    const agentPath = path.join(claudeDir, 'agents', `${agent}.md`);
    if (!fs.existsSync(agentPath)) {
      missing.push(`agent file missing: ${agent}.md`);
    }
  }

  const skillDir = path.join(claudeDir, 'skills', RAG_SKILL);
  const skillMdPath = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(skillMdPath)) {
    missing.push(`SKILL.md missing in ${RAG_SKILL}`);
  }

  const scriptsDir = path.join(skillDir, 'scripts');
  for (const script of REQUIRED_SCRIPTS) {
    const scriptPath = path.join(scriptsDir, script);
    if (!fs.existsSync(scriptPath)) {
      missing.push(`required script missing: ${RAG_SKILL}/scripts/${script}`);
    }
  }

  for (const dependency of SCRIPT_DEPENDENCIES) {
    const dependencyPath = path.join(scriptsDir, 'node_modules', dependency);
    if (!fs.existsSync(dependencyPath)) {
      missing.push(`dependency not resolvable from ${RAG_SKILL}/scripts: ${dependency} (run pnpm install)`);
    }
  }
  return missing;
}

function applyTo(instance, { CLAUDE_DIR, PROJECT_ROOT }) {
  /**
   * Main MaisRag check. Sets this._maisragScore (read by calculateHealthScore
   * in mais-validator.js).
   * @returns {Promise<number>} exit code (0 = complete or N/A, 1 = assets missing)
   */
  instance.checkMaisRag = async function checkMaisRag() {
    this.log('step', 'Checking MaisRag assets...');

    const maisragDir = path.join(PROJECT_ROOT, 'maisrag');
    if (!fs.existsSync(maisragDir)) {
      this._maisragScore = 100;
      this.results.checks.passed.push('MaisRag: N/A (maisrag/ subproject not present)');
      return 0;
    }

    const missing = findMissingAssets(CLAUDE_DIR);
    if (missing.length === 0) {
      this._maisragScore = 100;
      this.results.checks.passed.push('MaisRag: assets complete');
      this.log('ok', 'MaisRag: agents, skill, scripts and dependencies present');
      return 0;
    }

    for (const message of missing) {
      this.warnings.push(`MaisRag: ${message}`);
    }
    const penalty = missing.length * SCORE_PER_ISSUE;
    this._maisragScore = Math.max(MIN_SCORE, 100 - penalty);
    this.log('warn', `MaisRag: ${missing.length} issue(s) found (score: ${this._maisragScore})`);
    return 1;
  };
}

module.exports = { applyTo, findMissingAssets };
