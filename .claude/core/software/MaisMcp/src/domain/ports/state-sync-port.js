'use strict';
/**
 * MaisMcp - StateSyncPort (Interface)
 * Defines the contract for state synchronization adapters.
 * No implementation -- pure interface definition.
 *
 * Implementations must be injected via constructor dependency injection.
 */

/**
 * StateSyncPort Interface
 *
 * get(command)            -> Promise<{command, state}|null>
 * update(command, updates) -> Promise<{command, state}>
 * list()                  -> Promise<{commands:[string], count:int}>
 *
 * Throws McpError (MCP_ERR_003) on adapter failure.
 */

class StateSyncPort {
  /**
   * Get the state for a given command.
   *
   * @param {string} command
   * @returns {Promise<{command: string, state: object}|null>}
   */
  async get(_command) {
    throw new Error('StateSyncPort.get must be implemented by an adapter');
  }

  /**
   * Update or create state for a given command.
   *
   * @param {string} command
   * @param {object} updates
   * @returns {Promise<{command: string, state: object}>}
   */
  async update(_command, _updates) {
    throw new Error('StateSyncPort.update must be implemented by an adapter');
  }

  /**
   * List all registered command names.
   *
   * @returns {Promise<{commands: string[], count: number}>}
   */
  async list() {
    throw new Error('StateSyncPort.list must be implemented by an adapter');
  }
}

module.exports = { StateSyncPort };
