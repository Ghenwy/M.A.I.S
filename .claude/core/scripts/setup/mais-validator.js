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
        this.log('ok', 'Memory health check completed');
        const statusMatch = mcOutput.match(/Status: (\w+)/i);
        if (statusMatch) {
          const memStatus = statusMatch[1].toUpperCase();
          if (memStatus === 'HEALTHY') this.results.checks.passed.push('Memory: HEALTHY');
          else if (memStatus === 'DEGRADED') this.warnings.push('Memory: DEGRADED');
          else this.errors.push(`Memory: ${memStatus}`);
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
          execSync(`node "${p}" ${t.args}`.trim(), { encoding: 'utf8', stdio: 'pipe', timeout: 30000 });
          this.results.checks.passed.push(`${t.name} validation: PASS`);
        }
      } catch { this.warnings.push(`${t.name} validation: FAILED`); }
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
    const weights = { npm: 15, dirs: 15, memory: 25, settings: 20, preflight: 15, webos: 10 };
    const scores = {};

    scores.npm = fs.existsSync(path.join(FRAMEWORK_DEPS_DIR, 'node_modules')) ? 100 : 0;

    const existing = REQUIRED_DIRS.filter(d => fs.existsSync(path.join(PROJECT_ROOT, d)));
    scores.dirs = Math.round((existing.length / REQUIRED_DIRS.length) * 100);

    let memScore = 0;
    for (const f of ['agentMemory.json', 'frameworkMemory.json', 'maisMemory.json']) {
      const fp = path.join(CLAUDE_DIR, 'Memory', f);
      if (fs.existsSync(fp)) {
        try { JSON.parse(fs.readFileSync(fp, 'utf8')); memScore += 33.3; }
        catch { memScore += 10; }
      }
    }
    scores.memory = Math.min(100, Math.round(memScore));

    const sp = path.join(CLAUDE_DIR, 'settings.local.json');
    if (fs.existsSync(sp)) {
      try {
        const s = JSON.parse(fs.readFileSync(sp, 'utf8'));
        scores.settings = s.secrets ? 100 : 60;
      } catch { scores.settings = 20; }
    } else { scores.settings = 0; }

    scores.preflight = this.errors.length === 0
      ? (this.warnings.length === 0 ? 100 : 70) : 30;
    scores.webos = fs.existsSync(path.join(PROJECT_ROOT, 'webos', 'node_modules')) ? 100 : 0;

    let total = 0;
    for (const [k, w] of Object.entries(weights)) total += (scores[k] / 100) * w;
    return { total: Math.round(total), components: scores };
  };
}

module.exports = { applyTo };
