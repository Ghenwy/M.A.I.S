'use strict';
// @owner mais_back_master
// @module github-milestones
// @domain github
/**
 * GitHub Milestones domain functions (G-13).
 * Covers: list, create, get, close, delete.
 *
 * AP-BACK-002: timeout delegated to githubRequest (15s).
 */

const { githubRequest } = require('./github-client');

// ============================================
// QUERIES
// ============================================

/**
 * List milestones in a repository.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {object} [options]
 * @param {string} [options.state='open']
 * @param {number} [options.limit=20]
 * @returns {Promise<Array>}
 */
async function listMilestones(owner, repo, options) {
  try {
    if (!options) options = {};
    const apiPath = `/repos/${owner}/${repo}/milestones`
      + `?state=${options.state || 'open'}`
      + `&per_page=${options.limit || 20}`;

    const result = await githubRequest(apiPath);
    return result.data;
  } catch (err) {
    throw new Error(`listMilestones failed: ${err.message}`);
  }
}

/**
 * Get a single milestone by number.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} milestoneNumber
 * @returns {Promise<object>}
 */
async function getMilestone(owner, repo, milestoneNumber) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/milestones/${milestoneNumber}`
    );
    return result.data;
  } catch (err) {
    throw new Error(`getMilestone failed: ${err.message}`);
  }
}

// ============================================
// MUTATIONS
// ============================================

/**
 * Create a new milestone.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string} title
 * @param {object} [options]
 * @param {string} [options.due_on] - ISO 8601 date string
 * @param {string} [options.description]
 * @returns {Promise<object>}
 */
async function createMilestone(owner, repo, title, options) {
  try {
    if (!options) options = {};
    const body = { title: title };
    if (options.due_on) body.due_on = options.due_on;
    if (options.description) body.description = options.description;

    const result = await githubRequest(
      `/repos/${owner}/${repo}/milestones`,
      'POST',
      body
    );
    return result.data;
  } catch (err) {
    throw new Error(`createMilestone failed: ${err.message}`);
  }
}

/**
 * Close a milestone (set state to closed).
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} milestoneNumber
 * @returns {Promise<object>}
 */
async function closeMilestone(owner, repo, milestoneNumber) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/milestones/${milestoneNumber}`,
      'PATCH',
      { state: 'closed' }
    );
    return result.data;
  } catch (err) {
    throw new Error(`closeMilestone failed: ${err.message}`);
  }
}

/**
 * Delete a milestone permanently.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} milestoneNumber
 * @returns {Promise<boolean>}
 */
async function deleteMilestone(owner, repo, milestoneNumber) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/milestones/${milestoneNumber}`,
      'DELETE'
    );
    return result.status === 204;
  } catch (err) {
    throw new Error(`deleteMilestone failed: ${err.message}`);
  }
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  listMilestones,
  getMilestone,
  createMilestone,
  closeMilestone,
  deleteMilestone
};
