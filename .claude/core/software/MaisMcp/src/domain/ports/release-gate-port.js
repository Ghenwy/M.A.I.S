'use strict';
/**
 * MaisMcp - ReleaseGatePort (Interface)
 * Defines the contract for release gate evaluation adapters.
 * No implementation -- pure interface definition.
 *
 * Implementations must be injected via constructor dependency injection.
 */

/**
 * ReleaseGatePort Interface
 *
 * evaluate(options) -> Promise<GateResult>
 *
 * @param {object} options - Evaluation options
 * @param {string} [options.profile='local'] - Gate profile: 'local'|'ci'|'production'
 *
 * @returns {Promise<{ gate: string, profile: string, evidence: object[] }>}
 *
 * Throws McpError (MCP_ERR_003) on adapter failure.
 * Throws McpError (MCP_ERR_006) on timeout.
 */

class ReleaseGatePort {
  /**
   * Evaluate the release gate for a deployment profile.
   *
   * @param {{ profile?: string }} options
   * @returns {Promise<{ gate: string, profile: string, evidence: object[] }>}
   */
  async evaluate(_options) {
    throw new Error('ReleaseGatePort.evaluate must be implemented by an adapter');
  }
}

module.exports = { ReleaseGatePort };
