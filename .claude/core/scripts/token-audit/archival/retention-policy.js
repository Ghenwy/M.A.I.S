'use strict';
/**
 * @owner mais_tech_excell
 * retention-policy.js - Archival Retention Policy Engine
 * v1.0.0
 *
 * Defines retention policies for session archival.
 * Three modes: conservative, balanced (default), aggressive.
 *
 * Usage:
 *   shouldArchive(file, 'balanced')  // Returns boolean
 *   getPolicyConfig('aggressive')    // Returns thresholds
 */

const POLICIES = {
  conservative: {
    name: 'conservative',
    description: 'Archive only sessions older than 90 days',
    minAgeDays: 90,
    maxAgeDays: Infinity,
    color: 'mais-green',
    riskLevel: 'LOW'
  },
  balanced: {
    name: 'balanced',
    description: 'Archive sessions older than 30 days (recommended)',
    minAgeDays: 30,
    maxAgeDays: Infinity,
    color: 'mais-lime',
    riskLevel: 'MEDIUM'
  },
  aggressive: {
    name: 'aggressive',
    description: 'Archive sessions older than 7 days',
    minAgeDays: 7,
    maxAgeDays: Infinity,
    color: 'mais-navy',
    riskLevel: 'HIGH'
  }
};

/**
 * Validate policy name
 *
 * @param {string} policy - Policy name to validate
 * @returns {boolean} True if policy exists
 */
function isValidPolicy(policy) {
  return Object.keys(POLICIES).includes(policy);
}

/**
 * Get policy configuration
 *
 * @param {string} policyName - Policy name (conservative, balanced, aggressive)
 * @returns {object} Policy configuration
 * @throws {Error} If policy is invalid
 */
function getPolicyConfig(policyName = 'balanced') {
  if (!isValidPolicy(policyName)) {
    throw new Error(`ARCHIVE-POLICY-001: Invalid policy '${policyName}'. Valid: ${Object.keys(POLICIES).join(', ')}`);
  }

  return { ...POLICIES[policyName] };
}

/**
 * Check if a file should be archived based on policy
 *
 * @param {object} file - File object with age_days property
 * @param {string} policyName - Policy name to apply
 * @returns {boolean} True if file should be archived
 */
function shouldArchive(file, policyName = 'balanced') {
  if (!file || typeof file.age_days !== 'number') {
    throw new Error('ARCHIVE-POLICY-002: File must have age_days property');
  }

  const policy = getPolicyConfig(policyName);
  return file.age_days >= policy.minAgeDays;
}

/**
 * Filter files for archival based on policy
 *
 * @param {Array} files - Array of file objects with age_days property
 * @param {string} policyName - Policy name to apply
 * @returns {Array} Files that should be archived
 */
function filterFilesForArchive(files, policyName = 'balanced') {
  if (!Array.isArray(files)) {
    throw new Error('ARCHIVE-POLICY-003: Files must be an array');
  }

  return files.filter(file => shouldArchive(file, policyName));
}

/**
 * Get all available policy names
 *
 * @returns {Array} Array of policy names
 */
function getAvailablePolicies() {
  return Object.keys(POLICIES);
}

/**
 * Get policy summary for display
 *
 * @param {string} policyName - Policy name
 * @returns {object} Summary with name, description, minAgeDays
 */
function getPolicySummary(policyName = 'balanced') {
  const policy = getPolicyConfig(policyName);
  return {
    name: policy.name,
    description: policy.description,
    minAgeDays: policy.minAgeDays,
    color: policy.color,
    riskLevel: policy.riskLevel
  };
}

/**
 * Calculate archival statistics for a policy
 *
 * @param {Array} files - Array of file objects with age_days property
 * @param {string} policyName - Policy name to apply
 * @returns {object} Statistics with total, toArchive, toKeep, percentage
 */
function calculateArchiveStats(files, policyName = 'balanced') {
  if (!Array.isArray(files)) {
    throw new Error('ARCHIVE-POLICY-004: Files must be an array');
  }

  const toArchive = filterFilesForArchive(files, policyName);
  const total = files.length;
  const toKeep = total - toArchive.length;
  const percentage = total > 0 ? ((toArchive.length / total) * 100).toFixed(1) : '0.0';

  return {
    total,
    toArchive: toArchive.length,
    toKeep,
    percentage: `${percentage}%`,
    policy: getPolicySummary(policyName)
  };
}

module.exports = {
  POLICIES,
  isValidPolicy,
  getPolicyConfig,
  shouldArchive,
  filterFilesForArchive,
  getAvailablePolicies,
  getPolicySummary,
  calculateArchiveStats
};
