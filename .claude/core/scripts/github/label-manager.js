'use strict';
// @owner mais_back_master
// @module label-manager
// @domain github
/**
 * label-manager.js -- G-03 + G-05
 * Label color sync from MAIS+ BrandBook + batch issue labelling.
 *
 * BrandBook colors (from MAIS-brandbook.md):
 *   mais-navy #0B0B45, mais-blue #1E90FF, mais-green #32CD32,
 *   mais-lime #7FFF00.
 * GitHub label colors: 6-char hex WITHOUT '#'.
 *
 * SEC-TOKEN-001: no token values logged.
 * AP-BACK-002: timeout delegated to githubRequest (15s).
 */

const { githubRequest } = require('./github-client');

// MAIS+ BrandBook label color map (GitHub hex, no '#')
const LABEL_COLOR_MAP = {
  'bug':             'D73A4A',
  'enhancement':     '0075CA',
  'feat':            '1E90FF',
  'feature':         '1E90FF',
  'chore':           'E4E669',
  'docs':            '0E8A16',
  'documentation':   '0E8A16',
  'security':        'E4A50C',
  'test':            '7057FF',
  'refactor':        '1D76DB',
  'performance':     'F9D0C4',
  'needs-triage':    'EEEEEE',
  'priority:P0':     'D73A4A',
  'priority:P1':     'E4A50C',
  'priority:P2':     '0075CA',
  'priority:P3':     'EEEEEE',
  'wontfix':         'FFFFFF',
  'duplicate':       'CFD3D7',
  'good first issue':'7057FF',
  'help wanted':     '008672'
};

// ============================================
// HELPERS
// ============================================

/**
 * Build a map of existing labels keyed by name.
 * @param {string} owner
 * @param {string} repo
 * @returns {Promise<object>}
 */
async function fetchExistingLabels(owner, repo) {
  const res = await githubRequest('/repos/' + owner + '/' + repo + '/labels?per_page=100');
  const map = {};
  const list = Array.isArray(res.data) ? res.data : [];
  for (const l of list) map[l.name] = l;
  return map;
}

/**
 * Decide action for a single label entry.
 * Pure function -- no I/O.
 * @param {string} name
 * @param {string} color
 * @param {object} existingMap
 * @returns {'create'|'update'|'skip'}
 */
function decideLabelAction(name, color, existingMap) {
  if (!existingMap[name]) return 'create';
  if (existingMap[name].color.toUpperCase() !== color.toUpperCase()) return 'update';
  return 'skip';
}

// ============================================
// CORE FUNCTIONS
// ============================================

/**
 * Sync repo labels to match MAIS+ BrandBook colors.
 * Creates or updates labels that are in LABEL_COLOR_MAP.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {object} [options]
 * @param {boolean} [options.dryRun=false]
 * @returns {Promise<{ created, updated, skipped, labels }>}
 */
async function syncLabels(owner, repo, options) {
  try {
    const dryRun = (options && options.dryRun) || false;
    const existingMap = await fetchExistingLabels(owner, repo);

    let created = 0, updated = 0, skipped = 0;
    const results = [];

    for (const [name, color] of Object.entries(LABEL_COLOR_MAP)) {
      const action = decideLabelAction(name, color, existingMap);

      if (action === 'create') {
        if (!dryRun) {
          await githubRequest('/repos/' + owner + '/' + repo + '/labels', 'POST', { name, color });
        }
        created++;
        results.push({ action: 'created', name, color, dryRun });

      } else if (action === 'update') {
        if (!dryRun) {
          await githubRequest(
            '/repos/' + owner + '/' + repo + '/labels/' + encodeURIComponent(name),
            'PATCH',
            { color }
          );
        }
        updated++;
        results.push({ action: 'updated', name, color, dryRun });

      } else {
        skipped++;
        results.push({ action: 'skipped', name, color });
      }
    }

    return { created, updated, skipped, labels: results };
  } catch (err) {
    throw new Error(`syncLabels failed: ${err.message}`);
  }
}

/**
 * Apply a label to all open (or filtered) issues that do not already have it.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string} label - Label name to apply
 * @param {object} [filter] - { state: 'open'|'closed'|'all' }
 * @returns {Promise<{ labeled, issues }>}
 */
async function batchLabel(owner, repo, label, filter) {
  try {
    const state = (filter && filter.state) || 'open';
    const res = await githubRequest(
      '/repos/' + owner + '/' + repo + '/issues?state=' + state + '&per_page=50'
    );
    const issues = Array.isArray(res.data) ? res.data : [];

    const labeled = [];
    for (const issue of issues) {
      const hasLabel = issue.labels && issue.labels.some(l => l.name === label);
      if (!hasLabel) {
        await githubRequest(
          '/repos/' + owner + '/' + repo + '/issues/' + issue.number + '/labels',
          'POST',
          { labels: [label] }
        );
        labeled.push(issue.number);
      }
    }

    return { labeled: labeled.length, issues: labeled };
  } catch (err) {
    throw new Error(`batchLabel failed: ${err.message}`);
  }
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  syncLabels,
  batchLabel,
  LABEL_COLOR_MAP
};
