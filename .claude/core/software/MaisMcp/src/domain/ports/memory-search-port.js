'use strict';
/**
 * MaisMcp - MemorySearchPort (Interface)
 * Defines the contract for memory search adapters.
 * No implementation -- pure interface definition.
 *
 * Implementations must be injected via constructor dependency injection.
 */

/**
 * MemorySearchPort Interface
 *
 * search(query, options) -> Promise<SearchResult>
 *
 * @param {string} query - Search query string (required, min 1 char)
 * @param {object} options - Search options
 * @param {number} [options.limit=5] - Max results to return (max 20)
 * @param {string} [options.type='all'] - Memory tier filter: 'agent'|'framework'|'mais'|'all'
 *
 * @returns {Promise<{results: ResultItem[], total: number, took_ms: number}>}
 *
 * ResultItem shape:
 *   { id: string, type: string, score: number, content: string }
 *
 * Throws McpError (MCP_ERR_003) on adapter failure.
 * Throws McpError (MCP_ERR_004) on invalid input.
 */

/**
 * Base class -- implementations extend or duck-type this interface.
 */
class MemorySearchPort {
  /**
   * Search memory entries using TF-IDF scoring.
   *
   * @param {string} query
   * @param {{ limit?: number, type?: string }} options
   * @returns {Promise<{ results: Array<{ id: string, type: string, score: number, content: string }>, total: number, took_ms: number }>}
   */
  async search(_query, _options) {
    throw new Error('MemorySearchPort.search must be implemented by an adapter');
  }
}

module.exports = { MemorySearchPort };
