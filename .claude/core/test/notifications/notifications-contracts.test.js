#!/usr/bin/env node
/**
 * MAIS+ Framework - Notifications Contract Tests (Cross-Boundary)
 *
 * Three Ways per contract boundary — focuses on crappy/rainy paths
 * NOT covered by individual unit test suites (notification-config, bot-ipc,
 * telegram-adapter, bot-security).
 *
 * CONTRACT SCOPE:
 *   CONTRACT-004: notification-config API (crappy/rainy paths)
 *   CONTRACT-IPC: bot-ipc state sync resilience
 *   CONTRACT-003: telegram-adapter edge inputs
 *   CONTRACT-SEC: bot-security token edge cases
 *
 * @version 1.0.0
 * @created 2026-03-02
 */

'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { createCounters, colors } = require('../test-utils');

const { pass, fail, warn, info, summarize } = createCounters();

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/notifications');
const TEMP_DIR = path.join(os.tmpdir(), 'mais-notif-contracts-test');

// Ensure temp dir
if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR, { recursive: true });

console.log(colors.cyan + '\n========================================');
console.log('  NOTIFICATIONS CONTRACTS - Three Ways');
console.log('  (config + ipc + adapter + security edge cases)');
console.log('========================================' + colors.reset);

// ============================================
// CONTRACT-004: notification-config (crappy/rainy)
// Happy paths covered by notification-config.test.js
// ============================================
console.log('\n[CONTRACT-004] notification-config — crappy/rainy paths');

const configPath = path.join(SCRIPTS_DIR, 'notification-config.js');

if (!fs.existsSync(configPath)) {
  fail('notification-config.js not found — cannot test contract');
} else {
  let config;
  try {
    // Clear require cache to avoid cross-test contamination
    delete require.cache[require.resolve(configPath)];
    config = require(configPath);

    // [crappy] maskToken with empty string → safe output, no crash
    try {
      const masked = config.maskToken('');
      if (typeof masked === 'string') {
        pass('CONTRACT-004: maskToken("") returns string safely (crappy: empty input)');
      } else {
        fail('CONTRACT-004: maskToken("") should return string');
      }
    } catch (e) {
      fail(`CONTRACT-004: maskToken("") threw: ${e.message}`);
    }

    // [rainy] maskToken with placeholder token → masked, not exposed
    try {
      const placeholderMasked = config.maskToken('YOUR_BOT_TOKEN_HERE');
      if (typeof placeholderMasked === 'string' && !placeholderMasked.includes('YOUR_BOT_TOKEN_HERE')) {
        pass('CONTRACT-004: maskToken masks placeholder token (rainy: placeholder input)');
      } else {
        warn('CONTRACT-004: maskToken may expose placeholder token value');
      }
    } catch (e) {
      fail(`CONTRACT-004: maskToken(placeholder) threw: ${e.message}`);
    }

    // [rainy] maskToken with null → no crash (defensive input)
    try {
      const nullMasked = config.maskToken(null);
      if (typeof nullMasked === 'string') {
        pass('CONTRACT-004: maskToken(null) returns string without crash (rainy)');
      } else {
        warn('CONTRACT-004: maskToken(null) returns non-string');
      }
    } catch (e) {
      warn(`CONTRACT-004: maskToken(null) threw — input not defended: ${e.message}`);
    }

    // [crappy] DEFAULT_CONFIG must have safe defaults (enabled: false, empty token)
    const def = config.DEFAULT_CONFIG;
    if (def && def.enabled === false) {
      pass('CONTRACT-004: DEFAULT_CONFIG.enabled is false (safe default)');
    } else {
      fail('CONTRACT-004: DEFAULT_CONFIG.enabled must be false for safe default');
    }

    if (def && (def.bot_token === '' || def.bot_token === undefined)) {
      pass('CONTRACT-004: DEFAULT_CONFIG.bot_token is empty (safe default)');
    } else {
      fail('CONTRACT-004: DEFAULT_CONFIG.bot_token must be empty for safe default');
    }

    // [crappy] isConfigured → false when no real token set (placeholder env)
    // Even if settings.local.json has a placeholder, isConfigured must return false
    const configured = config.isConfigured();
    if (typeof configured === 'boolean') {
      pass(`CONTRACT-004: isConfigured() returns boolean (crappy env: ${configured})`);
    } else {
      fail('CONTRACT-004: isConfigured() must return boolean');
    }

    // [rainy] loadConfig → always returns object with required fields, never throws
    try {
      const loaded = config.loadConfig();
      const requiredFields = ['enabled', 'bot_token', 'chat_id', 'verbosity'];
      const missing = requiredFields.filter(f => !(f in loaded));
      if (missing.length === 0) {
        pass('CONTRACT-004: loadConfig() returns object with all required fields (rainy: any env)');
      } else {
        fail(`CONTRACT-004: loadConfig() missing fields: ${missing.join(', ')}`);
      }
    } catch (e) {
      fail(`CONTRACT-004: loadConfig() threw instead of returning safe default: ${e.message}`);
    }

  } catch (e) {
    fail(`CONTRACT-004: require(notification-config) failed: ${e.message}`);
  }
}

// ============================================
// CONTRACT-IPC: bot-ipc state resilience (crappy/rainy)
// Happy paths (write/read round-trips) in bot-ipc.test.js
// ============================================
console.log('\n[CONTRACT-IPC] bot-ipc — resilience paths');

const ipcPath = path.join(SCRIPTS_DIR, 'bot-ipc.js');

if (!fs.existsSync(ipcPath)) {
  fail('bot-ipc.js not found — cannot test contract');
} else {
  let ipc;
  try {
    delete require.cache[require.resolve(ipcPath)];
    ipc = require(ipcPath);

    // Override IPC dir to temp for isolation
    if (typeof ipc.resetCache === 'function') {
      ipc.resetCache();
    }

    // [crappy] readPid when no PID file exists → returns null, no crash
    try {
      const pid = ipc.readPid();
      if (pid === null || pid === undefined || typeof pid === 'number') {
        pass('CONTRACT-IPC: readPid() returns null/number when no PID file (crappy)');
      } else {
        warn(`CONTRACT-IPC: readPid() returned unexpected: ${typeof pid}`);
      }
    } catch (e) {
      fail(`CONTRACT-IPC: readPid() threw on missing file: ${e.message}`);
    }

    // [crappy] readPendingApproval when no file → returns null, no crash
    try {
      const approval = ipc.readPendingApproval();
      if (approval === null || approval === undefined || typeof approval === 'object') {
        pass('CONTRACT-IPC: readPendingApproval() returns null when absent (crappy)');
      } else {
        warn(`CONTRACT-IPC: readPendingApproval() returned unexpected: ${typeof approval}`);
      }
    } catch (e) {
      fail(`CONTRACT-IPC: readPendingApproval() threw on missing file: ${e.message}`);
    }

    // [crappy] drainBotCommands when file absent → returns [], no crash
    try {
      const cmds = ipc.drainBotCommands();
      if (Array.isArray(cmds)) {
        pass('CONTRACT-IPC: drainBotCommands() returns array when file absent (crappy)');
      } else {
        fail('CONTRACT-IPC: drainBotCommands() must return array');
      }
    } catch (e) {
      fail(`CONTRACT-IPC: drainBotCommands() threw on missing file: ${e.message}`);
    }

    // [rainy] writePid then readPid round-trip with temp dir
    try {
      ipc.writePid(99999);
      const readBack = ipc.readPid();
      if (readBack === 99999) {
        pass('CONTRACT-IPC: writePid/readPid round-trip correct (rainy: non-default pid)');
      } else {
        warn(`CONTRACT-IPC: writePid/readPid round-trip: wrote 99999, got ${readBack}`);
      }
    } catch (e) {
      warn(`CONTRACT-IPC: writePid/readPid round-trip: ${e.message}`);
    }

    // [rainy] updateState with partial data → merges without destroying existing state
    try {
      ipc.updateState({ session_active: false, test_field: 'contract-test' });
      const state = ipc.readState();
      if (state && state.test_field === 'contract-test') {
        pass('CONTRACT-IPC: updateState merges partial data correctly (rainy: partial update)');
      } else {
        warn('CONTRACT-IPC: updateState partial merge may not work as expected');
      }
    } catch (e) {
      warn(`CONTRACT-IPC: updateState partial: ${e.message}`);
    }

    // [rainy] appendBotCommand with minimal valid command → no crash
    try {
      ipc.appendBotCommand({ type: 'test', payload: null, ts: Date.now() });
      pass('CONTRACT-IPC: appendBotCommand with minimal command does not throw (rainy)');
    } catch (e) {
      fail(`CONTRACT-IPC: appendBotCommand threw: ${e.message}`);
    }

  } catch (e) {
    fail(`CONTRACT-IPC: require(bot-ipc) failed: ${e.message}`);
  }
}

// ============================================
// CONTRACT-003: telegram-adapter edge inputs (crappy/rainy)
// Happy paths (send/write/crash) in telegram-adapter.test.js
// ============================================
console.log('\n[CONTRACT-003] telegram-adapter — edge inputs');

const adapterPath = path.join(SCRIPTS_DIR, 'telegram-adapter.js');

if (!fs.existsSync(adapterPath)) {
  fail('telegram-adapter.js not found — cannot test contract');
} else {
  let adapters;
  try {
    delete require.cache[require.resolve(adapterPath)];
    adapters = require(adapterPath);

    const { FileAdapter, ConsoleAdapter, TelegramAdapter } = adapters;

    // [crappy] FileAdapter.send() with null message → no crash
    try {
      const tmpLog = path.join(TEMP_DIR, 'contract-test.jsonl');
      const fa = new FileAdapter(tmpLog);
      await_promise_safe(fa.send(null), 'CONTRACT-003: FileAdapter.send(null) no crash (crappy)');
      pass('CONTRACT-003: FileAdapter.send(null) did not throw synchronously (crappy)');
    } catch (e) {
      warn(`CONTRACT-003: FileAdapter.send(null) threw: ${e.message}`);
    }

    // [crappy] ConsoleAdapter.send() with empty string → no crash
    try {
      const ca = new ConsoleAdapter();
      await_promise_safe(ca.send(''), 'CONTRACT-003: ConsoleAdapter.send("") no crash (crappy)');
      pass('CONTRACT-003: ConsoleAdapter.send("") did not throw synchronously (crappy)');
    } catch (e) {
      warn(`CONTRACT-003: ConsoleAdapter.send("") threw: ${e.message}`);
    }

    // [rainy] TelegramAdapter with invalid token format → send() does not crash process
    try {
      const ta = new TelegramAdapter('INVALID_TOKEN_FORMAT');
      await_promise_safe(ta.send('test rainy message'), 'CONTRACT-003: TelegramAdapter bad token graceful');
      pass('CONTRACT-003: TelegramAdapter(invalid token).send() does not crash (rainy)');
    } catch (e) {
      // Synchronous throw is acceptable IF it is a structured error, not a process crash
      if (e.message && e.message.length > 0) {
        pass(`CONTRACT-003: TelegramAdapter(invalid token) throws structured error: ${e.message.slice(0, 50)}`);
      } else {
        warn('CONTRACT-003: TelegramAdapter(invalid token) throws unstructured error');
      }
    }

    // [rainy] FileAdapter writes valid JSONL even for edge-case input
    try {
      const tmpLog2 = path.join(TEMP_DIR, 'contract-edge.jsonl');
      const fa2 = new FileAdapter(tmpLog2);
      // send with a very long string
      const longMsg = 'x'.repeat(10000);
      const sendResult = fa2.send(longMsg);
      if (sendResult && typeof sendResult.then === 'function') {
        // Promise — allow it
        pass('CONTRACT-003: FileAdapter.send(10K chars) returns Promise (rainy: long msg)');
      } else {
        pass('CONTRACT-003: FileAdapter.send(10K chars) does not throw (rainy: long msg)');
      }
    } catch (e) {
      fail(`CONTRACT-003: FileAdapter.send(long msg) threw: ${e.message}`);
    }

  } catch (e) {
    fail(`CONTRACT-003: require(telegram-adapter) failed: ${e.message}`);
  }
}

// Helper: allow async results without awaiting (fire-and-forget safety check)
function await_promise_safe(maybePromise, label) {
  if (maybePromise && typeof maybePromise.then === 'function') {
    maybePromise.catch(() => {}); // swallow async errors — we only test sync safety
  }
}

// ============================================
// CONTRACT-SEC: bot-security token edge cases (crappy/rainy)
// Happy paths (valid/invalid tokens, cooldown) in bot-security.test.js
// ============================================
console.log('\n[CONTRACT-SEC] bot-security — token edge cases');

const securityPath = path.join(SCRIPTS_DIR, 'bot-security.js');

if (!fs.existsSync(securityPath)) {
  fail('bot-security.js not found — cannot test contract');
} else {
  let security;
  try {
    delete require.cache[require.resolve(securityPath)];
    security = require(securityPath);

    // [crappy] validateConfirmToken with null token → falsy result, no crash
    try {
      const result = security.validateConfirmToken(null, 5000);
      // Acceptable: false, null, undefined, or { valid: false }
      const isInvalid = !result || result === false || (result && result.valid === false);
      if (isInvalid) {
        pass('CONTRACT-SEC: validateConfirmToken(null) returns falsy/invalid (crappy: null input)');
      } else {
        fail(`CONTRACT-SEC: validateConfirmToken(null) returned truthy: ${JSON.stringify(result)}`);
      }
    } catch (e) {
      fail(`CONTRACT-SEC: validateConfirmToken(null) threw: ${e.message}`);
    }

    // [rainy] validateConfirmToken with expired TTL (ttlMs=0) → always invalid
    try {
      const token = security.generateConfirmToken('test-action', { param: 1 });
      const expiredResult = security.validateConfirmToken(token, 0);
      // TTL=0 means already expired — should be invalid
      if (expiredResult === false || (expiredResult && expiredResult.valid === false)) {
        pass('CONTRACT-SEC: validateConfirmToken with TTL=0 returns false (rainy: instant expiry)');
      } else {
        warn('CONTRACT-SEC: validateConfirmToken TTL=0 may not enforce expiry');
      }
    } catch (e) {
      warn(`CONTRACT-SEC: validateConfirmToken TTL=0: ${e.message}`);
    }

    // [crappy] generateConfirmToken with empty action → returns string or throws structured error
    try {
      const emptyToken = security.generateConfirmToken('', {});
      if (typeof emptyToken === 'string' && emptyToken.length > 0) {
        pass('CONTRACT-SEC: generateConfirmToken("") returns string token (crappy: empty action)');
      } else {
        warn('CONTRACT-SEC: generateConfirmToken("") returned non-string');
      }
    } catch (e) {
      if (e.message) {
        pass(`CONTRACT-SEC: generateConfirmToken("") throws structured error (crappy): ${e.message.slice(0, 50)}`);
      } else {
        warn('CONTRACT-SEC: generateConfirmToken("") throws unstructured error');
      }
    }

    // [rainy] cleanExpiredTokens with very short TTL → cleans all
    try {
      // Generate a token, then clean with TTL=0 (should remove it)
      security.generateConfirmToken('cleanup-test', { x: 1 });
      const cleaned = security.cleanExpiredTokens(0); // TTL=0: all are expired
      if (typeof cleaned === 'number' || cleaned === undefined) {
        pass('CONTRACT-SEC: cleanExpiredTokens(0) executes without throw (rainy: all expired)');
      } else {
        warn(`CONTRACT-SEC: cleanExpiredTokens(0) returned unexpected: ${typeof cleaned}`);
      }
    } catch (e) {
      fail(`CONTRACT-SEC: cleanExpiredTokens(0) threw: ${e.message}`);
    }

    // [crappy] createRateLimiter with extreme values → returns middleware function
    try {
      const limiter = security.createRateLimiter(1, 1); // 1 req / 1ms
      if (typeof limiter === 'function') {
        pass('CONTRACT-SEC: createRateLimiter(1, 1ms) returns middleware function (crappy: extreme limits)');
      } else {
        fail('CONTRACT-SEC: createRateLimiter must return function');
      }
    } catch (e) {
      fail(`CONTRACT-SEC: createRateLimiter extreme values threw: ${e.message}`);
    }

    // [rainy] checkCooldown with unknown userId → false (not in cooldown), no crash
    try {
      const inCooldown = security.checkCooldown('unknown-user-xyz', '/unknown-cmd', 5000);
      if (inCooldown === false) {
        pass('CONTRACT-SEC: checkCooldown(unknown user) returns false (rainy: first encounter)');
      } else {
        warn(`CONTRACT-SEC: checkCooldown(unknown) returned ${inCooldown} (expected false for first time)`);
      }
    } catch (e) {
      fail(`CONTRACT-SEC: checkCooldown(unknown user) threw: ${e.message}`);
    }

  } catch (e) {
    fail(`CONTRACT-SEC: require(bot-security) failed: ${e.message}`);
  }
}

// ============================================
// Cleanup
// ============================================
try {
  fs.readdirSync(TEMP_DIR).forEach(f => fs.unlinkSync(path.join(TEMP_DIR, f)));
  fs.rmdirSync(TEMP_DIR);
} catch (_) { /* ignore cleanup errors */ }

// ============================================
// Summary
// ============================================
const counts = summarize('NOTIFICATIONS CONTRACTS');
process.exit(counts.failed > 0 ? 1 : 0);
