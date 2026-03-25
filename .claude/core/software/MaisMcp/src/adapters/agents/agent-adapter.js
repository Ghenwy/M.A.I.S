'use strict';
/**
 * MaisMcp - AgentAdapter
 * Implements AgentLookupPort via direct JSON reads of agents.json and escalation-matrix.json.
 * Uses file-utils.readJson for consistent error handling.
 */

const path = require('path');
const { createAdapterError } = require('../../domain/errors');

// Resolve project root: 7 levels up from this file
// __dirname = .../MaisMcp/src/adapters/agents/
const FRAMEWORK_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');

const AGENTS_JSON_PATH = path.join(
  FRAMEWORK_ROOT,
  '.claude',
  'core',
  'index',
  'agents.json'
);

const ESCALATION_JSON_PATH = path.join(
  FRAMEWORK_ROOT,
  '.claude',
  'agents',
  'escalation-matrix.json'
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
let _escalation = null;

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
 *
 * @returns {object[]}
 */
function loadAgents() {
  if (_agents !== null) {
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

  return _agents;
}

/**
 * Load and cache the escalation matrix from escalation-matrix.json.
 *
 * @returns {object}
 */
function loadEscalation() {
  if (_escalation !== null) {
    return _escalation;
  }

  const fileUtils = loadFileUtils();

  try {
    _escalation = fileUtils.readJson(ESCALATION_JSON_PATH, {});
  } catch (err) {
    throw createAdapterError(`Failed to read escalation-matrix.json: ${err.message}`);
  }

  return _escalation;
}

class AgentAdapter {
  /**
   * Query agents by optional name, domain, and tier filters.
   *
   * @param {{ name?: string, domain?: string, tier?: string }} filters
   * @returns {Promise<{agents: object[], total: number}>}
   */
  async queryAgents(filters) {
    let agents;
    try {
      agents = loadAgents();
    } catch (err) {
      throw err;
    }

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

  /**
   * Look up the escalation path between two agents.
   *
   * @param {string} from - Source agent name
   * @param {string} to   - Target agent name
   * @returns {Promise<{channel: string, via: string, msg_type: string}|null>}
   */
  async getEscalation(from, to) {
    let matrix;
    try {
      matrix = loadEscalation();
    } catch (err) {
      throw err;
    }

    const key = `${from}->${to}`;
    const entry = matrix[key];

    if (!entry) {
      return null;
    }

    return {
      channel: entry.channel || '',
      via: entry.via || '',
      msg_type: entry.msg_type || ''
    };
  }
}

module.exports = { AgentAdapter };
