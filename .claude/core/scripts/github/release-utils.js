'use strict';
// @owner mais_back_master
// @module release-utils
// @domain github
/**
 * release-utils.js -- G-10 + G-11
 * README auto-update on release + commit-to-issue linking.
 *
 * SEC-TOKEN-001: no token values logged.
 * AP-BACK-002: timeout delegated to githubRequest (15s).
 */

const fs = require('fs');
const { githubRequest } = require('./github-client');

const README_MARKER = '<!-- LATEST_RELEASE -->';
const ISSUE_LINK_PATTERN = /(?:fixes|closes|resolves|refs)\s+#(\d+)/i;

// ============================================
// HELPERS
// ============================================

/**
 * Build the version line string for the README.
 * Pure function -- no I/O.
 * @param {object} release - { tag, html_url, published_at }
 * @returns {string}
 */
function buildVersionLine(release) {
  const date = release.published_at ? release.published_at.slice(0, 10) : 'N/A';
  return '**Latest Release**: [' + release.tag + '](' + release.html_url + ') (' + date + ')';
}

/**
 * Insert or replace content after the MARKER line.
 * Pure function -- no I/O.
 * @param {string} content - Full file content
 * @param {string} versionLine
 * @returns {{ updated: boolean, oldLine: string|null, newContent: string }}
 */
function injectAfterMarker(content, versionLine) {
  const markerIdx = content.indexOf(README_MARKER);
  if (markerIdx === -1) return { updated: false, oldLine: null, newContent: content };

  const afterMarker = content.indexOf('\n', markerIdx) + 1;
  const nextNewline = content.indexOf('\n', afterMarker);
  const oldLine = content.slice(afterMarker, nextNewline === -1 ? undefined : nextNewline);

  const newContent = content.slice(0, afterMarker)
    + versionLine
    + content.slice(nextNewline === -1 ? content.length : nextNewline);

  return { updated: true, oldLine: oldLine.trim() || null, newContent };
}

/**
 * Insert version line after the first H1 heading.
 * Pure function -- no I/O.
 * @param {string} content
 * @param {string} versionLine
 * @returns {{ updated: boolean, newContent: string }}
 */
function injectAfterH1(content, versionLine) {
  const h1Match = content.match(/^# .+$/m);
  if (!h1Match) return { updated: false, newContent: content };

  const insertPos = content.indexOf(h1Match[0]) + h1Match[0].length;
  const newContent = content.slice(0, insertPos)
    + '\n\n' + README_MARKER + '\n' + versionLine
    + content.slice(insertPos);

  return { updated: true, newContent };
}

// ============================================
// CORE FUNCTIONS
// ============================================

/**
 * Get the latest release info from GitHub API.
 *
 * @param {string} owner
 * @param {string} repo
 * @returns {Promise<{ tag, name, body, published_at, html_url }|null>}
 */
async function getLatestRelease(owner, repo) {
  try {
    const result = await githubRequest('/repos/' + owner + '/' + repo + '/releases/latest');
    const d = result.data;
    return {
      tag: d.tag_name,
      name: d.name,
      body: d.body || '',
      published_at: d.published_at,
      html_url: d.html_url
    };
  } catch (e) {
    return null;
  }
}

/**
 * Update README.md with the latest release version badge/link.
 *
 * Strategy:
 *   1. If <!-- LATEST_RELEASE --> marker exists: replace the line after it.
 *   2. Else: insert marker + version line after the first H1.
 *   3. If no H1 found: return updated=false, no write.
 *
 * @param {string} readmePath - Absolute path to README.md
 * @param {object} release - From getLatestRelease()
 * @param {boolean} [dryRun=false]
 * @returns {{ updated, oldVersion, newVersion }}
 */
function updateReadmeRelease(readmePath, release, dryRun) {
  if (!fs.existsSync(readmePath)) {
    return { updated: false, oldVersion: null, newVersion: release.tag };
  }

  const content = fs.readFileSync(readmePath, 'utf8');
  const versionLine = buildVersionLine(release);

  // Strategy 1: marker present
  const markerResult = injectAfterMarker(content, versionLine);
  if (markerResult.updated) {
    if (!dryRun) fs.writeFileSync(readmePath, markerResult.newContent, 'utf8');
    return { updated: true, oldVersion: markerResult.oldLine, newVersion: release.tag };
  }

  // Strategy 2: inject after H1
  const h1Result = injectAfterH1(content, versionLine);
  if (h1Result.updated) {
    if (!dryRun) fs.writeFileSync(readmePath, h1Result.newContent, 'utf8');
    return { updated: true, oldVersion: null, newVersion: release.tag };
  }

  return { updated: false, oldVersion: null, newVersion: release.tag };
}

/**
 * Parse issue number from a commit message.
 * Looks for: fixes/closes/resolves/refs #N.
 * Pure function -- no I/O.
 *
 * @param {string} message
 * @returns {number|null}
 */
function parseIssueFromMessage(message) {
  const match = message.match(ISSUE_LINK_PATTERN);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * Link a commit to an issue by posting a comment.
 * Parses issue number from commit message unless explicitIssue is provided.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string} commitSha
 * @param {number|null} [explicitIssue]
 * @returns {Promise<{ linked, issueNumber, commentUrl }>}
 */
async function linkCommitToIssue(owner, repo, commitSha, explicitIssue) {
  const commitResult = await githubRequest('/repos/' + owner + '/' + repo + '/commits/' + commitSha);
  const commit = commitResult.data;
  const message = (commit.commit && commit.commit.message) ? commit.commit.message : '';

  const issueNumber = (explicitIssue != null) ? explicitIssue : parseIssueFromMessage(message);
  if (!issueNumber) {
    return { linked: false, issueNumber: null, commentUrl: null };
  }

  const shortSha = commitSha.slice(0, 7);
  const subject = message.split('\n')[0];
  const body = 'Linked commit: [`' + shortSha + '`]'
    + '(https://github.com/' + owner + '/' + repo + '/commit/' + commitSha + ')\n\n'
    + subject;

  const commentResult = await githubRequest(
    '/repos/' + owner + '/' + repo + '/issues/' + issueNumber + '/comments',
    'POST',
    { body }
  );

  return {
    linked: true,
    issueNumber,
    commentUrl: (commentResult.data && commentResult.data.html_url)
      ? commentResult.data.html_url
      : null
  };
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  getLatestRelease,
  updateReadmeRelease,
  linkCommitToIssue
};
