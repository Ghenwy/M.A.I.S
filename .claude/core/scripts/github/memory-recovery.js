'use strict';
// @owner mais_back_master
// @module memory-recovery
// @domain github
/**
 * memory-recovery.js -- GC-06
 * Parse git history into institutional memory: categories, ADRs, weekly pulse.
 *
 * SEC-TOKEN-001: no token values logged.
 * AP-BACK-002: timeout delegated to githubRequest (15s).
 */

const { githubRequest } = require('./github-client');

const CATEGORIES = ['feat', 'fix', 'chore', 'refactor', 'docs', 'test', 'other'];
const COMMIT_PATTERN = /^(feat|fix|chore|refactor|docs|test|perf|style|ci|build)(\([\w-]+\))?(!)?:\s*(.+)$/i;
const ADR_PATTERN = /\b(decide[ds]?:|decision:|ADR:|chosen:|adopt(ed)?|migration to|switch(ed)? to)\b/i;

// ============================================
// PURE HELPERS
// ============================================

/**
 * Build an empty category map.
 * @returns {object}
 */
function buildCategoryMap() {
  const map = {};
  for (const cat of CATEGORIES) map[cat] = [];
  return map;
}

/**
 * Extract first line of a commit message.
 * @param {object} c - GitHub commit object
 * @returns {string}
 */
function firstLine(c) {
  return (c.commit && c.commit.message)
    ? c.commit.message.split('\n')[0]
    : '';
}

/**
 * Build a summary entry from a commit object.
 * @param {object} c
 * @param {string} msg
 * @returns {{ message, date, sha }}
 */
function toEntry(c, msg) {
  return {
    message: msg,
    date: (c.commit && c.commit.author) ? c.commit.author.date : null,
    sha: c.sha ? c.sha.slice(0, 7) : null
  };
}

// ============================================
// CORE FUNCTIONS
// ============================================

/**
 * Parse conventional commit messages into categorized map.
 * Pure function -- no I/O.
 *
 * @param {Array} commits - GitHub commit objects [{commit: {message, author: {date}}}]
 * @returns {{ feat, fix, chore, refactor, docs, test, other }}
 */
function parseCommitHistory(commits) {
  const categories = buildCategoryMap();

  for (const c of commits) {
    const msg = firstLine(c);
    if (!msg) continue;

    const match = msg.match(COMMIT_PATTERN);
    if (match) {
      const type = match[1].toLowerCase();
      const key = categories[type] !== undefined ? type : 'other';
      categories[key].push(toEntry(c, msg));
    } else {
      categories.other.push(toEntry(c, msg));
    }
  }

  return categories;
}

/**
 * Extract ADR-like decision records from commit messages.
 * Looks for: "decide:", "decision:", "ADR:", "chosen:", "adopt", "migration to", "switched to".
 * Pure function -- no I/O.
 *
 * @param {Array} commits
 * @returns {Array<{ message, date, sha }>}
 */
function extractADRs(commits) {
  return commits
    .filter(c => ADR_PATTERN.test((c.commit && c.commit.message) ? c.commit.message : ''))
    .map(c => toEntry(c, firstLine(c)));
}

/**
 * Aggregate contributor counts from commits.
 * Pure function -- no I/O.
 *
 * @param {Array} commits
 * @returns {Array<{ name, count }>}
 */
function topContributors(commits) {
  const counts = {};
  for (const c of commits) {
    const name = (c.commit && c.commit.author) ? c.commit.author.name : 'unknown';
    counts[name] = (counts[name] || 0) + 1;
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));
}

/**
 * Generate a weekly pulse summary from commits.
 * Pure function -- no I/O.
 *
 * @param {Array} commits - all commits
 * @param {number} [days=7] - window in days
 * @returns {{ period, totalCommits, byType, topContributors, adrs }}
 */
function generatePulse(commits, days) {
  const window = days || 7;
  const cutoff = new Date(Date.now() - window * 86400000);

  const recent = commits.filter(c => {
    const date = (c.commit && c.commit.author) ? new Date(c.commit.author.date) : null;
    return date && date > cutoff;
  });

  const byType = parseCommitHistory(recent);
  const byTypeCount = {};
  for (const key of CATEGORIES) byTypeCount[key] = byType[key].length;

  return {
    period: 'last ' + window + ' days',
    totalCommits: recent.length,
    byType: byTypeCount,
    topContributors: topContributors(recent),
    adrs: extractADRs(recent)
  };
}

/**
 * Fetch commits from GitHub and generate memory report.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {object} [options]
 * @param {number} [options.days=30] - commit history window
 * @returns {Promise<{ categories, adrs, pulse, totalCommits, period }>}
 */
async function fetchMemoryReport(owner, repo, options) {
  const days = (options && options.days) || 30;
  const since = new Date(Date.now() - days * 86400000).toISOString();

  const result = await githubRequest(
    '/repos/' + owner + '/' + repo + '/commits?since=' + since + '&per_page=100'
  );
  const commits = Array.isArray(result.data) ? result.data : [];

  return {
    categories: parseCommitHistory(commits),
    adrs: extractADRs(commits),
    pulse: generatePulse(commits, 7),
    totalCommits: commits.length,
    period: 'last ' + days + ' days'
  };
}

/**
 * Explain a commit: fetch full details, linked issues, and PR context.
 * @param {string} owner
 * @param {string} repo
 * @param {string} sha - Commit SHA (full or short)
 * @returns {Promise<object>} Commit explanation
 */
async function explainCommit(owner, repo, sha) {
  const commit = await githubRequest(`/repos/${owner}/${repo}/commits/${sha}`);
  const d = commit.data;
  const message = d.commit.message;
  const firstLine = message.split('\n')[0];
  const typeMatch = firstLine.match(/^(\w+)(\(.+?\))?:/);
  const type = typeMatch ? typeMatch[1] : 'unknown';

  const issueRefs = [...message.matchAll(/#(\d+)/g)].map(m => parseInt(m[1], 10));

  let linkedPR = null;
  try {
    const prs = await githubRequest(`/repos/${owner}/${repo}/commits/${sha}/pulls`);
    if (prs.data && prs.data.length > 0) {
      linkedPR = { number: prs.data[0].number, title: prs.data[0].title, url: prs.data[0].html_url };
    }
  } catch (_) { /* pulls endpoint may 404 */ }

  return {
    sha: d.sha,
    shortSha: d.sha.slice(0, 7),
    type,
    message: firstLine,
    fullMessage: message,
    author: d.commit.author.name,
    date: d.commit.author.date,
    filesChanged: (d.files || []).map(f => ({ filename: f.filename, status: f.status, changes: f.changes })),
    filesCount: (d.files || []).length,
    linkedIssues: issueRefs,
    linkedPR
  };
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  parseCommitHistory,
  extractADRs,
  generatePulse,
  fetchMemoryReport,
  explainCommit
};
