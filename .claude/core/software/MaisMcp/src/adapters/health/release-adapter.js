'use strict';
/**
 * MaisMcp - ReleaseAdapter
 * Implements ReleaseGatePort via subprocess (release-gate.js).
 * Uses subprocess-runner.js for process isolation and timeout enforcement.
 */

const path = require('path');
const { spawnWithTimeout } = require('../../shared/subprocess-runner');
const { createAdapterError } = require('../../domain/errors');

// Resolve project root: 7 levels up from this file
// __dirname = .../MaisMcp/src/adapters/health/
const FRAMEWORK_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');

const RELEASE_SCRIPT = path.join(
  FRAMEWORK_ROOT,
  '.claude',
  'core',
  'scripts',
  'hardening',
  'release-gate.js'
);

const RELEASE_TIMEOUT_MS = 120000;

/**
 * Map parsed release-gate output to ReleaseGatePort result shape.
 *
 * @param {object} parsed - Raw JSON from release-gate.js
 * @param {string} profile - Profile that was requested
 * @returns {{ gate: string, profile: string, evidence: object[] }}
 */
function mapReleaseResult(parsed, profile) {
  const gate = parsed.gate || parsed.status || 'UNKNOWN';
  const resolvedProfile = parsed.profile || profile;
  const evidence = parsed.findings || parsed.evidence || [];

  return {
    gate: typeof gate === 'string' ? gate : 'UNKNOWN',
    profile: typeof resolvedProfile === 'string' ? resolvedProfile : profile,
    evidence: Array.isArray(evidence) ? evidence : []
  };
}

class ReleaseAdapter {
  /**
   * Evaluate the release gate via subprocess.
   *
   * @param {{ profile?: string }} options
   * @returns {Promise<{ gate: string, profile: string, evidence: object[] }>}
   */
  async evaluate(options) {
    const safeOptions = options || {};
    const profile = safeOptions.profile || 'local';

    const args = [
      RELEASE_SCRIPT,
      '--profile', profile,
      '--output', 'json'
    ];

    let result;
    try {
      result = await spawnWithTimeout('node', args, {
        cwd: FRAMEWORK_ROOT,
        timeout: RELEASE_TIMEOUT_MS,
        parseJson: true
      });
    } catch (err) {
      throw createAdapterError(
        `Release gate subprocess failed: ${err.message}`
      );
    }

    return mapReleaseResult(result.parsed, profile);
  }
}

module.exports = { ReleaseAdapter };
