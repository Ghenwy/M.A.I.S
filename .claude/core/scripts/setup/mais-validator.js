#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MAIS+ Validator - Preflight checks, health scoring, and validation tests.
 * Extracted from mais-start.js to comply with LOC gate (AP-TECH-002).
 *
 * Usage: mixed-in as methods onto MaisInitializer via applyTo(instance).
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const VERSION = '10.3.2';
const EXEC_STDIO_PIPE = { stdio: 'pipe' };

/**
 * Apply validator methods onto a MaisInitializer instance.
 * Receives the instance and constants needed (CLAUDE_DIR, PROJECT_ROOT, etc.).
 */
function applyTo(instance, { CLAUDE_DIR, PROJECT_ROOT, FRAMEWORK_DEPS_DIR, REQUIRED_DIRS }) {

  instance.runPreflightChecks = function runPreflightChecks() {
    this.log('step', 'Running preflight validation...');

    // Memory health check
    try {
      const mcPath = path.join(CLAUDE_DIR, 'core', 'scripts', 'preflight', 'memory-check.js');
      if (fs.existsSync(mcPath)) {
        const mcOutput = execSync(`node "${mcPath}"`, { encoding: 'utf8', stdio: 'pipe', timeout: 30000 });
        if (!mcOutput || mcOutput.trim().length === 0) {
          this.warnings.push('Memory check: script produced no output');
          this.log('warn', 'Memory check: no output produced');
        } else {
          this.log('ok', 'Memory health check completed');
          const statusMatch = mcOutput.match(/Status: (\w+)/i);
          if (statusMatch) {
            const memStatus = statusMatch[1].toUpperCase();
            if (memStatus === 'HEALTHY') this.results.checks.passed.push('Memory: HEALTHY');
            else if (memStatus === 'DEGRADED') this.warnings.push('Memory: DEGRADED');
            else this.errors.push(`Memory: ${memStatus}`);
          } else {
            this.warnings.push('Memory check: no Status line in output');
            this.log('warn', 'Memory check: output did not contain Status line');
          }
        }
      }
    } catch (error) {
      this.warnings.push(`Memory check failed: ${error.message}`);
    }

    this.results.checks.passed.push(`Node.js ${process.version}`);

    try {
      const gitVersion = execSync('git --version', { encoding: 'utf8', timeout: 30000 }).trim();
      this.results.checks.passed.push(gitVersion);
    } catch { this.warnings.push('Git not found (recommended)'); }

    const sotPath = path.join(CLAUDE_DIR, 'CLAUDE.md');
    if (fs.existsSync(sotPath)) {
      this.results.checks.passed.push('SOT CLAUDE.md exists');
    } else {
      this.errors.push('SOT CLAUDE.md missing');
    }

    // Version mismatch check
    const sotVersion = this.getFrameworkVersion();
    if (sotVersion !== VERSION) {
      this.log('warn', `Version mismatch: SOT=${sotVersion}, script=${VERSION}`);
      this.warnings.push(`Version mismatch SOT=${sotVersion} vs script=${VERSION}`);
    }

    const preflightDir = path.join(CLAUDE_DIR, 'core', 'scripts', 'preflight');
    for (const script of ['ucp.js', 'mws.js', 'memory-check.js', 'preflight-cert.js']) {
      if (fs.existsSync(path.join(preflightDir, script)))
        this.results.checks.passed.push(`Preflight: ${script}`);
      else this.warnings.push(`Preflight missing: ${script}`);
    }

    this.checkClaudeCli();
    this.checkMcpServers();
  };

  instance.checkClaudeCli = function checkClaudeCli() {
    try {
      const result = execSync('claude --version', {
        encoding: 'utf8', stdio: 'pipe', timeout: 10000
      });
      this.results.checks.passed.push(`Claude CLI: ${result.trim()}`);
    } catch {
      this.warnings.push(
        'Claude CLI not found. Install: npm i -g @anthropic-ai/claude-code'
      );
    }
  };

  instance.checkMcpServers = function checkMcpServers() {
    const os = require('os');
    const mcpSetupPath = path.join(CLAUDE_DIR, 'core', 'scripts', 'setup', 'mcp-setup.js');

    const REQUIRED_MCPS = ['desktopCommander', 'playwright', 'mais'];
    const getMissing = () => {
      const cfgPath = path.join(os.homedir(), '.claude.json');
      if (!fs.existsSync(cfgPath)) return [...REQUIRED_MCPS];
      try {
        const servers = (JSON.parse(fs.readFileSync(cfgPath, 'utf8'))).mcpServers || {};
        return REQUIRED_MCPS.filter(s => !servers[s]);
      } catch { return [...REQUIRED_MCPS]; }
    };

    let missing = getMissing();
    if (missing.length === 0) {
      this.results.checks.passed.push('MCP servers: desktopCommander + playwright + mais OK');
      return;
    }

    if (this.readOnly) {
      this.warnings.push(
        `MCP servers missing: ${missing.join(', ')}. Run: node .claude/core/scripts/setup/mcp-setup.js --install`
      );
      return;
    }

    // Auto-install missing MCPs (idempotent, safe to run multiple times)
    this.log('warn', `MCP servers missing: ${missing.join(', ')} -- auto-installing...`);
    if (fs.existsSync(mcpSetupPath)) {
      const timer = this.showProgress('Installing MCP servers');
      try {
        execSync(`node "${mcpSetupPath}" --install`, {
          encoding: 'utf8', stdio: 'pipe', timeout: 60000
        });
        this.clearProgress(timer);
        missing = getMissing();
        if (missing.length === 0) {
          this.log('ok', 'MCP servers installed: desktopCommander + playwright + mais');
          this.results.checks.passed.push('MCP servers: desktopCommander + playwright + mais (auto-installed)');
          return;
        }
      } catch { this.clearProgress(timer); }
    }

    // Still missing after install attempt -- warn only, never error
    this.warnings.push(
      `MCP servers missing: ${missing.join(', ')}. Run: node .claude/core/scripts/setup/mcp-setup.js --install`
    );
  };

  instance.runValidationTests = function runValidationTests() {
    this.log('step', 'Running validation tests...');
    const tests = [
      { name: 'UCP', file: 'ucp.js', args: '--print' },
      { name: 'MWS', file: 'mws.js', args: '--status' },
      { name: 'Memory', file: 'memory-check.js', args: '' }
    ];
    for (const t of tests) {
      try {
        const p = path.join(CLAUDE_DIR, 'core', 'scripts', 'preflight', t.file);
        if (fs.existsSync(p)) {
          const output = execSync(`node "${p}" ${t.args}`.trim(), { encoding: 'utf8', stdio: 'pipe', timeout: 30000 });
          if (!output || output.trim().length === 0) {
            this.warnings.push(`${t.name} validation: produced no output`);
          } else {
            this.results.checks.passed.push(`${t.name} validation: PASS`);
          }
        }
      } catch (error) {
        this.warnings.push(`${t.name} validation: FAILED (${error.message.substring(0, 40)})`);
      }
    }
  };

  instance.generateStartupCertificate = function generateStartupCertificate() {
    this.log('step', 'Generating startup certificate...');
    try {
      const certPath = path.join(CLAUDE_DIR, 'core', 'scripts', 'preflight', 'preflight-cert.js');
      if (fs.existsSync(certPath)) {
        const result = execSync(
          `node "${certPath}" mais_start --scope "framework-initialization"`,
          { encoding: 'utf8', stdio: 'pipe', timeout: 30000 }
        );
        const match = result.match(/ID: (CERT-[A-Z0-9-]+)/);
        if (match) {
          this.log('ok', `Certificate: ${match[1]}`);
          this.results.checks.passed.push(`Certificate: ${match[1]}`);
        }
      }
    } catch { this.warnings.push('Certificate generation failed'); }
  };

  instance.calculateHealthScore = function calculateHealthScore() {
    const weights = { npm: 11, dirs: 8, memory: 14, settings: 10, preflight: 9, webos: 7, claudeCli: 5, mcp: 7, cascade: 9, claudeMd: 8, hooks: 7, maisrag: 5 };
    const scores = {};
    const os = require('os');

    // npm: core packages present in .claude/core/node_modules
    const nmPath = path.join(FRAMEWORK_DEPS_DIR, 'node_modules');
    scores.npm = fs.existsSync(nmPath) ? 100 : 0;

    // dirs: fraction of required dirs that exist
    const existing = REQUIRED_DIRS.filter(d => fs.existsSync(path.join(PROJECT_ROOT, d)));
    scores.dirs = Math.round((existing.length / REQUIRED_DIRS.length) * 100);

    // memory: 3 JSON files exist + valid
    let memScore = 0;
    for (const f of ['agentMemory.json', 'frameworkMemory.json', 'maisMemory.json']) {
      const fp = path.join(CLAUDE_DIR, 'Memory', f);
      if (fs.existsSync(fp)) {
        try { JSON.parse(fs.readFileSync(fp, 'utf8')); memScore += 33.3; }
        catch { memScore += 10; }
      }
    }
    scores.memory = Math.min(100, Math.round(memScore));

    // settings: exists + has secrets key
    const sp = path.join(CLAUDE_DIR, 'settings.local.json');
    if (fs.existsSync(sp)) {
      try {
        const s = JSON.parse(fs.readFileSync(sp, 'utf8'));
        scores.settings = s.secrets ? 100 : 60;
      } catch { scores.settings = 20; }
    } else { scores.settings = 0; }

    // preflight: errors vs warnings
    scores.preflight = this.errors.length === 0
      ? (this.warnings.length === 0 ? 100 : 70) : 30;

    // webos: if webos/ absent -> 100% (N/A). If present, check node_modules.
    const webosDir = path.join(PROJECT_ROOT, 'webos');
    if (!fs.existsSync(webosDir)) {
      scores.webos = 100;
    } else {
      scores.webos = fs.existsSync(path.join(webosDir, 'node_modules')) ? 100 : 0;
    }

    // claudeCli: claude --version succeeds
    try {
      execSync('claude --version', { ...EXEC_STDIO_PIPE, timeout: 10000 });
      scores.claudeCli = 100;
    } catch { scores.claudeCli = 0; }

    // mcp: both MCPs configured in ~/.claude.json
    try {
      const cfgPath = path.join(os.homedir(), '.claude.json');
      const cfg = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, 'utf8')) : {};
      const servers = cfg.mcpServers || {};
      const present = ['desktopCommander', 'playwright', 'mais'].filter(s => servers[s]).length;
      scores.mcp = Math.round((present / 3) * 100);
    } catch { scores.mcp = 0; }

    // cascade: uses _cascadeIntegrityScore stored by checkCascadeIntegrity()
    scores.cascade = this._cascadeIntegrityScore !== undefined ? this._cascadeIntegrityScore : 50;

    // claudeMd: uses _cascadeClaudeMdScore stored by checkCascadeCLAUDEFiles()
    if (this._cascadeClaudeMdScore) {
      const { valid, total: totalExpected } = this._cascadeClaudeMdScore;
      scores.claudeMd = totalExpected > 0 ? Math.round((valid / totalExpected) * 100) : 100;
    } else {
      scores.claudeMd = 50;
    }

    // hooks: uses _hooksScore stored by checkSettingsHooksDrift()
    scores.hooks = this._hooksScore !== undefined ? this._hooksScore : 50;

    // maisrag: uses _maisragScore stored by checkMaisRag() (100 if N/A -- maisrag/ absent)
    scores.maisrag = this._maisragScore !== undefined ? this._maisragScore : 100;

    let total = 0;
    for (const [k, w] of Object.entries(weights)) total += (scores[k] / 100) * w;
    return { total: Math.round(total), components: scores };
  };
}

module.exports = { applyTo };
