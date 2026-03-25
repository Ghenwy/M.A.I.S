'use strict';
/**
 * MaisMcp - AgentLookupPort (Interface)
 * Defines the contract for agent directory and escalation matrix adapters.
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
 * getEscalation(from, to) -> Promise<{channel, via, msg_type}|null>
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

  /**
   * Look up the escalation path between two agents.
   *
   * @param {string} from - Source agent name
   * @param {string} to   - Target agent name
   * @returns {Promise<{channel: string, via: string, msg_type: string}|null>}
   */
  async getEscalation(_from, _to) {
    throw new Error('AgentLookupPort.getEscalation must be implemented by an adapter');
  }
}

module.exports = { AgentLookupPort };
