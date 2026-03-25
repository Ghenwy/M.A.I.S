'use strict';
/**
 * MaisMcp - MemoryWritePort (Interface)
 * Defines the contract for memory write adapters.
 * No implementation -- pure interface definition.
 *
 * Implementations must be injected via constructor dependency injection.
 */

/**
 * MemoryWritePort Interface
 *
 * write(tier, content, options) -> Promise<WriteResult>
 *
 * @param {string} tier - Memory tier: 'agent' | 'framework' | 'mais'
 * @param {string} content - Entry content (min 10 chars, max 500 chars)
 * @param {object} options - Write options
 * @param {string} [options.id_prefix] - ID prefix override (K, P, N, MB)
 * @param {string} [options.description] - Metadata description
 *
 * @returns {Promise<{ success: boolean, entry_id: string, tier: string, took_ms: number }>}
 *
 * Throws McpError (MCP_ERR_003) on adapter failure.
 * Throws McpError (MCP_ERR_004) on invalid tier or content.
 */

/**
 * Base class -- implementations extend or duck-type this interface.
 */
class MemoryWritePort {
  /**
   * Write an entry to the specified memory tier.
   *
   * @param {string} tier
   * @param {string} content
   * @param {{ id_prefix?: string, description?: string }} options
   * @returns {Promise<{ success: boolean, entry_id: string, tier: string, took_ms: number }>}
   */
  async write(_tier, _content, _options) {
    throw new Error('MemoryWritePort.write must be implemented by an adapter');
  }
}

module.exports = { MemoryWritePort };
