/**
 * bot-ipc.test.js - Unit tests for bot-ipc module
 *
 * Tests: writeState/readState round-trip, appendBotCommand/drainBotCommands,
 *        atomic write, writePid/readPid, writePendingApproval/readPendingApproval
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

// We need to use a test IPC directory to avoid polluting production state
const TEST_IPC_DIR = path.join(__dirname, '../../../Framework/temp/agents/test-ipc-unit');

// Override the config so bot-ipc uses test directory
// We do this by temporarily patching the getControlConfig result
// Since bot-ipc calls getControlConfig on each operation, we mock it
const notifConfig = require('../../scripts/notifications/notification-config');
const originalGetControlConfig = notifConfig.getControlConfig;
notifConfig.getControlConfig = function() {
  return Object.assign({}, originalGetControlConfig(), {
    control_enabled: true,
    ipc_dir: path.relative(path.resolve(__dirname, '../../../../'), TEST_IPC_DIR) + '/'
  });
};

// Now load bot-ipc (it will use the mocked config)
// We need to clear the require cache first to ensure fresh load
delete require.cache[require.resolve('../../scripts/notifications/bot-ipc')];
const {
  readState,
  writeState,
  appendBotCommand,
  drainBotCommands,
  writePid,
  readPid,
  cleanupIpc,
  writePendingApproval,
  readPendingApproval,
  clearPendingApproval
} = require('../../scripts/notifications/bot-ipc');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (e) {
    console.log(`  [FAIL] ${name}: ${e.message}`);
    failed++;
  }
}

// Setup: ensure test directory exists and is clean
function setup() {
  if (!fs.existsSync(TEST_IPC_DIR)) {
    fs.mkdirSync(TEST_IPC_DIR, { recursive: true });
  }
  // Clean all test files
  ['state-sync.json', 'bot-commands.jsonl', 'cli.pid'].forEach(f => {
    try { fs.unlinkSync(path.join(TEST_IPC_DIR, f)); } catch (_e) {}
  });
}

function teardown() {
  try {
    fs.rmSync(TEST_IPC_DIR, { recursive: true, force: true });
  } catch (_e) {}
  // Restore original getControlConfig
  notifConfig.getControlConfig = originalGetControlConfig;
}

console.log('\n=== bot-ipc.test.js ===\n');

setup();

// --- writeState / readState ---
console.log('writeState / readState:');

test('writeState and readState round-trip', () => {
  const state = { status: 'running', phase: 'P1', session_id: 'test-session' };
  writeState(state);
  const result = readState();
  assert.strictEqual(result.status, 'running', 'status must match');
  assert.strictEqual(result.phase, 'P1', 'phase must match');
  assert.strictEqual(result.session_id, 'test-session', 'session_id must match');
  assert.ok(result.last_update, 'last_update must be added');
});

test('readState returns empty object when file absent', () => {
  try { fs.unlinkSync(path.join(TEST_IPC_DIR, 'state-sync.json')); } catch (_e) {}
  const result = readState();
  assert.deepStrictEqual(result, {}, 'must return {} when file absent');
});

test('atomic write: tmp file does not persist', () => {
  const state = { status: 'atomic_test' };
  writeState(state);
  const tmpFile = path.join(TEST_IPC_DIR, 'state-sync.json.tmp');
  assert.strictEqual(fs.existsSync(tmpFile), false, 'tmp file must not persist after rename');
});

test('readState handles malformed JSON gracefully', () => {
  fs.writeFileSync(path.join(TEST_IPC_DIR, 'state-sync.json'), 'NOT_JSON{{{', 'utf8');
  const result = readState();
  assert.deepStrictEqual(result, {}, 'malformed JSON must return {}');
});

// --- appendBotCommand / drainBotCommands ---
console.log('\nappendBotCommand / drainBotCommands:');

test('appendBotCommand and drainBotCommands round-trip', () => {
  // Ensure commands file is clean
  try { fs.unlinkSync(path.join(TEST_IPC_DIR, 'bot-commands.jsonl')); } catch (_e) {}
  appendBotCommand({ action: 'approved', token: 'tok1', userId: 111 });
  appendBotCommand({ action: 'rejected', token: 'tok2', userId: 222 });
  const cmds = drainBotCommands();
  assert.strictEqual(cmds.length, 2, 'must drain 2 commands');
  assert.strictEqual(cmds[0].action, 'approved', 'first action must be approved');
  assert.strictEqual(cmds[1].action, 'rejected', 'second action must be rejected');
  assert.ok(cmds[0].ts, 'ts must be present');
});

test('drainBotCommands clears file after read', () => {
  try { fs.unlinkSync(path.join(TEST_IPC_DIR, 'bot-commands.jsonl')); } catch (_e) {}
  appendBotCommand({ action: 'test' });
  drainBotCommands(); // consume
  const second = drainBotCommands(); // should be empty
  assert.strictEqual(second.length, 0, 'file must be cleared after drain');
});

test('drainBotCommands handles empty file gracefully', () => {
  try { fs.unlinkSync(path.join(TEST_IPC_DIR, 'bot-commands.jsonl')); } catch (_e) {}
  const result = drainBotCommands();
  assert.deepStrictEqual(result, [], 'empty/missing file must return []');
});

test('drainBotCommands skips malformed JSON lines', () => {
  const file = path.join(TEST_IPC_DIR, 'bot-commands.jsonl');
  fs.writeFileSync(file, 'NOT_JSON\n{"action":"valid"}\nBAD{{{' + '\n', 'utf8');
  const cmds = drainBotCommands();
  assert.strictEqual(cmds.length, 1, 'must skip malformed lines');
  assert.strictEqual(cmds[0].action, 'valid', 'valid line must be parsed');
});

// --- writePid / readPid ---
console.log('\nwritePid / readPid:');

test('writePid and readPid round-trip', () => {
  writePid(12345);
  const pid = readPid();
  assert.strictEqual(pid, 12345, 'pid must match');
});

test('readPid returns null when file absent', () => {
  cleanupIpc();
  const pid = readPid();
  assert.strictEqual(pid, null, 'must return null when file absent');
});

// --- writePendingApproval / readPendingApproval / clearPendingApproval ---
console.log('\nwritePendingApproval / readPendingApproval:');

test('writePendingApproval and readPendingApproval round-trip', () => {
  writeState({ status: 'running' }); // ensure state file exists
  writePendingApproval({ action: 'deploy', description: 'Deploy to prod', token: 'tok123' });
  const approval = readPendingApproval();
  assert.ok(approval, 'approval must be present');
  assert.strictEqual(approval.action, 'deploy', 'action must match');
  assert.strictEqual(approval.token, 'tok123', 'token must match');
});

test('clearPendingApproval removes approval', () => {
  writeState({ status: 'running' });
  writePendingApproval({ action: 'test' });
  clearPendingApproval();
  const approval = readPendingApproval();
  assert.strictEqual(approval, null, 'approval must be null after clear');
});

// Cleanup
teardown();

// Summary
console.log(`\n=== Results: ${passed} passed, ${failed} failed ===\n`);
if (failed > 0) process.exit(1);
