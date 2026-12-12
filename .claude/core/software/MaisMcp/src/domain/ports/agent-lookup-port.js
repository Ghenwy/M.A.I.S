'use strict';
/**
 * MaisMcp - AgentLookupPort (Interface)
 * Defines the contract for agent directory adapters.
 * No implementation -- pure interface definition.
 *
 * Implementations must be injected via constructor dependency injection.
 */

/**
 * AgentLookupPort Interface
 *
 * queryAgents(filters)     -> Promise<{agents:[...], total:int}>
 *   filters: {name?, domain?, tier?}
 *
 * Throws McpError (MCP_ERR_003) on adapter failure.
 */

class AgentLookupPort {
  /**
   * Query agents by optional filters.
   *
   * @param {{ name?: string, domain?: string, tier?: string }} filters
   * @returns {Promise<{agents: object[], total: number}>}
   */
  async queryAgents(_filters) {
    throw new Error('AgentLookupPort.queryAgents must be implemented by an adapter');
  }
}

module.exports = { AgentLookupPort };
