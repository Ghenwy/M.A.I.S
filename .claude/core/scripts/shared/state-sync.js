/**
 * MAIS+ State Sync
 * Cross-command state synchronization
 *
 * Eliminates ~50 lines of duplication per command
 *
 * @version 1.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');
const { readJson, writeJson, ensureDir } = require('./file-utils');

const STATE_FILE = path.join('.claude', 'Framework', 'temp', 'state-sync.json');

/**
 * Read all states from state file
 *
 * @returns {Object} All registered states
 */
function readAllStates() {
  if (!fs.existsSync(STATE_FILE)) {
    return {};
  }

  try {
    return readJson(STATE_FILE);
  } catch (e) {
    return {};
  }
}

/**
 * Write all states to state file
 *
 * @param {Object} states - All states to write
 * @returns {void}
 */
function writeAllStates(states) {
  ensureDir(path.dirname(STATE_FILE));
  writeJson(STATE_FILE, states);
}

/**
 * Register a new command state
 *
 * @param {string} command - Command name
 * @param {Object} state - Initial state object
 * @returns {Object} Registered state
 */
function registerState(command, state = {}) {
  const allStates = readAllStates();

  allStates[command] = {
    ...state,
    registered_at: state.registered_at || new Date().toISOString(),
    last_updated: new Date().toISOString()
  };

  writeAllStates(allStates);

  return allStates[command];
}

/**
 * Update existing command state
 *
 * @param {string} command - Command name
 * @param {Object} updates - State updates to merge
 * @returns {Object|null} Updated state or null if command not registered
 */
function updateState(command, updates) {
  const allStates = readAllStates();

  if (!allStates[command]) {
    return null;
  }

  allStates[command] = {
    ...allStates[command],
    ...updates,
    last_updated: new Date().toISOString()
  };

  writeAllStates(allStates);

  return allStates[command];
}

/**
 * Get command state
 *
 * @param {string} command - Command name
 * @returns {Object|null} Command state or null if not registered
 */
function getState(command) {
  const allStates = readAllStates();
  return allStates[command] || null;
}

/**
 * Delete command state
 *
 * @param {string} command - Command name
 * @returns {boolean} True if state was deleted
 */
function deleteState(command) {
  const allStates = readAllStates();

  if (!allStates[command]) {
    return false;
  }

  delete allStates[command];
  writeAllStates(allStates);

  return true;
}

/**
 * List all registered commands
 *
 * @returns {string[]} Array of command names
 */
function listCommands() {
  const allStates = readAllStates();
  return Object.keys(allStates);
}

/**
 * Clear all states
 *
 * @returns {void}
 */
function clearAllStates() {
  writeAllStates({});
}

/**
 * Get stale states (older than specified minutes)
 *
 * @param {number} minutes - Age threshold in minutes
 * @returns {Object[]} Array of stale states
 */
function getStaleStates(minutes = 60) {
  const allStates = readAllStates();
  const threshold = new Date(Date.now() - minutes * 60 * 1000);
  const stale = [];

  for (const [command, state] of Object.entries(allStates)) {
    const lastUpdated = new Date(state.last_updated);
    if (lastUpdated < threshold) {
      stale.push({ command, state, age: lastUpdated });
    }
  }

  return stale;
}

/**
 * State sync manager class
 * Provides object-oriented interface for state management
 */
class StateSyncManager {
  constructor(commandName) {
    this.command = commandName;
  }

  /**
   * Initialize command state
   */
  init(initialState = {}) {
    return registerState(this.command, initialState);
  }

  /**
   * Update command state
   */
  update(updates) {
    return updateState(this.command, updates);
  }

  /**
   * Get command state
   */
  get() {
    return getState(this.command);
  }

  /**
   * Delete command state
   */
  delete() {
    return deleteState(this.command);
  }

  /**
   * Set a specific key in command state
   */
  set(key, value) {
    const current = this.get() || {};
    return this.update({ [key]: value });
  }

  /**
   * Get a specific key from command state
   */
  getValue(key, defaultValue = null) {
    const state = this.get();
    return state && state.hasOwnProperty(key) ? state[key] : defaultValue;
  }
}

/**
 * CLI entry point
 */
async function main() {
  const args = process.argv.slice(2);

  let operation = null;
  let command = null;
  let key = null;
  let value = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--register' || args[i] === '--update' || args[i] === '--get' || args[i] === '--delete' || args[i] === '--list') {
      operation = args[i].replace('--', '');
      command = args[++i];
    } else if (args[i] === '--set') {
      operation = 'set';
      command = args[++i];
      key = args[++i];
      value = args[++i];
    }
  }

  if (!operation) {
    console.error('Usage: node state-sync.js --register <command> | --update <command> | --get <command> | --delete <command> | --list | --set <command> <key> <value>');
    process.exit(1);
  }

  switch (operation) {
    case 'register':
      const registered = registerState(command, { status: 'registered' });
      console.log(JSON.stringify(registered, null, 2));
      break;

    case 'update':
      console.error('Error: --update requires JSON data via stdin (not implemented in CLI)');
      process.exit(1);

    case 'get':
      const state = getState(command);
      if (!state) {
        console.error(`Error: Command '${command}' not registered`);
        process.exit(1);
      }
      console.log(JSON.stringify(state, null, 2));
      break;

    case 'delete':
      const deleted = deleteState(command);
      console.log(deleted ? 'Deleted' : 'Not found');
      break;

    case 'list':
      const commands = listCommands();
      console.log('Registered commands:');
      commands.forEach(c => console.log('  -', c));
      break;

    case 'set':
      const manager = new StateSyncManager(command);
      manager.set(key, value);
      console.log(`Set ${command}.${key} = ${value}`);
      break;
  }

  process.exit(0);
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  registerState,
  updateState,
  getState,
  deleteState,
  listCommands,
  clearAllStates,
  getStaleStates,
  StateSyncManager
};
