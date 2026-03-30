'use strict';
/**
 * MaisMcp - ContextAdapter
 * Implements ContextSearchPort via subprocess (cascade-search-runner.js).
 * Uses subprocess-runner.js for isolation with cwd=project root.
 */

const path = require('path');
const { spawnWithTimeout } = require('../../shared/subprocess-runner');
const { createAdapterError } = require('../../domain/errors');
const { SUBPROCESS_TIMEOUT_MS } = require('../../shared/constants');

// Resolve project root: 7 levels up from this file
// __dirname = .../MaisMcp/src/adapters/context/
const FRAMEWORK_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');

const RUNNER_SCRIPT = path.join(__dirname, 'cascade-search-runner.js');

/**
 * Map runner output to ContextSearchPort result shape.
 *
 * @param {object} parsed - Raw JSON from cascade-search-runner.js
 * @param {string} query - Original query
 * @returns {{ modules: object[], total: number, query: string }}
 */
function mapContextResult(parsed, query) {
  const rawModules = parsed.modules || [];

  const modules = rawModules.map(function mapItem(m) {
    return {
      name: m.name || '',
      path: m.path || '',
      relevance: typeof m.relevance === 'number' ? m.relevance : 0,
      description: m.description || ''
    };
  });

  return {
    modules,
    total: modules.length,
    query: parsed.query || query
  };
}

class ContextAdapter {
  /**
   * Search cascade context modules by keyword.
   *
   * @param {string} query
   * @param {{ limit?: number }} options
   * @returns {Promise<{ modules: object[], total: number, query: string }>}
   */
  async search(query, options) {
    const safeOptions = options || {};
    const limit = safeOptions.limit || 10;

    const args = [
      RUNNER_SCRIPT,
      '--query', query,
      '--limit', String(limit)
    ];

    let result;
    try {
      result = await spawnWithTimeout('node', args, {
        cwd: FRAMEWORK_ROOT,
        timeout: SUBPROCESS_TIMEOUT_MS,
        parseJson: true
      });
    } catch (err) {
      throw createAdapterError(
        `Context search subprocess failed: ${err.message}`
      );
    }

    return mapContextResult(result.parsed, query);
  }
}

module.exports = { ContextAdapter };
