'use strict';
/**
 * MaisMcp - HealthCheckService
 * Use case: orchestrates the HealthCheckPort to run framework health checks.
 * Pure domain logic -- no I/O, no direct dependencies on infrastructure.
 */

const { createValidationError } = require('../errors');

const VALID_CHECKS = ['hooks', 'scripts', 'agents', 'memory', 'cleancode', 'all'];

class HealthCheckService {
  /**
   * @param {import('../ports/health-check-port').HealthCheckPort} healthCheckPort
   */
  constructor(healthCheckPort) {
    this._healthCheckPort = healthCheckPort;
  }

  /**
   * Run framework health checks.
   *
   * @param {object} options - Check options
   * @param {string[]} [options.checks] - Checks to run (default: ['hooks','scripts'])
   * @param {boolean} [options.strict=false] - Strict mode
   * @param {string} [options.trace_id] - Correlation ID
   * @returns {Promise<{ score: number, grade: string, findings: object[] }>}
   */
  async check(options) {
    const safeOptions = options || {};
    const traceId = safeOptions.trace_id || 'unset';

    const checks = safeOptions.checks || ['hooks', 'scripts'];

    if (!Array.isArray(checks)) {
      throw createValidationError('checks must be an array of strings', traceId);
    }

    for (const checkName of checks) {
      if (typeof checkName !== 'string' || checkName.trim().length === 0) {
        throw createValidationError('each check must be a non-empty string', traceId);
      }
    }

    const strict = safeOptions.strict === true;

    const portResult = await this._healthCheckPort.check({
      checks,
      strict
    });

    return {
      score: portResult.score,
      grade: portResult.grade,
      findings: portResult.findings
    };
  }
}

module.exports = { HealthCheckService };
