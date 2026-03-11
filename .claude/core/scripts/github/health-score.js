'use strict';
// @owner mais_back_master
// @module health-score
// @domain github
/**
 * health-score.js — Repository vitality score 0-100 (GC-02).
 * 8 weighted dimensions computed in parallel via Promise.allSettled.
 * All API calls delegate to githubRequest (timeout + auth handled there).
 *
 * SEC-TOKEN-001: no token values logged here.
 * AP-BACK-002: timeout enforced by github-client (15s per call).
 */

const { githubRequest } = require('./github-client');

const DIMENSIONS = {
  ci_health:        { weight: 0.20 },
  pr_velocity:      { weight: 0.15 },
  issue_resolution: { weight: 0.15 },
  code_review:      { weight: 0.10 },
  branch_hygiene:   { weight: 0.10 },
  documentation:    { weight: 0.10 },
  security:         { weight: 0.10 },
  release_cadence:  { weight: 0.10 }
};

const NEUTRAL_SCORE = 50;
const STALE_BRANCH_DAYS = 10;
const STALE_BRANCH_MAX = 5;
const MAX_PR_DAYS = 14;
const DOCS_FILES = ['README.md', 'CONTRIBUTING.md', 'CHANGELOG.md'];
const RELEASE_WINDOW_DAYS = 90;
const CODE_REVIEW_SAMPLE = 10;

// ============================================================
// DIMENSION COMPUTE FUNCTIONS
// ============================================================

async function computeCiHealth(owner, repo) {
  const result = await githubRequest(
    `/repos/${owner}/${repo}/actions/runs?per_page=20`
  );
  const runs = (result.data && result.data.workflow_runs) || [];
  if (!runs.length) return NEUTRAL_SCORE;
  const success = runs.filter(r => r.conclusion === 'success').length;
  return Math.round((success / runs.length) * 100);
}

async function computePrVelocity(owner, repo) {
  const result = await githubRequest(
    `/repos/${owner}/${repo}/pulls?state=closed&per_page=20`
  );
  const prs = Array.isArray(result.data) ? result.data : [];
  const merged = prs.filter(p => p.merged_at);
  if (!merged.length) return NEUTRAL_SCORE;

  const avgDays = merged.reduce((sum, pr) => {
    const days = (new Date(pr.merged_at) - new Date(pr.created_at)) / 86400000;
    return sum + days;
  }, 0) / merged.length;

  // Lower days = better score. 0 days = 100, MAX_PR_DAYS+ = 0.
  const capped = Math.min(avgDays, MAX_PR_DAYS);
  return Math.round((1 - capped / MAX_PR_DAYS) * 100);
}

async function computeIssueResolution(owner, repo) {
  const result = await githubRequest(
    `/repos/${owner}/${repo}/issues?state=all&per_page=1`
  );
  const linkHeader = (result.headers && result.headers['link']) || '';
  const totalMatch = linkHeader.match(/page=(\d+)>;\s*rel="last"/);
  const total = totalMatch ? parseInt(totalMatch[1], 10) : 1;

  const openResult = await githubRequest(
    `/repos/${owner}/${repo}/issues?state=open&per_page=1`
  );
  const openLink = (openResult.headers && openResult.headers['link']) || '';
  const openMatch = openLink.match(/page=(\d+)>;\s*rel="last"/);
  const open = openMatch ? parseInt(openMatch[1], 10) : 0;

  if (total === 0) return 100;
  const closed = Math.max(0, total - open);
  return Math.round((closed / total) * 100);
}

async function computeCodeReview(owner, repo) {
  const result = await githubRequest(
    `/repos/${owner}/${repo}/pulls?state=closed&per_page=${CODE_REVIEW_SAMPLE}`
  );
  const prs = Array.isArray(result.data) ? result.data.filter(p => p.merged_at) : [];
  if (!prs.length) return NEUTRAL_SCORE;

  const reviewChecks = await Promise.allSettled(
    prs.map(pr =>
      githubRequest(`/repos/${owner}/${repo}/pulls/${pr.number}/reviews`)
    )
  );

  const withReviews = reviewChecks.filter(r => {
    if (r.status !== 'fulfilled') return false;
    const reviews = Array.isArray(r.value.data) ? r.value.data : [];
    return reviews.length > 0;
  }).length;

  return Math.round((withReviews / prs.length) * 100);
}

async function computeBranchHygiene(owner, repo) {
  const result = await githubRequest(
    `/repos/${owner}/${repo}/branches?per_page=30`
  );
  const branches = Array.isArray(result.data) ? result.data : [];
  const cutoff = new Date(Date.now() - STALE_BRANCH_DAYS * 86400000);

  const stale = branches.filter(b => {
    const date = b.commit && b.commit.commit && b.commit.commit.author
      ? new Date(b.commit.commit.author.date)
      : null;
    return date && date < cutoff;
  }).length;

  if (stale === 0) return 100;
  if (stale > STALE_BRANCH_MAX) return 0;
  return Math.round((1 - stale / STALE_BRANCH_MAX) * 100);
}

async function computeDocumentation(owner, repo) {
  const checks = await Promise.allSettled(
    DOCS_FILES.map(f =>
      githubRequest(`/repos/${owner}/${repo}/contents/${f}`)
    )
  );
  const found = checks.filter(r => r.status === 'fulfilled').length;
  return Math.round((found / DOCS_FILES.length) * 100);
}

async function computeSecurity(owner, repo) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/secret-scanning/alerts?state=open`
    );
    const alerts = Array.isArray(result.data) ? result.data : [];
    if (alerts.length === 0) return 100;
    if (alerts.length <= 3) return 50;
    return 0;
  } catch (err) {
    // 404 = feature not enabled or no access — return neutral-ish
    if (err.message && err.message.includes('404')) return 75;
    return NEUTRAL_SCORE;
  }
}

async function computeReleaseCadence(owner, repo) {
  const result = await githubRequest(
    `/repos/${owner}/${repo}/releases?per_page=1`
  );
  const releases = Array.isArray(result.data) ? result.data : [];
  if (!releases.length) return 0;
  const latest = new Date(releases[0].published_at || releases[0].created_at);
  const cutoff = new Date(Date.now() - RELEASE_WINDOW_DAYS * 86400000);
  return latest > cutoff ? 100 : 0;
}

// ============================================================
// DISPATCH MAP — keeps CCN low by avoiding switch statements
// ============================================================

const COMPUTE_MAP = {
  ci_health:        computeCiHealth,
  pr_velocity:      computePrVelocity,
  issue_resolution: computeIssueResolution,
  code_review:      computeCodeReview,
  branch_hygiene:   computeBranchHygiene,
  documentation:    computeDocumentation,
  security:         computeSecurity,
  release_cadence:  computeReleaseCadence
};

async function compute(key, owner, repo) {
  const fn = COMPUTE_MAP[key];
  if (!fn) return NEUTRAL_SCORE;
  return fn(owner, repo);
}

// ============================================================
// GRADE + MAIN EXPORT
// ============================================================

/**
 * Convert numeric score to letter grade.
 * @param {number} score - 0-100
 * @returns {string} A | B | C | D | F
 */
function scoreToGrade(score) {
  if (score >= 90) return 'A';
  if (score >= 75) return 'B';
  if (score >= 60) return 'C';
  if (score >= 40) return 'D';
  return 'F';
}

/**
 * Compute repository vitality score across 8 weighted dimensions.
 * Uses Promise.allSettled — a failing dimension defaults to 50 (neutral).
 *
 * @param {string} owner - GitHub org or user
 * @param {string} repo  - Repository name
 * @returns {Promise<{score: number, grade: string, dimensions: object, timestamp: string}>}
 */
async function computeVitalityScore(owner, repo) {
  const entries = Object.entries(DIMENSIONS);
  const settled = await Promise.allSettled(
    entries.map(([key]) => compute(key, owner, repo))
  );

  let total = 0;
  const dimensions = {};

  for (let i = 0; i < entries.length; i++) {
    const [key, cfg] = entries[i];
    const raw = settled[i].status === 'fulfilled' ? settled[i].value : NEUTRAL_SCORE;
    const score = Math.min(100, Math.max(0, Math.round(raw)));
    dimensions[key] = { score, weight: cfg.weight };
    total += score * cfg.weight;
  }

  const finalScore = Math.min(100, Math.max(0, Math.round(total)));

  return {
    score: finalScore,
    grade: scoreToGrade(finalScore),
    dimensions,
    timestamp: new Date().toISOString()
  };
}

module.exports = { computeVitalityScore, scoreToGrade, DIMENSIONS };
