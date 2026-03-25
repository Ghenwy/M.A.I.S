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
 * @param {object} parsed - Raw JSON from framework-health.js
 * @returns {{ score: number, grade: string, findings: object[] }}
 */
function mapHealthResult(parsed) {
  const score = parsed.score || parsed.health_score || 0;
  const grade = parsed.grade || 'UNKNOWN';
  const findings = parsed.findings || parsed.checks || [];

  return {
    score: typeof score === 'number' ? score : 0,
    grade: typeof grade === 'string' ? grade : 'UNKNOWN',
    findings: Array.isArray(findings) ? findings : []
  };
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
