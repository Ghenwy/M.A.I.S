'use strict';
// @owner mais_back_master
// @module branch-awareness
// @domain github
/**
 * branch-awareness.js — Branch comparison and conflict risk (GC-07).
 * Compares two branches and computes conflict risk score 0-100.
 * All API calls delegate to githubRequest (timeout + auth handled there).
 *
 * SEC-TOKEN-001: no token values logged here.
 * AP-BACK-002: timeout enforced by github-client (15s per call).
 */

const { githubRequest } = require('./github-client');

const ACTIVE_BRANCH_DAYS = 30;
const RISK_FILE_FACTOR_MAX = 40;
const RISK_FILE_FACTOR_DIVISOR = 2;
const RISK_LOCK_BONUS = 30;
const RISK_CONFIG_BONUS = 20;
const RISK_DIVERGE_BONUS = 10;
const RISK_DIVERGE_THRESHOLD = 10;

const LOCK_FILES = [
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'Gemfile.lock',
  'poetry.lock',
  'go.sum'
];

const CONFIG_PATTERNS = [
  'tsconfig',
  'vite.config',
  'webpack.config',
  '.env',
  'Dockerfile',
  'docker-compose'
];

// ============================================================
// RISK COMPUTATION — pure function, no I/O
// ============================================================

/**
 * Compute conflict risk score and level from compare result.
 * Pure function — no I/O.
 *
 * @param {Array} files  - files array from GitHub compare response
 * @param {object} compareData - full compare response data
 * @returns {{score: number, level: string}}
 */
function computeConflictRisk(files, compareData) {
  let score = 0;

  // Factor 1: file count (0-40)
  const fileCount = Array.isArray(files) ? files.length : 0;
  score += Math.min(RISK_FILE_FACTOR_MAX, fileCount * RISK_FILE_FACTOR_DIVISOR);

  // Factor 2: lock files changed
  const hasLock = fileCount > 0 && files.some(f =>
    LOCK_FILES.some(l => f.filename && f.filename.endsWith(l))
  );
  if (hasLock) score += RISK_LOCK_BONUS;

  // Factor 3: config files changed
  const hasConfig = fileCount > 0 && files.some(f =>
    CONFIG_PATTERNS.some(p => f.filename && f.filename.includes(p))
  );
  if (hasConfig) score += RISK_CONFIG_BONUS;

  // Factor 4: commit divergence
  const behind = (compareData && compareData.behind_by) || 0;
  if (behind > RISK_DIVERGE_THRESHOLD) score += RISK_DIVERGE_BONUS;

  const finalScore = Math.min(100, score);
  const level = finalScore >= 70 ? 'HIGH' : finalScore >= 40 ? 'MEDIUM' : 'LOW';
  return { score: finalScore, level };
}

// ============================================================
// BRANCH COMPARISON
// ============================================================

/**
 * Compare two branches and compute conflict risk.
 * Uses GET /repos/{o}/{r}/compare/{base}...{head}
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string} base - Base branch name
 * @param {string} head - Head branch name
 * @returns {Promise<{base, head, filesChanged, conflictRisk, riskLevel, additions, deletions, fileList}>}
 */
async function compareBranches(owner, repo, base, head) {
  try {
    const encoded = `${encodeURIComponent(base)}...${encodeURIComponent(head)}`;
    const result = await githubRequest(
      `/repos/${owner}/${repo}/compare/${encoded}`
    );
    const data = result.data || {};
    const files = Array.isArray(data.files) ? data.files : [];
    const risk = computeConflictRisk(files, data);

    return {
      base,
      head,
      filesChanged: files.length,
      additions: data.ahead_by || 0,
      deletions: data.behind_by || 0,
      fileList: files.map(f => ({
        name: f.filename,
        status: f.status,
        changes: f.changes
      })),
      conflictRisk: risk.score,
      riskLevel: risk.level
    };
  } catch (err) {
    throw new Error(`compareBranches failed: ${err.message}`);
  }
}

// ============================================================
// ACTIVE BRANCHES
// ============================================================

/**
 * List branches updated within the last 30 days.
 *
 * @param {string} owner
 * @param {string} repo
 * @returns {Promise<Array>}
 */
async function listActiveBranches(owner, repo) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/branches?per_page=30`
    );
    const branches = Array.isArray(result.data) ? result.data : [];
    const cutoff = new Date(Date.now() - ACTIVE_BRANCH_DAYS * 86400000);

    return branches.filter(b => {
      const date = b.commit && b.commit.commit && b.commit.commit.author
        ? new Date(b.commit.commit.author.date)
        : null;
      return date && date > cutoff;
    });
  } catch (err) {
    throw new Error(`listActiveBranches failed: ${err.message}`);
  }
}

module.exports = { compareBranches, computeConflictRisk, listActiveBranches };
