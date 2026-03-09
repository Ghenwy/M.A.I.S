'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Shared Minimum Subphases Rule
 *
 * Canonical threshold used by executor/progress validation to avoid hardcoded limits.
 *
 * Rule:
 *   minimum = max(ceil(total_subphases * 0.80), 5)
 *   if capToTotal=true, minimum is capped to total_subphases to avoid impossible thresholds.
 *
 * @version 1.0.0
 */

/**
 * @owner mais_tech_excell
 * Calculate minimum subphases threshold.
 * @param {number} totalSubphases
 * @param {Object} [options]
 * @param {number} [options.ratio=0.8]
 * @param {number} [options.floor=5]
 * @param {boolean} [options.capToTotal=true]
 * @returns {number}
 */
function calculateMinimumSubphases(totalSubphases, options = {}) {
  const {
    ratio = 0.8,
    floor = 5,
    capToTotal = true
  } = options;

  const total = Number.isFinite(totalSubphases) ? Math.max(0, Math.floor(totalSubphases)) : 0;

  if (total === 0) {
    return 0;
  }

  const minimum = Math.max(Math.ceil(total * ratio), floor);
  return capToTotal ? Math.min(minimum, total) : minimum;
}

/**
 * @owner mais_tech_excell
 * Human-readable rule description.
 * @returns {string}
 */
function getMinimumSubphasesRuleText() {
  return 'max(ceil(total_subphases * 0.80), 5), capped at total_subphases';
}

module.exports = {
  calculateMinimumSubphases,
  getMinimumSubphasesRuleText
};
