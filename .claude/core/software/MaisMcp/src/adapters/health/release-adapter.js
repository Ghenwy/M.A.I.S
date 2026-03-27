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
 * release-gate.js outputs: { metadata, gate: { profile, status, findings, prerequisites }, certification_path }
 * The 'gate' field may be a nested object OR a plain string (future-compat).
 *
 * @param {object} parsed - Raw JSON from release-gate.js
 * @param {string} profile - Profile that was requested
 * @returns {{ gate: string, profile: string, evidence: object[] }}
 */
function mapReleaseResult(parsed, profile) {
  const gateField = parsed.gate;
  let gateStatus;
  let resolvedProfile;
  let evidence;

  if (typeof gateField === 'object' && gateField !== null) {
    gateStatus = gateField.status || 'UNKNOWN';
    resolvedProfile = gateField.profile || parsed.profile || profile;
    evidence = gateField.findings || parsed.evidence || [];
  } else {
    gateStatus = typeof gateField === 'string' ? gateField : (parsed.status || 'UNKNOWN');
    resolvedProfile = parsed.profile || profile;
    evidence = parsed.findings || parsed.evidence || [];
  }

  return {
    gate: typeof gateStatus === 'string' ? gateStatus : 'UNKNOWN',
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
