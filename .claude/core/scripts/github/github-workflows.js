'use strict';
// @owner mais_back_master
// @module github-workflows
// @domain github
/**
 * GitHub Workflow domain functions.
 * Wraps GitHub Actions API: workflows, runs, jobs, logs.
 *
 * AP-BACK-002: timeout delegated to githubRequest (15s).
 * getJobLogs handles 302 redirect to signed S3 URL via github-client.
 */

const { githubRequest } = require('./github-client');

// ============================================
// WORKFLOW QUERIES
// ============================================

/**
 * List all workflows in a repository.
 *
 * @param {string} owner
 * @param {string} repo
 * @returns {Promise<object>} GitHub API response data
 */
async function listWorkflows(owner, repo) {
  try {
    const result = await githubRequest(`/repos/${owner}/${repo}/actions/workflows`);
    return result.data;
  } catch (err) {
    throw new Error(`listWorkflows failed: ${err.message}`);
  }
}

/**
 * List workflow runs with optional filters.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {object} [options]
 * @param {number} [options.limit=20]
 * @param {string} [options.status]
 * @param {string} [options.branch]
 * @returns {Promise<object>}
 */
async function listRuns(owner, repo, options) {
  try {
    if (!options) options = {};
    let apiPath = `/repos/${owner}/${repo}/actions/runs?per_page=${options.limit || 20}`;
    if (options.status) apiPath += `&status=${encodeURIComponent(options.status)}`;
    if (options.branch) apiPath += `&branch=${encodeURIComponent(options.branch)}`;

    const result = await githubRequest(apiPath);
    return result.data;
  } catch (err) {
    throw new Error(`listRuns failed: ${err.message}`);
  }
}

/**
 * Get details for a specific workflow run.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} runId
 * @returns {Promise<object>}
 */
async function getRun(owner, repo, runId) {
  try {
    const result = await githubRequest(`/repos/${owner}/${repo}/actions/runs/${runId}`);
    return result.data;
  } catch (err) {
    throw new Error(`getRun failed: ${err.message}`);
  }
}

/**
 * Get jobs for a workflow run.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} runId
 * @returns {Promise<object>}
 */
async function getRunJobs(owner, repo, runId) {
  try {
    const result = await githubRequest(`/repos/${owner}/${repo}/actions/runs/${runId}/jobs`);
    return result.data;
  } catch (err) {
    throw new Error(`getRunJobs failed: ${err.message}`);
  }
}

/**
 * Get raw log text for a workflow job.
 * GitHub returns 302 to a signed S3 URL — the redirect is followed
 * transparently by githubRequest.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} jobId
 * @returns {Promise<string>} Raw log text
 */
async function getJobLogs(owner, repo, jobId) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/actions/jobs/${jobId}/logs`
    );
    // After redirect resolution, data is the raw text string
    return typeof result.data === 'string' ? result.data : JSON.stringify(result.data);
  } catch (err) {
    throw new Error(`getJobLogs failed: ${err.message}`);
  }
}

// ============================================
// WORKFLOW MUTATIONS
// ============================================

/**
 * Trigger a re-run of a workflow run.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} runId
 * @returns {Promise<boolean>}
 */
async function rerunWorkflow(owner, repo, runId) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/actions/runs/${runId}/rerun`,
      'POST'
    );
    return result.status === 201;
  } catch (err) {
    throw new Error(`rerunWorkflow failed: ${err.message}`);
  }
}

/**
 * Cancel an in-progress workflow run.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string|number} runId
 * @returns {Promise<boolean>}
 */
async function cancelRun(owner, repo, runId) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/actions/runs/${runId}/cancel`,
      'POST'
    );
    return result.status === 202;
  } catch (err) {
    throw new Error(`cancelRun failed: ${err.message}`);
  }
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  listWorkflows,
  listRuns,
  getRun,
  getRunJobs,
  getJobLogs,
  rerunWorkflow,
  cancelRun
};
