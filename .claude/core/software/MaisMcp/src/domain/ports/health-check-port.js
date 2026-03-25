'use strict';
/**
 * MaisMcp - HealthCheckPort (Interface)
 * Defines the contract for framework health check adapters.
 * No implementation -- pure interface definition.
 *
 * Implementations must be injected via constructor dependency injection.
 */

/**
 * HealthCheckPort Interface
 *
 * check(options) -> Promise<HealthResult>
 *
 * @param {object} options - Check options
 * @param {string[]} [options.checks=['hooks','scripts']] - Checks to run
 * @param {boolean} [options.strict=false] - Fail on warnings
 *
 * @returns {Promise<{ score: number, grade: string, findings: object[] }>}
 *
 * Throws McpError (MCP_ERR_003) on adapter failure.
 * Throws McpError (MCP_ERR_006) on timeout.
 */

class HealthCheckPort {
  /**
   * Run framework health checks.
   *
   * @param {{ checks?: string[], strict?: boolean }} options
   * @returns {Promise<{ score: number, grade: string, findings: object[] }>}
   */
  async check(_options) {
    throw new Error('HealthCheckPort.check must be implemented by an adapter');
  }
}

module.exports = { HealthCheckPort };
