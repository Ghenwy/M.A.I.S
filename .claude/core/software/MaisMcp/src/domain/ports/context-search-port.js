'use strict';
/**
 * MaisMcp - ContextSearchPort (Interface)
 * Defines the contract for cascade context search adapters.
 * No implementation -- pure interface definition.
 *
 * Implementations must be injected via constructor dependency injection.
 */

/**
 * ContextSearchPort Interface
 *
 * search(query, options) -> Promise<SearchResult>
 *
 * @param {string} query - Keyword query (required, min 1 char)
 * @param {object} options - Search options
 * @param {number} [options.limit=10] - Max modules to return
 *
 * @returns {Promise<{ modules: ModuleItem[], total: number, query: string }>}
 *
 * ModuleItem shape:
 *   { name: string, path: string, relevance: number, description: string }
 *
 * Throws McpError (MCP_ERR_003) on adapter failure.
 * Throws McpError (MCP_ERR_004) on invalid input.
 */

class ContextSearchPort {
  /**
   * Search cascade context modules by keyword.
   *
   * @param {string} query
   * @param {{ limit?: number }} options
   * @returns {Promise<{ modules: Array<{ name: string, path: string, relevance: number, description: string }>, total: number, query: string }>}
   */
  async search(_query, _options) {
    throw new Error('ContextSearchPort.search must be implemented by an adapter');
  }
}

module.exports = { ContextSearchPort };
