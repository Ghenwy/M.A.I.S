#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MaisRag Checker -- mixin: detects maisrag/ presence, validates installation,
 * triggers interactive survey when available but not installed.
 * Follows N/A scoring pattern (same as webos in mais-validator.js).
 * Usage: mixed-in as methods onto MaisInitializer via applyTo(instance).
 */
'use strict';

const fs = require('fs');
const path = require('path');

const RAG_AGENTS = [
  'mais_rag_analyst', 'mais_rag_explorer',
  'mais_rag_updater', 'mais_rag_validator', 'mais_rag_verifier'
];

const RAG_SKILLS = ['mais-rag-gen', 'mais-rag-use', 'mais-rag-health'];

// Schema path that indicates the broken (pre-install) state
const YAML_IO_BROKEN_PATH = "../../../../src/domain/schemas/index.js";

// Required scripts per skill that must be present after installation
const REQUIRED_SCRIPTS = {
  'mais-rag-use': ['intent-router.js', 'staleness.js', 'validate-findings.js'],
};

// Marker strings that identify the minimum OPT version of each SKILL.md.
// If the installed SKILL.md does not contain the marker, it is stale and will be replaced.
const SKILL_OPT_MARKERS = {
  'mais-rag-use': 'validate-findings.js',
};

function applyTo(instance, { CLAUDE_DIR, PROJECT_ROOT }) {

  /**
   * Main MaisRag check. Called from MaisInitializer.run() after subproject checks.
   * Sets this._maisragScore (used by calculateHealthScore in mais-validator.js).
   * @param {object} [options]
   * @param {boolean} [options.forceInteractive] - Force survey even in non-TTY mode.
   * @returns {Promise<number>} exit code (0=ok, 1=not installed/error)
   */
  instance.checkMaisRag = async function checkMaisRag(options) {
    options = options || {};
    this.log('step', 'Checking MaisRag installation...');

    const maisragDir = path.join(PROJECT_ROOT, 'maisrag');

    // N/A: maisrag/ subproject not present in this repo (same pattern as webos)
    if (!fs.existsSync(maisragDir)) {
      this._maisragScore = 100;
      this.results.checks.passed.push('MaisRag: N/A (maisrag/ subproject not present)');
      return 0;
    }

    // Detect installation state
    const agentsDst = path.join(CLAUDE_DIR, 'agents');
    const installedAgents = RAG_AGENTS.filter(a =>
      fs.existsSync(path.join(agentsDst, `${a}.md`))
    );

    const installedSkills = RAG_SKILLS.filter(s =>
      fs.existsSync(path.join(CLAUDE_DIR, 'skills', s, 'SKILL.md'))
    );

    const fullyInstalled = installedAgents.length === RAG_AGENTS.length
      && installedSkills.length === RAG_SKILLS.length;

    if (fullyInstalled) {
      this.log('ok', `MaisRag: installed (${installedAgents.length} agents, ${installedSkills.length} skills)`);
      this.validateMaisRagInstallation();
      return 0;
    }

    if (this.readOnly) {
      this.warnings.push(`MaisRag: not fully installed (${installedAgents.length}/${RAG_AGENTS.length} agents, ${installedSkills.length}/${RAG_SKILLS.length} skills). Run: node mais-start.js --rag`);
      this._maisragScore = 30;
      return 1;
    }

    // Partial installation -- log state
    if (installedAgents.length > 0 || installedSkills.length > 0) {
      this.log('warn', `MaisRag: partial install (${installedAgents.length}/${RAG_AGENTS.length} agents, ${installedSkills.length}/${RAG_SKILLS.length} skills)`);
    }

    // CLI args provided -- skip survey, install directly (non-TTY safe)
    if (options.outputPath) {
      // Guard: outputPath must be a directory path, not a file
      const ext = path.extname(options.outputPath);
      if (ext) {
        this.errors.push(`MaisRag: --rag-output must be a directory, not a file ("${options.outputPath}"). Example: MaisRag`);
        this.log('error', `--rag-output must be a directory, not a file: "${options.outputPath}"`);
        this._maisragScore = 0;
        return 1;
      }
      return this._runMaisRagInstaller({
        outputPath: options.outputPath,
        sourcePaths: options.sourcePaths || ['.']
      });
    }

    // Decide whether to launch interactive survey
    const isInteractive = options.forceInteractive || process.stdin.isTTY;

    if (!isInteractive) {
      this.log('warn', 'MaisRag: maisrag/ found but not installed.');
      this.log('warn', 'Non-TTY: provide --output flag. Usage:');
      this.log('warn', '  node mais-start.js --rag --output <path> [--source <p1,p2>]');
      this.warnings.push('MaisRag: available but not installed (non-TTY, use --output flag)');
      this._maisragScore = 30;
      return 1;
    }

    // Launch interactive installer survey
    return this._runMaisRagInstaller();
  };

  /**
   * Separated from checkMaisRag to keep CCN below threshold.
   * Runs the installation flow -- via CLI args (non-TTY) or interactive survey (TTY).
   * @param {object} [cliArgs] - If provided, bypasses survey: { outputPath, sourcePaths }
   */
  instance._runMaisRagInstaller = async function _runMaisRagInstaller(cliArgs) {
    const installer = require('./mais-maisrag-installer');
    const ragSrcDir = path.join(PROJECT_ROOT, 'maisrag', '.claude');

    let decision;

    if (cliArgs && cliArgs.outputPath) {
      // Non-TTY path: user provided --output flag, skip survey
      decision = {
        action: 'install',
        ragOutputPath: cliArgs.outputPath,
        sourcePaths: cliArgs.sourcePaths || ['.']
      };
    } else {
      // Interactive survey path (TTY)
      try {
        decision = await installer.runMaisRagSurvey(ragSrcDir, CLAUDE_DIR, PROJECT_ROOT);
      } catch (e) {
        this.errors.push(`MaisRag survey failed: ${e.message}`);
        this.log('error', `MaisRag survey error: ${e.message}`);
        this._maisragScore = 0;
        return 1;
      }
    }

    if (decision.action === 'skip') {
      this.log('info', 'MaisRag: installation skipped by user');
      this._maisragScore = 30;
      return 0;
    }

    try {
      await installer.installMaisRag(decision, CLAUDE_DIR, PROJECT_ROOT, this.log.bind(this));
      this._maisragScore = 100;
      this.results.checks.passed.push('MaisRag: installed successfully');
      return 0;
    } catch (e) {
      this.errors.push(`MaisRag installation failed: ${e.message}`);
      this.log('error', `MaisRag install error: ${e.message}`);
      this._maisragScore = 0;
      return 1;
    }
  };

  /**
   * Validates an existing MaisRag installation. Sets this._maisragScore.
   * Called when all agents + skills appear to be present.
   */
  instance.validateMaisRagInstallation = function validateMaisRagInstallation() {
    let issues = 0;
    let criticalErrors = 0;

    // Check each agent file
    for (const agent of RAG_AGENTS) {
      const agentPath = path.join(CLAUDE_DIR, 'agents', `${agent}.md`);
      if (!fs.existsSync(agentPath)) {
        this.warnings.push(`MaisRag: agent file missing: ${agent}.md`);
        issues++;
      }
    }

    // Check each skill dir (SKILL.md + scripts/)
    for (const skill of RAG_SKILLS) {
      const skillDir = path.join(CLAUDE_DIR, 'skills', skill);
      if (!fs.existsSync(skillDir)) {
        this.warnings.push(`MaisRag: skill directory missing: ${skill}`);
        issues++;
        continue;
      }
      if (!fs.existsSync(path.join(skillDir, 'SKILL.md'))) {
        this.warnings.push(`MaisRag: SKILL.md missing in ${skill}`);
        issues++;
      }
      if (!fs.existsSync(path.join(skillDir, 'scripts'))) {
        this.warnings.push(`MaisRag: scripts/ directory missing in ${skill}`);
        issues++;
      } else {
        issues += this._verifyAndRepairSkillAssets(skill, skillDir);
      }
    }

    // Check settings.local.json has mais_rag section
    const settingsPath = path.join(CLAUDE_DIR, 'settings.local.json');
    if (fs.existsSync(settingsPath)) {
      try {
        const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
        if (!settings.mais_rag) {
          this.warnings.push('MaisRag: mais_rag section missing from settings.local.json');
          issues++;
        }
      } catch { /* parse error handled elsewhere */ }
    }

    // Check yaml-io.js path is NOT the broken original
    const yamlIoPath = path.join(CLAUDE_DIR, 'skills', 'mais-rag-gen', 'scripts', 'yaml-io.js');
    if (fs.existsSync(yamlIoPath)) {
      const content = fs.readFileSync(yamlIoPath, 'utf8');
      if (content.includes(YAML_IO_BROKEN_PATH)) {
        this.errors.push('MaisRag: yaml-io.js has broken schema path -- run mais-start.js --rag to repair');
        criticalErrors++;
      }
    }

    // Score calculation
    if (criticalErrors > 0) {
      this._maisragScore = 40;
      this.log('error', `MaisRag: validation failed (${criticalErrors} error(s), score: 40)`);
      return;
    }

    if (issues === 0) {
      this._maisragScore = 100;
      this.results.checks.passed.push('MaisRag: installation valid');
      this.log('ok', 'MaisRag: all assets present and valid');
      return;
    }

    this._maisragScore = Math.max(40, 100 - (issues * 10));
    this.log('warn', `MaisRag: ${issues} issue(s) found (score: ${this._maisragScore})`);
  };

  /**
   * Verifies required scripts exist and SKILL.md is the OPT version for a skill.
   * Auto-repairs from maisrag/ source when possible. Returns count of unfixable issues.
   * Extracted from validateMaisRagInstallation to keep CCN under threshold.
   * @param {string} skill - Skill name (e.g., 'mais-rag-use')
   * @param {string} skillDir - Absolute path to .claude/skills/<skill>/
   * @returns {number} count of issues that could not be auto-repaired
   */
  instance._verifyAndRepairSkillAssets = function _verifyAndRepairSkillAssets(skill, skillDir) {
    let issues = 0;
    const srcBase = path.join(PROJECT_ROOT, 'maisrag', '.claude', 'skills', skill);
    const srcPresent = fs.existsSync(srcBase);

    // Verify + auto-repair required scripts
    const requiredScripts = REQUIRED_SCRIPTS[skill];
    if (requiredScripts) {
      const scriptsDir = path.join(skillDir, 'scripts');
      for (const script of requiredScripts) {
        const dst = path.join(scriptsDir, script);
        if (fs.existsSync(dst)) continue;
        const src = path.join(srcBase, 'scripts', script);
        if (!this.readOnly && srcPresent && fs.existsSync(src)) {
          fs.copyFileSync(src, dst);
          this.log('ok', `MaisRag: auto-repaired missing script: ${skill}/scripts/${script}`);
        } else {
          this.warnings.push(`MaisRag: required script missing: ${skill}/scripts/${script}`);
          issues++;
        }
      }
    }

    // Verify + auto-repair stale SKILL.md (marker absent = pre-OPT version)
    const marker = SKILL_OPT_MARKERS[skill];
    if (marker) {
      const skillMdPath = path.join(skillDir, 'SKILL.md');
      if (fs.existsSync(skillMdPath)) {
        const content = fs.readFileSync(skillMdPath, 'utf8');
        if (!content.includes(marker)) {
          const srcMd = path.join(srcBase, 'SKILL.md');
          if (!this.readOnly && srcPresent && fs.existsSync(srcMd)) {
            fs.copyFileSync(srcMd, skillMdPath);
            this.log('ok', `MaisRag: auto-updated stale SKILL.md: ${skill}`);
          } else {
            this.warnings.push(`MaisRag: SKILL.md outdated in ${skill}`);
            issues++;
          }
        }
      }
    }

    return issues;
  };
}

module.exports = { applyTo };
