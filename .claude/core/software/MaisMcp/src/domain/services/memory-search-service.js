'use strict';
/**
 * MaisMcp - MemorySearchService
 * Use case: orchestrates the MemorySearchPort to execute memory searches.
 * Pure domain logic -- no I/O, no direct dependencies on infrastructure.
 */

const { createValidationError } = require('../errors');
const { MEMORY_SEARCH_MAX_RESULTS } = require('../../shared/constants');

class MemorySearchService {
  /**
   * @param {import('../ports/memory-search-port').MemorySearchPort} searchPort
   */
  constructor(searchPort) {
    this._searchPort = searchPort;
  }

  /**
   * Execute a memory search query.
   *
   * @param {string} query - Search query (required, min 1 char)
   * @param {object} options - Search options
   * @param {number} [options.limit=5] - Max results
   * @param {string} [options.type='all'] - Tier filter
   * @param {string} [options.trace_id] - Correlation ID for logging
   * @returns {Promise<{ results: object[], total: number, query: string, took_ms: number }>}
   */
  async search(query, options) {
    const safeOptions = options || {};
    const traceId = safeOptions.trace_id || 'unset';

    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      throw createValidationError('query is required and must be a non-empty string', traceId);
    }

    const limit = safeOptions.limit || 5;
    const type = safeOptions.type || 'all';

    const validTypes = ['agent', 'framework', 'mais', 'all'];
    if (!validTypes.includes(type)) {
      throw createValidationError(
        `type must be one of: ${validTypes.join(', ')}`,
        traceId
      );
    }

    const safeLimit = Math.min(Math.max(1, limit), MEMORY_SEARCH_MAX_RESULTS);

    const portResult = await this._searchPort.search(query, {
      limit: safeLimit,
      type
    });

    return {
      results: portResult.results,
      total: portResult.total,
      query: query.trim(),
      took_ms: portResult.took_ms
    };
  }
}

module.exports = { MemorySearchService };
