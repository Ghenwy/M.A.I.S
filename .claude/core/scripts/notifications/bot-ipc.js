'use strict';
/** @owner mais_ops_docs_one */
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

let _cachedIpcDir = null;

/**
 * Resolve IPC directory from config (cached after first resolution).
 * @returns {string} absolute path to IPC directory
 */
function getIpcDir() {
  if (_cachedIpcDir) return _cachedIpcDir;
  const cfg = getControlConfig();
  const resolved = path.resolve(PROJECT_ROOT, cfg.ipc_dir);
  // SEC-013: Prevent path traversal outside project root
  if (!resolved.startsWith(PROJECT_ROOT + path.sep) && resolved !== PROJECT_ROOT) {
    _cachedIpcDir = path.join(PROJECT_ROOT, '.claude', 'Framework', 'temp', 'bot-ipc');
    return _cachedIpcDir;
  }
  _cachedIpcDir = resolved;
  return _cachedIpcDir;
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
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  const data = Object.assign({}, state, { last_update: new Date().toISOString() });
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmp, file); // SC-010: atomic rename
}

/**
 * Append a command entry to bot-commands.jsonl (append-only, ndjson).
 *
 * @param {Object} cmd - Command object { action, token?, userId?, ts? }
 */
function appendBotCommand(cmd) {
  const file = getCommandsFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const entry = Object.assign({}, cmd, { ts: cmd.ts || new Date().toISOString() });
  fs.appendFileSync(file, JSON.stringify(entry) + '\n', 'utf8');
}

/**
 * Read all pending commands from bot-commands.jsonl, clear the file, and return array.
 * Skips malformed JSON lines without crashing.
 *
 * BUG-003 fix: uses atomic rename swap pattern to avoid race condition where bot writes
 * a new command between our READ and CLEAR. renameSync atomically claims the file;
 * any new writes by the bot go to a fresh bot-commands.jsonl, not to the tmp we hold.
 *
 * @returns {Object[]} array of parsed command objects
 */
function drainBotCommands() {
  const file = getCommandsFile();
  const tmp = file + '.drain';
  try {
    // Atomic claim: rename original to .drain so bot writes to a fresh file.
    fs.renameSync(file, tmp);
  } catch (_e) {
    // File does not exist or rename failed - no commands to drain.
    return [];
  }
  try {
    const raw = fs.readFileSync(tmp, 'utf8');
    try { fs.unlinkSync(tmp); } catch (_e) { /* intentional: temp file cleanup */ }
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
    try { fs.unlinkSync(tmp); } catch (_e2) { /* intentional: temp file cleanup */ }
    return [];
  }
}

/**
 * Watch state-sync.json for changes, calling callback on change.
 * Debounces rapid consecutive events (100ms).
 *
 * BUG-005 fix: watches the DIRECTORY instead of the file. On Linux, atomic writes via
 * renameSync(tmp -> file) generate a 'rename' event on the file inode, which causes
 * fs.watch(file) to lose the watcher after the first rename. Watching the directory
 * and filtering for the target filename avoids this problem entirely.
 *
 * @param {Function} callback - Called when state file changes
 * @returns {fs.FSWatcher} watcher for cleanup
 */
function watchState(callback) {
  const file = getStateFile();
  const dir = path.dirname(file);
  const targetName = path.basename(file);
  let debounceTimer = null;
  try {
    return fs.watch(dir, (eventType, filename) => {
      if (filename !== targetName) return;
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
 * Merge partial fields into current state (read-modify-write shorthand).
 *
 * @param {Object} partial - Fields to merge into current state
 */
function updateState(partial) {
  const state = readState();
  Object.assign(state, partial);
  writeState(state);
}

/**
 * Write a pending HITL approval request to state-sync.json.
 *
 * @param {Object} request - { action, description, token, ts }
 */
function writePendingApproval(request) {
  updateState({ pending_approval: Object.assign({}, request, { ts: new Date().toISOString() }) });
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

/** Reset IPC dir cache (useful for testing). */
function resetCache() { _cachedIpcDir = null; }

module.exports = {
  readState,
  writeState,
  updateState,
  appendBotCommand,
  drainBotCommands,
  watchState,
  writePid,
  readPid,
  cleanupIpc,
  writePendingApproval,
  readPendingApproval,
  clearPendingApproval,
  getIpcDir,
  resetCache
};
