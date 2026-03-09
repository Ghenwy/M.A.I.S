'use strict';
// @owner mais_back_master
// @module github-issues
// @domain github
/**
 * GitHub Issues domain functions.
 * Covers: list, create, close, comment, update, label.
 *
 * AP-BACK-002: timeout delegated to githubRequest (15s).
 * SEC-TOKEN-001: no token values in logs.
 */

const { githubRequest } = require('./github-client');

// ============================================
// QUERIES
// ============================================

/**
 * List issues in a repository.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {object} [options]
 * @param {string} [options.state='open'] - open | closed | all
 * @param {number} [options.limit=20]
 * @param {string} [options.labels] - Comma-separated label names
 * @returns {Promise<Array>}
 */
async function listIssues(owner, repo, options) {
  try {
    if (!options) options = {};
    let apiPath = `/repos/${owner}/${repo}/issues`
      + `?state=${options.state || 'open'}`
      + `&per_page=${options.limit || 20}`;

    if (options.labels) {
      apiPath += `&labels=${encodeURIComponent(options.labels)}`;
    }

    const result = await githubRequest(apiPath);
    return result.data;
  } catch (err) {
    throw new Error(`listIssues failed: ${err.message}`);
  }
}

// ============================================
// MUTATIONS
// ============================================

/**
 * Create a new issue.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string} title
 * @param {string} body
 * @param {object} [options]
 * @param {string[]|string} [options.labels]
 * @param {string[]|string} [options.assignees]
 * @returns {Promise<object>} Created issue data
 */
async function createIssue(owner, repo, title, body, options) {
  try {
    if (!options) options = {};
    const issueData = { title: title, body: body || '' };

    if (options.labels) {
      issueData.labels = Array.isArray(options.labels)
        ? options.labels
        : options.labels.split(',').map(l => l.trim());
    }

    if (options.assignees) {
      issueData.assignees = Array.isArray(options.assignees)
        ? options.assignees
        : options.assignees.split(',').map(a => a.trim());
    }

    const result = await githubRequest(
      `/repos/${owner}/${repo}/issues`, 'POST', issueData
    );
    return result.data;
  } catch (err) {
    throw new Error(`createIssue failed: ${err.message}`);
  }
}

/**
 * Close an issue.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} issueNumber
 * @returns {Promise<object>}
 */
async function closeIssue(owner, repo, issueNumber) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/issues/${issueNumber}`,
      'PATCH',
      { state: 'closed' }
    );
    return result.data;
  } catch (err) {
    throw new Error(`closeIssue failed: ${err.message}`);
  }
}

/**
 * Add a comment to an issue or PR.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} issueNumber
 * @param {string} body
 * @returns {Promise<object>}
 */
async function addComment(owner, repo, issueNumber, body) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/issues/${issueNumber}/comments`,
      'POST',
      { body: body }
    );
    return result.data;
  } catch (err) {
    throw new Error(`addComment failed: ${err.message}`);
  }
}

/**
 * Generic PATCH update for an issue (title, body, state, assignees, milestone).
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} issueNumber
 * @param {object} data - Fields to update
 * @returns {Promise<object>}
 */
async function updateIssue(owner, repo, issueNumber, data) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/issues/${issueNumber}`,
      'PATCH',
      data
    );
    return result.data;
  } catch (err) {
    throw new Error(`updateIssue failed: ${err.message}`);
  }
}

/**
 * Set labels on an issue (replaces existing labels).
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} issueNumber
 * @param {string[]} labels
 * @returns {Promise<Array>}
 */
async function labelIssue(owner, repo, issueNumber, labels) {
  try {
    const labelList = Array.isArray(labels) ? labels : [labels];
    const result = await githubRequest(
      `/repos/${owner}/${repo}/issues/${issueNumber}/labels`,
      'PUT',
      { labels: labelList }
    );
    return result.data;
  } catch (err) {
    throw new Error(`labelIssue failed: ${err.message}`);
  }
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  listIssues,
  createIssue,
  closeIssue,
  addComment,
  updateIssue,
  labelIssue
};
