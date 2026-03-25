'use strict';
/**
 * MaisMcp - ReleaseGateService
 * Use case: orchestrates the ReleaseGatePort to evaluate release readiness.
 * Pure domain logic -- no I/O, no direct dependencies on infrastructure.
 */

const { createValidationError } = require('../errors');

const VALID_PROFILES = ['local', 'ci', 'production'];

class ReleaseGateService {
  /**
   * @param {import('../ports/release-gate-port').ReleaseGatePort} releaseGatePort
   */
  constructor(releaseGatePort) {
    this._releaseGatePort = releaseGatePort;
  }

  /**
   * Evaluate the release gate for a deployment profile.
   *
   * @param {object} options - Evaluation options
   * @param {string} [options.profile='local'] - Gate profile
   * @param {string} [options.trace_id] - Correlation ID
   * @returns {Promise<{ gate: string, profile: string, evidence: object[] }>}
   */
  async evaluate(options) {
    const safeOptions = options || {};
    const traceId = safeOptions.trace_id || 'unset';

    const profile = safeOptions.profile || 'local';

    if (!VALID_PROFILES.includes(profile)) {
      throw createValidationError(
        `profile must be one of: ${VALID_PROFILES.join(', ')}`,
        traceId
      );
    }

    const portResult = await this._releaseGatePort.evaluate({ profile });

    return {
      gate: portResult.gate,
      profile: portResult.profile,
      evidence: portResult.evidence
    };
  }
}

module.exports = { ReleaseGateService };
