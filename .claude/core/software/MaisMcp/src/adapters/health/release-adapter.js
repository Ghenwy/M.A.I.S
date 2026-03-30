'use strict';
/**
 * MaisMcp - ReleaseAdapter
 * Implements ReleaseGatePort via subprocess (release-gate.js).
 * Uses subprocess-runner.js for process isolation and timeout enforcement.
 */

const path = require('path');
const { spawnWithTimeout } = require('../../shared/subprocess-runner');
const { createAdapterError } = require('../../domain/errors');
const { RELEASE_GATE_TIMEOUT_MS } = require('../../shared/constants');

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


/**
 * Extract and normalize gate status and profile from parsed release-gate output.
 * Handles both nested object and plain string formats.
 *
 * @param {object} parsed - Raw JSON from release-gate.js
 * @param {string} gateField - The parsed.gate field (object or string)
 * @param {string} profile - Profile that was requested
 * @returns {{ status: string, profile: string }}
 */
function extractGateStatus(parsed, gateField, profile) {
  let status;
  let resolvedProfile;

  const isGateObject = typeof gateField === 'object' && gateField !== null;
  if (isGateObject) {
    status = gateField.status || 'UNKNOWN';
  } else {
    status = typeof gateField === 'string' ? gateField : (parsed.status || 'UNKNOWN');
  }

  if (isGateObject) {
    resolvedProfile = gateField.profile || parsed.profile || profile;
  } else {
    resolvedProfile = parsed.profile || profile;
  }

  const normalizedStatus = typeof status === 'string' ? status : 'UNKNOWN';
  const normalizedProfile = typeof resolvedProfile === 'string' ? resolvedProfile : profile;

  return {
    status: normalizedStatus,
    profile: normalizedProfile
  };
}

/**
 * Extract evidence/findings array from parsed release-gate output.
 * Normalizes array format and handles missing fields.
 *
 * @param {object} parsed - Raw JSON from release-gate.js
 * @param {*} gateField - The parsed.gate field (object or string)
 * @returns {object[]}
 */
function extractEvidence(parsed, gateField) {
  let evidence;

  const isGateObject = typeof gateField === 'object' && gateField !== null;
  if (isGateObject) {
    evidence = gateField.findings || parsed.evidence || [];
  } else {
    evidence = parsed.findings || parsed.evidence || [];
  }

  const normalizedEvidence = Array.isArray(evidence) ? evidence : [];
  return normalizedEvidence;
}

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
  const gateStatus = extractGateStatus(parsed, gateField, profile);
  const evidence = extractEvidence(parsed, gateField);

  return {
    gate: gateStatus.status,
    profile: gateStatus.profile,
    evidence: evidence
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
        timeout: RELEASE_GATE_TIMEOUT_MS,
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
