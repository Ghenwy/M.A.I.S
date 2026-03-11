#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * audit-engine.js - Autonomous Audit Engine
 * MAIS+ Framework v10.3.2
 *
 * Main orchestrator for autonomous token audit operations.
 * Invokes token-audit.js full scan with background execution,
 * progress reporting, and result aggregation.
 *
 * @version 1.0.0
 * @license MIT
 */

const { spawn } = require('child_process');
const path = require('path');
const { readJson, writeJson, ensureDir } = require('../../shared/file-utils');
const { getProjectRoot, getFrameworkRoot, getClaudeRoot } = require('../../shared/project-root');
const { ProgressBar, Spinner } = require('../../shared/progress-indicator');

/**
 * @owner mais_tech_excell
 * Default configuration
 */
const DEFAULT_CONFIG = {
  timeout: 60000, // 60 seconds
  scanInterval: 3000, // 3 seconds
  outputPath: '.claude/Framework/reports/token-audit-autonomous.json',
  logPath: '.claude/Framework/logs/autonomous-audit.log'
};

/**
 * @owner mais_tech_excell
 * Execute full audit in background with progress monitoring
 *
 * @param {Object} options - Execution options
 * @param {number} options.timeout - Timeout in milliseconds (default: 60000)
 * @param {boolean} options.dryRun - Dry run mode (default: false)
 * @param {string} options.outputPath - Custom output path
 * @param {Function} options.onProgress - Progress callback
 * @returns {Promise<Object>} Audit results
 */
async function executeAutonomousAudit(options = {}) {
  const config = { ...DEFAULT_CONFIG, ...options };
  const projectRoot = getProjectRoot();
  const auditScript = path.join(__dirname, '..', 'token-audit.js');

  console.log('[AUDIT-ENGINE] Starting autonomous audit...');
  console.log(`[AUDIT-ENGINE] Timeout: ${config.timeout}ms`);
  console.log(`[AUDIT-ENGINE] Mode: ${config.dryRun ? 'DRY-RUN' : 'LIVE'}`);

  // Setup progress tracking
  const progress = new ProgressBar({
    total: 100,
    label: 'Audit Progress',
    showPercent: true
  });

  // Spawn audit process
  const auditProcess = spawn('node', [auditScript, 'full', '--output', 'json'], {
    cwd: projectRoot,
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let stdout = '';
  let stderr = '';
  let completed = false;

  // Setup timeout
  const timeoutHandle = setTimeout(() => {
    if (!completed) {
      console.error('[AUDIT-ENGINE] Timeout reached, terminating...');
      auditProcess.kill('SIGTERM');
      throw new Error('AUDIT-TIMEOUT: Audit exceeded timeout limit');
    }
  }, config.timeout);

  // Collect output
  auditProcess.stdout.on('data', (data) => {
    stdout += data.toString();
    // Update progress based on output patterns
    if (stdout.includes('preflight')) progress.update(20);
    if (stdout.includes('cascade')) progress.update(40);
    if (stdout.includes('memory')) progress.update(60);
    if (stdout.includes('sessions')) progress.update(80);

    if (config.onProgress) {
      config.onProgress('output', data.toString());
    }
  });

  auditProcess.stderr.on('data', (data) => {
    stderr += data.toString();
    console.error(`[AUDIT-ERROR] ${data.toString()}`);
  });

  // Wait for completion
  return new Promise((resolve, reject) => {
    auditProcess.on('close', (code) => {
      clearTimeout(timeoutHandle);
      completed = true;
      progress.complete();

      if (code !== 0) {
        const error = new Error(`AUDIT-FAILED: Process exited with code ${code}`);
        error.stdout = stdout;
        error.stderr = stderr;
        return reject(error);
      }

      try {
        // Parse JSON output
        const result = JSON.parse(stdout);

        // Add metadata
        result.autonomous = {
          executed_at: new Date().toISOString(),
          duration_ms: Date.now() - result.timestamp ? new Date(result.timestamp).getTime() : 0,
          mode: config.dryRun ? 'dry-run' : 'live',
          exit_code: code
        };

        // Save to file if not dry run
        if (!config.dryRun) {
          const outputPath = path.join(projectRoot, config.outputPath);
          ensureDir(path.dirname(outputPath));
          writeJson(outputPath, result);
          console.log(`[AUDIT-ENGINE] Results saved to: ${config.outputPath}`);
        }

        console.log(`[AUDIT-ENGINE] Complete: Score ${result.score}/100 (${result.grade})`);
        resolve(result);

      } catch (e) {
        const error = new Error(`AUDIT-PARSE-FAILED: ${e.message}`);
        error.stdout = stdout;
        error.stderr = stderr;
        reject(error);
      }
    });

    auditProcess.on('error', (err) => {
      clearTimeout(timeoutHandle);
      completed = true;
      reject(new Error(`AUDIT-SPAWN-FAILED: ${err.message}`));
    });
  });
}

/**
 * @owner mais_tech_excell
 * Quick health check before running full audit
 *
 * @returns {Promise<Object>} Health check result
 */
async function healthCheck() {
  const projectRoot = getProjectRoot();
  const claudeRoot = getClaudeRoot();
  const frameworkRoot = getFrameworkRoot();

  const checks = {
    project_root: { status: 'ok', path: projectRoot },
    claude_md: { status: 'unknown' },
    framework_dir: { status: 'unknown' },
    write_permission: { status: 'unknown' }
  };

  // Check CLAUDE.md
  const claudeMdPath = path.join(projectRoot, '.claude', 'CLAUDE.md');
  try {
    const fs = require('fs');
    checks.claude_md.status = fs.existsSync(claudeMdPath) ? 'ok' : 'missing';
  } catch (e) {
    checks.claude_md.status = 'error';
    checks.claude_md.error = e.message;
  }

  // Check Framework directory
  try {
    const fs = require('fs');
    checks.framework_dir.status = fs.existsSync(frameworkRoot) ? 'ok' : 'missing';
  } catch (e) {
    checks.framework_dir.status = 'error';
    checks.framework_dir.error = e.message;
  }

  // Check write permission
  try {
    ensureDir(frameworkRoot);
    checks.write_permission.status = 'ok';
  } catch (e) {
    checks.write_permission.status = 'error';
    checks.write_permission.error = e.message;
  }

  const overallStatus = Object.values(checks).every(c => c.status === 'ok') ? 'healthy' : 'degraded';

  return {
    status: overallStatus,
    checks,
    timestamp: new Date().toISOString()
  };
}

/**
 * @owner mais_tech_excell
 * Get last audit results
 *
 * @param {string} outputPath - Path to audit results
 * @returns {Promise<Object|null>} Last audit results or null
 */
async function getLastAudit(outputPath) {
  const projectRoot = getProjectRoot();
  const resultsPath = outputPath || path.join(projectRoot, DEFAULT_CONFIG.outputPath);

  try {
    const result = readJson(resultsPath);
    return result;
  } catch (e) {
    return null;
  }
}

/**
 * @owner mais_tech_excell
 * CLI entry point
 */
async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const timeout = (() => {
    const idx = args.indexOf('--timeout');
    return idx >= 0 ? parseInt(args[idx + 1], 10) : DEFAULT_CONFIG.timeout;
  })();

  if (args.includes('--health')) {
    const health = await healthCheck();
    console.log(JSON.stringify(health, null, 2));
    process.exit(health.status === 'healthy' ? 0 : 1);
  }

  if (args.includes('--last')) {
    const last = await getLastAudit();
    if (last) {
      console.log(JSON.stringify(last, null, 2));
    } else {
      console.log('No previous audit found');
      process.exit(1);
    }
    process.exit(0);
  }

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
MAIS+ Autonomous Audit Engine v1.0.0

Usage:
  node audit-engine.js [OPTIONS]

Options:
  --dry-run          Execute without saving results
  --timeout <MS>     Timeout in milliseconds (default: 60000)
  --health           Run health check only
  --last             Show last audit results
  --help, -h         Show this help

Examples:
  node audit-engine.js
  node audit-engine.js --dry-run --timeout 30000
  node audit-engine.js --health
`);
    process.exit(0);
  }

  try {
    const result = await executeAutonomousAudit({ dryRun, timeout });
    console.log(`\n[AUDIT-ENGINE] Success: Grade ${result.grade} (${result.score}/100)`);

    if (result.issues && result.issues.length > 0) {
      console.log(`[AUDIT-ENGINE] Issues found: ${result.issues.length}`);
      result.issues.slice(0, 5).forEach(issue => {
        console.log(`  - [${issue.severity}] ${issue.message}`);
      });
    }

    process.exit(0);

  } catch (e) {
    console.error(`[AUDIT-ENGINE] Fatal: ${e.message}`);
    if (e.stdout) console.error('[AUDIT-ENGINE] STDOUT:', e.stdout);
    if (e.stderr) console.error('[AUDIT-ENGINE] STDERR:', e.stderr);
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  executeAutonomousAudit,
  healthCheck,
  getLastAudit,
  DEFAULT_CONFIG
};
