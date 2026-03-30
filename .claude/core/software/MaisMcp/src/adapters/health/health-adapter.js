'use strict';
/**
 * MaisMcp - HealthAdapter
 * Implements HealthCheckPort via subprocess (framework-health.js).
 * Uses subprocess-runner.js for process isolation and timeout enforcement.
 */

const path = require('path');
const { spawnWithTimeout } = require('../../shared/subprocess-runner');
const { createAdapterError } = require('../../domain/errors');

// Resolve project root: 7 levels up from this file
// __dirname = .../MaisMcp/src/adapters/health/
const FRAMEWORK_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');

const HEALTH_SCRIPT = path.join(
  FRAMEWORK_ROOT,
  '.claude',
  'core',
  'scripts',
  'hardening',
  'framework-health.js'
);

const HEALTH_TIMEOUT_MS = 60000;

/**
 * Build args array for framework-health.js invocation.
 *
 * @param {{ checks?: string[], strict?: boolean }} options
 * @returns {string[]}
 */
function buildArgs(options) {
  const checks = options.checks || ['hooks', 'scripts'];
  const checksStr = Array.isArray(checks) ? checks.join(',') : String(checks);

  const args = [
    HEALTH_SCRIPT,
    '--check', checksStr,
    '--output', 'json'
  ];

  if (options.strict) {
    args.push('--strict');
  }

  return args;
}

/**
 * Map parsed health script output to HealthCheckPort result shape.
 *
 * @param {string} gateStatus - Gate status string from parsed health output (e.g. 'PASS')
 * @param {object} byPriority - Finding counts by priority key (P0/P1/P2/P3)
 * @returns {number} Computed numeric score (0-100)
 */
function deriveScore(gateStatus, byPriority) {
  if (gateStatus !== 'PASS') {
    const p0deduct = (byPriority.P0 || 0) * 20;
    const p1deduct = (byPriority.P1 || 0) * 10;
    return Math.max(0, 40 - p0deduct - p1deduct);
  }
  const p2deduct = (byPriority.P2 || 0) * 5;
  const p3deduct = (byPriority.P3 || 0) * 2;
  return Math.max(60, 100 - p2deduct - p3deduct);
}

function deriveGrade(score) {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

function extractFindings(results) {
  const findings = [];
  if (!results || typeof results !== 'object') return findings;

  for (const checkName of Object.keys(results)) {
    const checkResult = results[checkName];
    const issues = checkResult.issues || [];

    for (const issue of issues) {
      findings.push(Object.assign({ source: checkName }, issue));
    }

    const orphanCount = checkResult.summary && checkResult.summary.orphan_count;
    if (orphanCount > 0) {
      findings.push({
        source: checkName,
        code: 'SCRIPTS-ORPHAN-DETECTED',
        severity: 'MEDIUM',
        priority: 'P2',
        message: `${orphanCount} orphan scripts detected`,
        details: { orphan_count: orphanCount }
      });
    }
  }

  return findings;
}

function mapHealthResult(parsed) {
  // framework-health.js outputs: { gate: { status, reason }, summary: { by_priority }, results: {...} }
  const gateStatus = (parsed.gate && parsed.gate.status) || 'UNKNOWN';
  const byPriority = (parsed.summary && parsed.summary.by_priority) || {};

  const score = deriveScore(gateStatus, byPriority);
  const grade = deriveGrade(score);
  const findings = extractFindings(parsed.results);

  return { score, grade, findings };
}

class HealthAdapter {
  /**
   * Run framework health checks via subprocess.
   *
   * @param {{ checks?: string[], strict?: boolean }} options
   * @returns {Promise<{ score: number, grade: string, findings: object[] }>}
   */
  async check(options) {
    const safeOptions = options || {};
    const args = buildArgs(safeOptions);

    let result;
    try {
      result = await spawnWithTimeout('node', args, {
        cwd: FRAMEWORK_ROOT,
        timeout: HEALTH_TIMEOUT_MS,
        parseJson: true
      });
    } catch (err) {
      throw createAdapterError(
        `Health check subprocess failed: ${err.message}`
      );
    }

    return mapHealthResult(result.parsed);
  }
}

module.exports = { HealthAdapter };
