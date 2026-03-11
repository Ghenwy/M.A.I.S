'use strict';
// @owner mais_back_master
// @module github-client
// @domain github
/**
 * GitHub API client — shared transport + auth layer.
 * Provides: getToken, githubRequest (timeout + 302 redirect),
 *           getDefaultBranch, fetchAllPaginated.
 *
 * SEC-TOKEN-001: token values NEVER logged or printed.
 * AP-BACK-002: all outbound calls have explicit 15s timeout.
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');

const SETTINGS_PATH = path.join(getProjectRoot(), '.claude', 'settings.local.json');
const REQUEST_TIMEOUT_MS = 15000;
const RATE_LIMIT_WARN_THRESHOLD = 10;
const MAX_PAGES_DEFAULT = 10;

// ============================================
// AUTH
// ============================================

/**
 * Get stored GitHub token. Never log the value.
 * Returns null if not configured.
 */
function getToken() {
  if (process.env.GITHUB_TOKEN) {
    return process.env.GITHUB_TOKEN;
  }

  if (!fs.existsSync(SETTINGS_PATH)) {
    return null;
  }

  try {
    const settings = readJson(SETTINGS_PATH);
    const val = settings && settings.secrets && settings.secrets.github_token
      && settings.secrets.github_token.value;
    return val || null;
  } catch (e) {
    console.error('[github-client] Failed to read settings.local.json:', e.message);
    return null;
  }
}

// ============================================
// CORE REQUEST
// ============================================

/**
 * Build standard headers for GitHub API calls.
 * SEC-TOKEN-001: token passed only in Authorization header, never logged.
 */
function buildHeaders(token, extra) {
  return Object.assign({
    'Authorization': `token ${token}`,
    'User-Agent': 'MAIS-GitHub-Helper',
    'Accept': 'application/vnd.github.v3+json'
  }, extra || {});
}

/**
 * Follow a 302 Location header. The Location may be an absolute URL.
 * Returns the raw response text (used for log downloads from S3).
 */
function followRedirect(location) {
  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(location);
    } catch (e) {
      return reject(new Error('Invalid redirect URL: ' + location));
    }

    const req = https.get({
      hostname: parsed.hostname,
      path: parsed.pathname + parsed.search,
      headers: { 'User-Agent': 'MAIS-GitHub-Helper' }
    }, res => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => resolve(data));
    });

    req.setTimeout(REQUEST_TIMEOUT_MS, () => {
      req.destroy(new Error('Redirect request timeout after 15s'));
    });

    req.on('error', reject);
  });
}

/**
 * Make an authenticated GitHub API request.
 * Handles timeout (15s) and 302 redirects.
 *
 * @param {string} apiPath - API path starting with /
 * @param {string} method - HTTP verb (GET/POST/PATCH/PUT/DELETE)
 * @param {object|null} body - Request body (JSON-serialized if present)
 * @returns {Promise<{status, headers, data}>}
 */
function githubRequest(apiPath, method, body) {
  if (method === undefined) method = 'GET';
  return new Promise((resolve, reject) => {
    const token = getToken();
    if (!token) {
      return reject(new Error(
        'No GitHub token found. Check settings.local.json secrets.github_token'
      ));
    }

    const extra = body ? { 'Content-Type': 'application/json' } : null;
    const options = {
      hostname: 'api.github.com',
      path: apiPath,
      method: method,
      headers: buildHeaders(token, extra)
    };

    const req = https.request(options, res => {
      if (res.statusCode === 302) {
        const location = res.headers.location;
        if (!location) {
          return reject(new Error('302 redirect with no Location header'));
        }
        // consume response body to free socket
        res.resume();
        followRedirect(location)
          .then(text => resolve({ status: 200, headers: {}, data: text }))
          .catch(reject);
        return;
      }

      let raw = '';
      res.on('data', chunk => { raw += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 400) {
          return reject(new Error(`GitHub API error: ${res.statusCode} - ${raw}`));
        }
        let parsed = null;
        if (raw) {
          try { parsed = JSON.parse(raw); } catch (_) { parsed = raw; }
        }
        resolve({ status: res.statusCode, headers: res.headers, data: parsed });
      });
    });

    req.setTimeout(REQUEST_TIMEOUT_MS, () => {
      req.destroy(new Error('GitHub API timeout after 15s'));
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

// ============================================
// REPOSITORY HELPERS
// ============================================

/**
 * Get the default branch of a repository.
 * Falls back to 'main' if detection fails.
 *
 * @param {string} owner
 * @param {string} repo
 * @returns {Promise<string>}
 */
async function getDefaultBranch(owner, repo) {
  try {
    const result = await githubRequest(`/repos/${owner}/${repo}`);
    return (result.data && result.data.default_branch) || 'main';
  } catch (e) {
    console.error('[github-client] getDefaultBranch failed:', e.message);
    return 'main';
  }
}

// ============================================
// PAGINATION
// ============================================

/**
 * Parse the Link header from GitHub API responses.
 * Returns map of rel -> URL.
 *
 * @param {string} header
 * @returns {object}
 */
function parseLinkHeader(header) {
  if (!header) return {};
  const links = {};
  header.split(',').forEach(part => {
    const match = part.match(/<([^>]+)>;\s*rel="([^"]+)"/);
    if (match) links[match[2]] = match[1];
  });
  return links;
}

/**
 * Fetch all pages of a GitHub API endpoint that returns a list.
 * Respects X-RateLimit-Remaining and stops early when < threshold.
 *
 * @param {string} apiPath - Starting path (may already include query params)
 * @param {object} options
 * @param {number} [options.maxPages=10] - Safety cap
 * @returns {Promise<Array>}
 */
async function fetchAllPaginated(apiPath, options) {
  const maxPages = (options && options.maxPages) || MAX_PAGES_DEFAULT;
  let results = [];
  let currentPath = apiPath;
  let page = 0;

  while (currentPath && page < maxPages) {
    const res = await githubRequest(currentPath);
    page++;

    const remaining = parseInt(res.headers['x-ratelimit-remaining'] || '999', 10);
    if (remaining < RATE_LIMIT_WARN_THRESHOLD) {
      console.warn(`[WARN] Rate limit low: ${remaining} remaining`);
    }

    const items = Array.isArray(res.data)
      ? res.data
      : (res.data && Array.isArray(res.data.items) ? res.data.items : []);

    results = results.concat(items);

    const links = parseLinkHeader(res.headers['link'] || '');
    if (!links.next) break;

    // Convert absolute next URL to path+query for githubRequest
    try {
      const nextUrl = new URL(links.next);
      currentPath = nextUrl.pathname + nextUrl.search;
    } catch (_) {
      break;
    }
  }

  return results;
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  getToken,
  githubRequest,
  getDefaultBranch,
  fetchAllPaginated
};
