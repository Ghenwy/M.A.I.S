'use strict';
/**
 * MaisMcp - SettingsPort (Interface)
 * Defines the contract for settings access adapters.
 * No implementation -- pure interface definition.
 *
 * Implementations must be injected via constructor dependency injection.
 * CRITICAL: secrets field MUST always be redacted by the adapter (SEC-TOKEN-001).
 */

/**
 * SettingsPort Interface
 *
 * get(refresh) -> Promise<{settings: object}> -- secrets always [REDACTED]
 *
 * Throws McpError (MCP_ERR_003) on adapter failure.
 */

class SettingsPort {
  /**
   * Get framework settings. Secrets must be redacted by the adapter.
   *
   * @param {boolean} [refresh=false] - Force re-read from disk
   * @returns {Promise<{settings: object}>}
   */
  async get(_refresh) {
    throw new Error('SettingsPort.get must be implemented by an adapter');
  }
}

module.exports = { SettingsPort };
