'use strict';
// @owner mais_back_master
// @module velocity-calculator
// @domain github
/**
 * velocity-calculator.js — DORA metrics + issue velocity for GitHub repos.
 *
 * Exports:
 *   computeDORA(owner, repo)         -> DORA metrics object
 *   computeIssueVelocity(owner, repo) -> weekly open/close activity
 *
 * AP-BACK-002: all HTTP delegated to githubRequest (15s timeout).
 * SEC-TOKEN-001: token values never logged or returned.
 * Design: individual metric failures are caught and return partial data.
 */

const { githubRequest } = require('./github-client');
const { listRuns } = require('./github-workflows');

const MS_PER_DAY = 86400000;
const DAYS_30 = 30 * MS_PER_DAY;
const NEUTRAL_DAYS = 0;

// ============================================================
// DORA METRIC HELPERS
// ============================================================

/**
 * Count releases published in the last 30 days.
 * @param {string} owner
 * @param {string} repo
 * @returns {Promise<number>}
 */
async function fetchDeploymentFrequency(owner, repo) {
  const result = await githubRequest(
    `/repos/${owner}/${repo}/releases?per_page=30`
  );
  const releases = Array.isArray(result.data) ? result.data : [];
  const cutoff = Date.now() - DAYS_30;
  return releases.filter(r => {
    const ts = r.published_at || r.created_at;
    return ts && new Date(ts).getTime() > cutoff;
  }).length;
}

/**
 * Average days from PR creation to merge across last 20 closed PRs.
 * @param {string} owner
 * @param {string} repo
 * @returns {Promise<number>} average days (0 if no merged PRs)
 */
async function fetchLeadTime(owner, repo) {
  const result = await githubRequest(
    `/repos/${owner}/${repo}/pulls?state=closed&per_page=20`
  );
  const prs = Array.isArray(result.data) ? result.data : [];
  const merged = prs.filter(p => p.merged_at);
  if (!merged.length) return NEUTRAL_DAYS;

  const totalDays = merged.reduce((sum, pr) => {
    const days = (new Date(pr.merged_at) - new Date(pr.created_at)) / MS_PER_DAY;
    return sum + days;
  }, 0);
  return parseFloat((totalDays / merged.length).toFixed(2));
}

/**
 * Ratio of failed workflow runs in the last 20 runs.
 * @param {string} owner
 * @param {string} repo
 * @returns {Promise<number>} 0.0 - 1.0
 */
async function fetchChangeFailureRate(owner, repo) {
  const data = await listRuns(owner, repo, { limit: 20 });
  const runs = (data && data.workflow_runs) || [];
  if (!runs.length) return 0;
  const failed = runs.filter(r =>
    r.conclusion === 'failure' || r.conclusion === 'timed_out'
  ).length;
  return parseFloat((failed / runs.length).toFixed(2));
}

/**
 * Average hours to close bug-labeled issues (last 10 closed bugs).
 * @param {string} owner
 * @param {string} repo
 * @returns {Promise<number>} average hours (0 if no data)
 */
async function fetchMTTR(owner, repo) {
  const result = await githubRequest(
    `/repos/${owner}/${repo}/issues?labels=bug&state=closed&per_page=10`
  );
  const issues = Array.isArray(result.data) ? result.data : [];
  if (!issues.length) return NEUTRAL_DAYS;

  const totalHours = issues.reduce((sum, issue) => {
    if (!issue.closed_at || !issue.created_at) return sum;
    const hours = (new Date(issue.closed_at) - new Date(issue.created_at)) / 3600000;
    return sum + hours;
  }, 0);
  return parseFloat((totalHours / issues.length).toFixed(2));
}

/**
 * Classify DORA grade from deployment frequency (releases/30 days).
 * @param {number} deployFreq
 * @returns {'Elite'|'High'|'Medium'|'Low'}
 */
function classifyDoraGrade(deployFreq) {
  if (deployFreq >= 8) return 'Elite';
  if (deployFreq >= 3) return 'High';
  if (deployFreq >= 1) return 'Medium';
  return 'Low';
}

// ============================================================
// ISSUE VELOCITY HELPERS
// ============================================================

/**
 * Build a label key (ISO week string) for a date.
 * @param {Date} date
 * @returns {string} e.g. '2026-W10'
 */
function weekLabel(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const year = d.getFullYear();
  const week = Math.ceil(((d - new Date(year, 0, 1)) / MS_PER_DAY + 1) / 7);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

/**
 * Build an ordered list of the last N week labels (most recent last).
 * @param {number} n
 * @returns {string[]}
 */
function lastNWeekLabels(n) {
  const labels = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 7 * MS_PER_DAY);
    labels.push(weekLabel(d));
  }
  return labels;
}

// ============================================================
// MAIN EXPORTS
// ============================================================

/**
 * Compute DORA metrics for a repository.
 * Each metric is fetched independently; failures return a safe default.
 *
 * @param {string} owner
 * @param {string} repo
 * @returns {Promise<{
 *   deploymentFrequency: number,
 *   leadTime: number,
 *   changeFailureRate: number,
 *   mttr: number,
 *   grade: string
 * }>}
 */
async function computeDORA(owner, repo) {
  try {
    const [freqResult, leadResult, cfrResult, mttrResult] = await Promise.allSettled([
      fetchDeploymentFrequency(owner, repo),
      fetchLeadTime(owner, repo),
      fetchChangeFailureRate(owner, repo),
      fetchMTTR(owner, repo)
    ]);

    const deploymentFrequency = freqResult.status === 'fulfilled' ? freqResult.value : 0;
    const leadTime = leadResult.status === 'fulfilled' ? leadResult.value : NEUTRAL_DAYS;
    const changeFailureRate = cfrResult.status === 'fulfilled' ? cfrResult.value : 0;
    const mttr = mttrResult.status === 'fulfilled' ? mttrResult.value : NEUTRAL_DAYS;

    return {
      deploymentFrequency,
      leadTime,
      changeFailureRate,
      mttr,
      grade: classifyDoraGrade(deploymentFrequency)
    };
  } catch (err) {
    throw new Error(`computeDORA failed: ${err.message}`);
  }
}

/**
 * Compute issue open/close velocity across the last 4 weeks.
 *
 * @param {string} owner
 * @param {string} repo
 * @returns {Promise<{
 *   weeks: Array<{week: string, opened: number, closed: number}>,
 *   avgResolutionDays: number
 * }>}
 */
async function computeIssueVelocity(owner, repo) {
  try {
    const weekLabels = lastNWeekLabels(4);
    const openCount = Object.fromEntries(weekLabels.map(w => [w, 0]));
    const closeCount = Object.fromEntries(weekLabels.map(w => [w, 0]));
    let totalResolutionDays = 0;
    let resolvedCount = 0;

    const [openResult, closedResult] = await Promise.allSettled([
      githubRequest(`/repos/${owner}/${repo}/issues?state=open&per_page=100`),
      githubRequest(`/repos/${owner}/${repo}/issues?state=closed&per_page=20`)
    ]);

    if (openResult.status === 'fulfilled') {
      const issues = Array.isArray(openResult.value.data) ? openResult.value.data : [];
      for (const issue of issues) {
        if (!issue.created_at) continue;
        const wk = weekLabel(new Date(issue.created_at));
        if (wk in openCount) openCount[wk]++;
      }
    }

    if (closedResult.status === 'fulfilled') {
      const issues = Array.isArray(closedResult.value.data) ? closedResult.value.data : [];
      for (const issue of issues) {
        if (issue.closed_at) {
          const wk = weekLabel(new Date(issue.closed_at));
          if (wk in closeCount) closeCount[wk]++;
        }
        if (issue.created_at && issue.closed_at) {
          const days = (new Date(issue.closed_at) - new Date(issue.created_at)) / MS_PER_DAY;
          totalResolutionDays += days;
          resolvedCount++;
        }
      }
    }

    const weeks = weekLabels.map(w => ({
      week: w,
      opened: openCount[w],
      closed: closeCount[w]
    }));

    const avgResolutionDays = resolvedCount > 0
      ? parseFloat((totalResolutionDays / resolvedCount).toFixed(2))
      : 0;

    return { weeks, avgResolutionDays };
  } catch (err) {
    throw new Error(`computeIssueVelocity failed: ${err.message}`);
  }
}

// ============================================================
// G-07: COMMIT FREQUENCY
// ============================================================

/**
 * Compute commit frequency grouped by ISO week (last 4 weeks).
 *
 * @param {string} owner
 * @param {string} repo
 * @returns {Promise<{weeks: Array<{week: string, commits: number}>, totalLast4Weeks: number, avgPerWeek: number}>}
 */
async function computeCommitFrequency(owner, repo) {
  try {
    const weekLabels = lastNWeekLabels(4);
    const buckets = Object.fromEntries(weekLabels.map(w => [w, 0]));

    const result = await githubRequest(
      `/repos/${owner}/${repo}/commits?per_page=100`
    );
    const commits = Array.isArray(result.data) ? result.data : [];

    for (const commit of commits) {
      const dateStr = commit.commit && commit.commit.author && commit.commit.author.date;
      if (!dateStr) continue;
      const wk = weekLabel(new Date(dateStr));
      if (wk in buckets) buckets[wk]++;
    }

    const weeks = weekLabels.map(w => ({ week: w, commits: buckets[w] }));
    const totalLast4Weeks = weeks.reduce((sum, w) => sum + w.commits, 0);
    const avgPerWeek = parseFloat((totalLast4Weeks / 4).toFixed(2));

    return { weeks, totalLast4Weeks, avgPerWeek };
  } catch (err) {
    throw new Error(`computeCommitFrequency failed: ${err.message}`);
  }
}

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
  computeDORA,
  computeIssueVelocity,
  computeCommitFrequency
};
