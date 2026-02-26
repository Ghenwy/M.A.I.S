/**
 * MAIS+ Bot IPC - File-based inter-process communication
 *
 * Provides read/write access to shared state files between CLI and bot daemon:
 *   - state-sync.json: CLI writes, Bot reads (status, heartbeat, pending approvals)
 *   - bot-commands.jsonl: Bot writes, CLI reads (append-only command queue)
 *   - cli.pid: CLI PID file for liveness check
 *
 * Schema:
 *   state-sync.json: { status, phase, session_id, last_update, last_heartbeat, pending_approval? }
 *   bot-commands.jsonl: ndjson lines { action, token, userId, ts }
 *   cli.pid: PID as plain text number
 *
 * SC-010: atomic writes via tmp+rename pattern.
 *
 * @module bot-ipc
 * @version 1.0.0
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { getControlConfig } = require('./notification-config');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');

/**
 * Resolve IPC directory from config.
 * @returns {string} absolute path to IPC directory
 */
function getIpcDir() {
  const cfg = getControlConfig();
  return path.resolve(PROJECT_ROOT, cfg.ipc_dir);
}

/** @returns {string} absolute path to state-sync.json */
function getStateFile() { return path.join(getIpcDir(), 'state-sync.json'); }

/** @returns {string} absolute path to bot-commands.jsonl */
function getCommandsFile() { return path.join(getIpcDir(), 'bot-commands.jsonl'); }

/** @returns {string} absolute path to cli.pid */
function getPidFile() { return path.join(getIpcDir(), 'cli.pid'); }

/**
 * Read current IPC state from state-sync.json.
 * Returns empty object if file does not exist or is malformed.
 *
 * @returns {Object} parsed state or {}
 */
function readState() {
  try {
    const raw = fs.readFileSync(getStateFile(), 'utf8');
    return JSON.parse(raw);
  } catch (_e) {
    return {};
  }
}

/**
 * Write state to state-sync.json using atomic write (SC-010).
 * Merges provided state with last_update timestamp.
 *
 * @param {Object} state - State object to write
 */
function writeState(state) {
  const file = getStateFile();
  const tmp = file + '.tmp';
  const data = Object.assign({}, state, { last_update: new Date().toISOString() });
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file); // SC-010: atomic rename
}

/**
 * Append a command entry to bot-commands.jsonl (append-only, ndjson).
 *
 * @param {Object} cmd - Command object { action, token?, userId?, ts? }
 */
function appendBotCommand(cmd) {
  const entry = Object.assign({}, cmd, { ts: cmd.ts || new Date().toISOString() });
  fs.appendFileSync(getCommandsFile(), JSON.stringify(entry) + '\n', 'utf8');
}

/**
 * Read all pending commands from bot-commands.jsonl, clear the file, and return array.
 * Skips malformed JSON lines without crashing.
 *
 * @returns {Object[]} array of parsed command objects
 */
function drainBotCommands() {
  const file = getCommandsFile();
  try {
    const raw = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, '', 'utf8'); // clear after read
    return raw
      .split('\n')
      .filter(line => line.trim())
      .reduce((acc, line) => {
        try {
          acc.push(JSON.parse(line));
        } catch (_e) {
          // skip malformed line
        }
        return acc;
      }, []);
  } catch (_e) {
    return [];
  }
}

/**
 * Watch state-sync.json for changes, calling callback on change.
 * Debounces rapid consecutive events (100ms).
 *
 * @param {Function} callback - Called when state file changes
 * @returns {fs.FSWatcher} watcher for cleanup
 */
function watchState(callback) {
  const file = getStateFile();
  let debounceTimer = null;
  try {
    return fs.watch(file, () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(callback, 100);
    });
  } catch (_e) {
    return { close: () => {} };
  }
}

/**
 * Write current process PID to cli.pid.
 *
 * @param {number} pid - Process ID to write
 */
function writePid(pid) {
  fs.writeFileSync(getPidFile(), String(pid), 'utf8');
}

/**
 * Read PID from cli.pid. Returns null if file does not exist.
 *
 * @returns {number|null}
 */
function readPid() {
  try {
    const raw = fs.readFileSync(getPidFile(), 'utf8').trim();
    const n = parseInt(raw, 10);
    return isNaN(n) ? null : n;
  } catch (_e) {
    return null;
  }
}

/**
 * Remove cli.pid file on shutdown.
 */
function cleanupIpc() {
  try {
    fs.unlinkSync(getPidFile());
  } catch (_e) {
    // ignore if not exists
  }
}

/**
 * Write a pending HITL approval request to state-sync.json.
 *
 * @param {Object} request - { action, description, token, ts }
 */
function writePendingApproval(request) {
  const state = readState();
  state.pending_approval = Object.assign({}, request, { ts: new Date().toISOString() });
  writeState(state);
}

/**
 * Read pending HITL approval from state-sync.json.
 *
 * @returns {Object|null}
 */
function readPendingApproval() {
  const state = readState();
  return state.pending_approval || null;
}

/**
 * Clear pending approval from state-sync.json.
 */
function clearPendingApproval() {
  const state = readState();
  delete state.pending_approval;
  writeState(state);
}

module.exports = {
  readState,
  writeState,
  appendBotCommand,
  drainBotCommands,
  watchState,
  writePid,
  readPid,
  cleanupIpc,
  writePendingApproval,
  readPendingApproval,
  clearPendingApproval,
  getIpcDir
};
