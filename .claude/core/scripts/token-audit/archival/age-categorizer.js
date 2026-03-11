'use strict';
/**
 * @owner mais_tech_excell
 * age-categorizer.js - Session Age Categorization
 * v1.0.0
 *
 * Categorizes session files by age for archival decisions.
 * Part of the Smart Session Archival System.
 *
 * Categories:
 *   FRESH:   < 7 days (keep)
 *   RECENT:  7-30 days (keep, mark for review)
 *   AGED:    30-90 days (archive candidate)
 *   STALE:   > 90 days (archive priority)
 */

const CATEGORIES = {
  FRESH: { maxDays: 7, color: 'mais-green', action: 'keep' },
  RECENT: { maxDays: 30, color: 'mais-lime', action: 'review' },
  AGED: { maxDays: 90, color: 'mais-sky', action: 'archive-candidate' },
  STALE: { maxDays: Infinity, color: 'mais-navy', action: 'archive-priority' }
};

/**
 * Categorize a session by its age in days
 *
 * @param {number} ageInDays - Age of the session file in days
 * @returns {string} Category name (FRESH, RECENT, AGED, STALE)
 */
function categorize(ageInDays) {
  if (ageInDays < 0) {
    throw new Error('ARCHIVE-AGE-001: Age cannot be negative');
  }

  if (ageInDays <= CATEGORIES.FRESH.maxDays) {
    return 'FRESH';
  } else if (ageInDays <= CATEGORIES.RECENT.maxDays) {
    return 'RECENT';
  } else if (ageInDays <= CATEGORIES.AGED.maxDays) {
    return 'AGED';
  } else {
    return 'STALE';
  }
}

/**
 * Get category configuration
 *
 * @param {string} category - Category name
 * @returns {object} Category config with maxDays, color, action
 */
function getCategoryConfig(category) {
  return CATEGORIES[category] || null;
}

/**
 * Get color for UI display
 *
 * @param {string} category - Category name
 * @returns {string} MAIS+ color code
 */
function getCategoryColor(category) {
  const config = getCategoryConfig(category);
  return config ? config.color : 'mais-sky';
}

/**
 * Get action for category
 *
 * @param {string} category - Category name
 * @returns {string} Action (keep, review, archive-candidate, archive-priority)
 */
function getCategoryAction(category) {
  const config = getCategoryConfig(category);
  return config ? config.action : 'keep';
}

/**
 * Get all category definitions
 *
 * @returns {object} All categories with their configurations
 */
function getAllCategories() {
  return { ...CATEGORIES };
}

/**
 * Check if category should be archived
 *
 * @param {string} category - Category name
 * @returns {boolean} True if category is a candidate for archival
 */
function shouldArchiveCategory(category) {
  const action = getCategoryAction(category);
  return action === 'archive-candidate' || action === 'archive-priority';
}

/**
 * Get category statistics
 *
 * @param {Array} files - Array of file objects with age_days property
 * @returns {object} Statistics by category
 */
function getCategoryStats(files) {
  const stats = {
    FRESH: 0,
    RECENT: 0,
    AGED: 0,
    STALE: 0,
    total: 0,
    archivable: 0
  };

  for (const file of files) {
    const category = categorize(file.age_days);
    stats[category]++;
    stats.total++;

    if (shouldArchiveCategory(category)) {
      stats.archivable++;
    }
  }

  return stats;
}

module.exports = {
  categorize,
  getCategoryConfig,
  getCategoryColor,
  getCategoryAction,
  getAllCategories,
  shouldArchiveCategory,
  getCategoryStats
};
