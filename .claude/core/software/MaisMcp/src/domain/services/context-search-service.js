'use strict';
/**
 * MaisMcp - ContextSearchService
 * Use case: orchestrates the ContextSearchPort to search cascade modules.
 * Pure domain logic -- no I/O, no direct dependencies on infrastructure.
 */

const { createValidationError } = require('../errors');

const CONTEXT_SEARCH_MAX_RESULTS = 20;

class ContextSearchService {
  /**
   * @param {import('../ports/context-search-port').ContextSearchPort} contextSearchPort
   */
  constructor(contextSearchPort) {
    this._contextSearchPort = contextSearchPort;
  }

  /**
   * Search cascade context modules by keyword.
   *
   * @param {string} query - Keyword query (required)
   * @param {object} options - Search options
   * @param {number} [options.limit=10] - Max results
   * @param {string} [options.trace_id] - Correlation ID
   * @returns {Promise<{ modules: object[], total: number, query: string }>}
   */
  async search(query, options) {
    const safeOptions = options || {};
    const traceId = safeOptions.trace_id || 'unset';

    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      throw createValidationError('query is required and must be a non-empty string', traceId);
    }

    const limit = safeOptions.limit || 10;
    const safeLimit = Math.min(Math.max(1, limit), CONTEXT_SEARCH_MAX_RESULTS);

    const portResult = await this._contextSearchPort.search(query, {
      limit: safeLimit
    });

    return {
      modules: portResult.modules,
      total: portResult.total,
      query: query.trim()
    };
  }
}

module.exports = { ContextSearchService };
