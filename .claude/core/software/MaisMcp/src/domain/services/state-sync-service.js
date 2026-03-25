'use strict';
/**
 * MaisMcp - StateSyncService
 * Use case: orchestrates StateSyncPort to get, update, and list command state.
 * Pure domain logic -- no I/O, no direct dependencies on infrastructure.
 */

const { createValidationError } = require('../errors');

class StateSyncService {
  /**
   * @param {import('../ports/state-sync-port').StateSyncPort} stateSyncPort
   */
  constructor(stateSyncPort) {
    this._stateSyncPort = stateSyncPort;
  }

  /**
   * Get the state for a command.
   *
   * @param {string} command - Command name
   * @returns {Promise<{command: string, state: object}|null>}
   */
  async get(command) {
    if (!command || typeof command !== 'string' || command.trim().length === 0) {
      throw createValidationError('command must be a non-empty string');
    }

    const result = await this._stateSyncPort.get(command.trim());
    return result;
  }

  /**
   * Update or create state for a command.
   *
   * @param {string} command - Command name
   * @param {object} updates - Partial state updates to apply
   * @returns {Promise<{command: string, state: object}>}
   */
  async update(command, updates) {
    if (!command || typeof command !== 'string' || command.trim().length === 0) {
      throw createValidationError('command must be a non-empty string');
    }

    if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
      throw createValidationError('updates must be a non-null object');
    }

    const result = await this._stateSyncPort.update(command.trim(), updates);
    return result;
  }

  /**
   * List all registered command names.
   *
   * @returns {Promise<{commands: string[], count: number}>}
   */
  async list() {
    const result = await this._stateSyncPort.list();
    return result;
  }
}

module.exports = { StateSyncService };
