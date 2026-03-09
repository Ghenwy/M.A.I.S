'use strict';
// @owner mais_back_master
// @module github-prs
// @domain github
/**
 * GitHub Pull Requests domain functions.
 * Covers: list, create (with default-branch detection), get, merge.
 *
 * G-01: createPR uses getDefaultBranch instead of hardcoded 'main'.
 * AP-BACK-002: timeout delegated to githubRequest (15s).
 */

const { githubRequest, getDefaultBranch } = require('./github-client');

// ============================================
// QUERIES
// ============================================

/**
 * List pull requests in a repository.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {object} [options]
 * @param {string} [options.state='open']
 * @param {number} [options.limit=20]
 * @param {string} [options.base]
 * @param {string} [options.head]
 * @returns {Promise<Array>}
 */
async function listPRs(owner, repo, options) {
  try {
    if (!options) options = {};
    let apiPath = `/repos/${owner}/${repo}/pulls`
      + `?state=${options.state || 'open'}`
      + `&per_page=${options.limit || 20}`;

    if (options.base) apiPath += `&base=${encodeURIComponent(options.base)}`;
    if (options.head) apiPath += `&head=${encodeURIComponent(options.head)}`;

    const result = await githubRequest(apiPath);
    return result.data;
  } catch (err) {
    throw new Error(`listPRs failed: ${err.message}`);
  }
}

/**
 * Get details for a single pull request.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} prNumber
 * @returns {Promise<object>}
 */
async function getPR(owner, repo, prNumber) {
  try {
    const result = await githubRequest(`/repos/${owner}/${repo}/pulls/${prNumber}`);
    return result.data;
  } catch (err) {
    throw new Error(`getPR failed: ${err.message}`);
  }
}

// ============================================
// MUTATIONS
// ============================================

/**
 * Create a pull request.
 * If base is not provided, detects the repository default branch (G-01).
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string} title
 * @param {string} head - Source branch
 * @param {string|null} base - Target branch (null = auto-detect)
 * @param {string} body
 * @returns {Promise<object>} Created PR data
 */
async function createPR(owner, repo, title, head, base, body) {
  try {
    const targetBase = base || await getDefaultBranch(owner, repo);

    const result = await githubRequest(
      `/repos/${owner}/${repo}/pulls`,
      'POST',
      {
        title: title,
        head: head,
        base: targetBase,
        body: body || ''
      }
    );
    return result.data;
  } catch (err) {
    throw new Error(`createPR failed: ${err.message}`);
  }
}

/**
 * Merge a pull request.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} prNumber
 * @param {object} [options]
 * @param {string} [options.mergeMethod='squash']
 * @param {string} [options.commitTitle]
 * @returns {Promise<object>}
 */
async function mergePR(owner, repo, prNumber, options) {
  try {
    if (!options) options = {};
    const result = await githubRequest(
      `/repos/${owner}/${repo}/pulls/${prNumber}/merge`,
      'PUT',
      {
        commit_title: options.commitTitle || `Merge PR #${prNumber}`,
        merge_method: options.mergeMethod || 'squash'
      }
    );
    return result.data;
  } catch (err) {
    throw new Error(`mergePR failed: ${err.message}`);
  }
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  listPRs,
  createPR,
  getPR,
  mergePR
};
