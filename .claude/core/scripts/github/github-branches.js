'use strict';
// @owner mais_back_master
// @module github-branches
// @domain github
/**
 * GitHub Branches domain functions (MR-07 prep).
 * Covers: list, get, delete, listStaleBranches.
 *
 * AP-BACK-002: timeout delegated to githubRequest (15s).
 */

const { githubRequest } = require('./github-client');

const MS_PER_DAY = 86400000;

// ============================================
// QUERIES
// ============================================

/**
 * List branches in a repository.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {object} [options]
 * @param {number} [options.limit=30]
 * @returns {Promise<Array>}
 */
async function listBranches(owner, repo, options) {
  try {
    if (!options) options = {};
    const apiPath = `/repos/${owner}/${repo}/branches?per_page=${options.limit || 30}`;
    const result = await githubRequest(apiPath);
    return result.data;
  } catch (err) {
    throw new Error(`listBranches failed: ${err.message}`);
  }
}

/**
 * Get details for a single branch.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string} branchName
 * @returns {Promise<object>}
 */
async function getBranch(owner, repo, branchName) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/branches/${encodeURIComponent(branchName)}`
    );
    return result.data;
  } catch (err) {
    throw new Error(`getBranch failed: ${err.message}`);
  }
}

/**
 * List branches whose source PRs were merged more than N days ago.
 * Useful for branch hygiene (MR-07).
 *
 * @param {string} owner
 * @param {string} repo
 * @param {number} [days=10] - Threshold in days
 * @returns {Promise<Array<{branchName, mergedAt, daysAgo, prNumber, prTitle}>>}
 */
async function listStaleBranches(owner, repo, days) {
  try {
    const threshold = days !== undefined ? days : 10;
    const cutoff = new Date(Date.now() - threshold * MS_PER_DAY);

    const result = await githubRequest(
      `/repos/${owner}/${repo}/pulls?state=closed&per_page=50`
    );
    const closedPRs = Array.isArray(result.data) ? result.data : [];

    const stale = [];
    for (const pr of closedPRs) {
      if (!pr.merged_at) continue;
      const mergedAt = new Date(pr.merged_at);
      if (mergedAt >= cutoff) continue;
      const daysAgo = Math.floor((Date.now() - mergedAt.getTime()) / MS_PER_DAY);
      stale.push({
        branchName: pr.head.ref,
        mergedAt: pr.merged_at,
        daysAgo: daysAgo,
        prNumber: pr.number,
        prTitle: pr.title
      });
    }
    return stale;
  } catch (err) {
    throw new Error(`listStaleBranches failed: ${err.message}`);
  }
}

// ============================================
// MUTATIONS
// ============================================

/**
 * Delete a branch by name.
 * Uses the git refs API endpoint.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string} branchName
 * @returns {Promise<boolean>}
 */
async function deleteBranch(owner, repo, branchName) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/git/refs/heads/${encodeURIComponent(branchName)}`,
      'DELETE'
    );
    return result.status === 204;
  } catch (err) {
    throw new Error(`deleteBranch failed: ${err.message}`);
  }
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  listBranches,
  getBranch,
  listStaleBranches,
  deleteBranch
};
