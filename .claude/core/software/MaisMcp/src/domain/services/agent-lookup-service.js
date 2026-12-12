'use strict';
/**
 * MaisMcp - AgentLookupService
 * Use case: orchestrates AgentLookupPort to query the agent index.
 * Pure domain logic -- no I/O, no direct dependencies on infrastructure.
 */

const { createValidationError } = require('../errors');

class AgentLookupService {
  /**
   * @param {import('../ports/agent-lookup-port').AgentLookupPort} agentLookupPort
   */
  constructor(agentLookupPort) {
    this._agentLookupPort = agentLookupPort;
  }

  /**
   * Query agents by optional filters.
   *
   * @param {{ name?: string, domain?: string, tier?: string }} filters
   * @returns {Promise<{agents: object[], total: number}>}
   */
  async queryAgents(filters) {
    const safeFilters = filters || {};

    if (safeFilters.name !== undefined && typeof safeFilters.name !== 'string') {
      throw createValidationError('filter.name must be a string');
    }

    if (safeFilters.domain !== undefined && typeof safeFilters.domain !== 'string') {
      throw createValidationError('filter.domain must be a string');
    }

    if (safeFilters.tier !== undefined && typeof safeFilters.tier !== 'string') {
      throw createValidationError('filter.tier must be a string');
    }

    const result = await this._agentLookupPort.queryAgents(safeFilters);
    return result;
  }
}

module.exports = { AgentLookupService };
