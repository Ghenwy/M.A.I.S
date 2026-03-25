'use strict';
/**
 * MaisMcp - StateAdapter
 * Implements StateSyncPort via state-sync.js shared utility.
 * Wraps synchronous state-sync functions in async interface.
 */

const path = require('path');
const { createAdapterError } = require('../../domain/errors');

// Resolve project root: 7 levels up from this file
// __dirname = .../MaisMcp/src/adapters/state/
const FRAMEWORK_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');

const STATE_SYNC_PATH = path.join(
  FRAMEWORK_ROOT,
  '.claude',
  'core',
  'scripts',
  'shared',
  'state-sync'
);

let _stateSyncModule = null;

/**
 * Lazy-load the state-sync module to defer require-time errors.
 *
 * @returns {{ getState, updateState, registerState, listCommands }}
 */
function loadStateSyncModule() {
  if (_stateSyncModule) {
    return _stateSyncModule;
  }

  try {
    _stateSyncModule = require(STATE_SYNC_PATH);
  } catch (err) {
    throw createAdapterError(`Failed to load state-sync module: ${err.message}`);
  }

  return _stateSyncModule;
}

class StateAdapter {
  /**
   * Get the state for a given command.
   *
   * @param {string} command
   * @returns {Promise<{command: string, state: object}|null>}
   */
  async get(command) {
    let stateSync;
    try {
      stateSync = loadStateSyncModule();
    } catch (err) {
      throw err;
    }

    let state;
    try {
      state = stateSync.getState(command);
    } catch (err) {
      throw createAdapterError(`getState failed: ${err.message}`);
    }

    if (!state) {
      return null;
    }

    return { command, state };
  }

  /**
   * Update or create state for a given command.
   * Registers first if command does not yet exist.
   *
   * @param {string} command
   * @param {object} updates
   * @returns {Promise<{command: string, state: object}>}
   */
  async update(command, updates) {
    let stateSync;
    try {
      stateSync = loadStateSyncModule();
    } catch (err) {
      throw err;
    }

    try {
      const existing = stateSync.getState(command);
      if (!existing) {
        stateSync.registerState(command, updates);
      } else {
        stateSync.updateState(command, updates);
      }
    } catch (err) {
      throw createAdapterError(`updateState failed: ${err.message}`);
    }

    let finalState;
    try {
      finalState = stateSync.getState(command);
    } catch (err) {
      throw createAdapterError(`getState after update failed: ${err.message}`);
    }

    return { command, state: finalState };
  }

  /**
   * List all registered command names.
   *
   * @returns {Promise<{commands: string[], count: number}>}
   */
  async list() {
    let stateSync;
    try {
      stateSync = loadStateSyncModule();
    } catch (err) {
      throw err;
    }

    let commands;
    try {
      commands = stateSync.listCommands();
    } catch (err) {
      throw createAdapterError(`listCommands failed: ${err.message}`);
    }

    const safeCommands = Array.isArray(commands) ? commands : [];

    return { commands: safeCommands, count: safeCommands.length };
  }
}

module.exports = { StateAdapter };
