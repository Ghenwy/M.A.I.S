'use strict';
/**
 * MaisMcp - RagQueryService
 * Domain service for mais_rag_query tool.
 * Validates input, delegates to RagAdapter.
 * Pattern: health-check-service.js
 */

const { createValidationError } = require('../errors');

class RagQueryService {
  /**
   * @param {object} ragAdapter - RagAdapter instance
   */
  constructor(ragAdapter) {
    this._ragAdapter = ragAdapter;
  }

  /**
   * Execute a RAG chain navigation query.
   *
   * @param {{ query: string, rag_name?: string }} args
   * @param {{ trace_id?: string }} [context]
   * @returns {Promise<{status: string, ragName?: string, findings?: object[]}>}
   */
  async query(args, context) {
    const safeArgs = args || {};
    const traceId = context && context.trace_id;

    if (!safeArgs.query || typeof safeArgs.query !== 'string') {
      throw createValidationError('query is required and must be a string', traceId);
    }

    const trimmed = safeArgs.query.trim();
    if (trimmed.length === 0) {
      throw createValidationError('query must not be empty', traceId);
    }
    if (trimmed.length > 500) {
      throw createValidationError('query must not exceed 500 characters', traceId);
    }

    const ragName = safeArgs.rag_name || undefined;
    const result = await this._ragAdapter.query(trimmed, ragName);
    return result;
  }
}

module.exports = { RagQueryService };
