'use strict';
/**
 * MaisMcp - AgentAdapter
 * Implements AgentLookupPort via a direct JSON read of agents.json.
 * Uses file-utils.readJson for consistent error handling.
 */

const path = require('path');
const { createAdapterError } = require('../../domain/errors');

// Resolve project root: 7 levels up from this file
// __dirname = .../MaisMcp/src/adapters/agents/
const FRAMEWORK_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');

const AGENTS_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const AGENTS_JSON_PATH = path.join(
  FRAMEWORK_ROOT,
  '.claude',
  'core',
  'index',
  'agents.json'
);

const FILE_UTILS_PATH = path.join(
  FRAMEWORK_ROOT,
  '.claude',
  'core',
  'scripts',
  'shared',
  'file-utils'
);

let _fileUtils = null;
let _agents = null;
let _agentsCachedAt = null;

/**
 * Lazy-load file-utils to defer require-time errors.
 *
 * @returns {{ readJson }}
 */
function loadFileUtils() {
  if (_fileUtils) {
    return _fileUtils;
  }

  try {
    _fileUtils = require(FILE_UTILS_PATH);
  } catch (err) {
    throw createAdapterError(`Failed to load file-utils module: ${err.message}`);
  }

  return _fileUtils;
}

/**
 * Load and cache the agents array from agents.json.
 * Normalizes both array-root and {agents:[...]} shapes.
 * Cache invalidates after AGENTS_CACHE_TTL_MS.
 *
 * @returns {object[]}
 */
function loadAgents() {
  const now = Date.now();
  const isCacheStale = !_agentsCachedAt || (now - _agentsCachedAt) > AGENTS_CACHE_TTL_MS;

  if (_agents !== null && !isCacheStale) {
    return _agents;
  }

  const fileUtils = loadFileUtils();
  let raw;

  try {
    raw = fileUtils.readJson(AGENTS_JSON_PATH, []);
  } catch (err) {
    throw createAdapterError(`Failed to read agents.json: ${err.message}`);
  }

  if (Array.isArray(raw)) {
    _agents = raw;
  } else if (raw && Array.isArray(raw.agents)) {
    _agents = raw.agents;
  } else {
    _agents = [];
  }

  _agentsCachedAt = Date.now();

  return _agents;
}

class AgentAdapter {
  /**
   * Query agents by optional name, domain, and tier filters.
   *
   * @param {{ name?: string, domain?: string, tier?: string }} filters
   * @returns {Promise<{agents: object[], total: number}>}
   */
  async queryAgents(filters) {
    const agents = loadAgents();

    const safeFilters = filters || {};
    let filtered = agents;

    if (safeFilters.name) {
      const nameLower = safeFilters.name.toLowerCase();
      filtered = filtered.filter(function matchName(a) {
        return a.name && a.name.toLowerCase().includes(nameLower);
      });
    }

    if (safeFilters.domain) {
      const domainLower = safeFilters.domain.toLowerCase();
      filtered = filtered.filter(function matchDomain(a) {
        return a.domain && a.domain.toLowerCase() === domainLower;
      });
    }

    if (safeFilters.tier) {
      const tierLower = safeFilters.tier.toLowerCase();
      filtered = filtered.filter(function matchTier(a) {
        return a.tier && a.tier.toLowerCase() === tierLower;
      });
    }

    return { agents: filtered, total: filtered.length };
  }
}

module.exports = { AgentAdapter };
