/**
 * CONTRACT-004: notification-config schema validation
 */
'use strict';

const path = require('path');
const assert = require('assert');

const configPath = path.resolve(__dirname, '../../scripts/notifications/notification-config.js');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log('[PASS] ' + name);
    passed++;
  } catch (e) {
    console.log('[FAIL] ' + name + ': ' + e.message);
    failed++;
  }
}

delete require.cache[configPath];
const { loadConfig, isConfigured, maskToken, DEFAULT_CONFIG } = require(configPath);

// CONTRACT-004: loadConfig returns object with all 7 required fields
test('CONTRACT-004: loadConfig returns object with 7 fields', () => {
  const cfg = loadConfig();
  const required = ['enabled', 'bot_token', 'chat_id', 'verbosity', 'batch_window_ms', 'digest_interval_ms', 'allowed_chat_ids'];
  for (const field of required) {
    assert.ok(field in cfg, `Missing field: ${field}`);
  }
});

// CONTRACT-004: loadConfig returns enabled:false with placeholder token
test('CONTRACT-004: loadConfig returns enabled:false when token is placeholder', () => {
  const cfg = loadConfig();
  // settings.template.json has placeholder, so enabled must be false
  assert.strictEqual(cfg.enabled, false, 'Expected enabled:false with placeholder token');
});

// CONTRACT-004: isConfigured returns false with placeholder
test('CONTRACT-004: isConfigured returns false with placeholder token', () => {
  assert.strictEqual(isConfigured(), false, 'Expected false with placeholder token');
});

// CONTRACT-004: maskToken works correctly
test('CONTRACT-004: maskToken returns tg:****XXXX format', () => {
  const masked = maskToken('1234567890:ABCDEFGHIJKlmnop');
  assert.ok(masked.startsWith('tg:****'), `Expected tg:****, got: ${masked}`);
  assert.ok(masked.length > 7, 'maskToken too short');
});

// CONTRACT-004: maskToken with empty token returns safe string
test('CONTRACT-004: maskToken with empty string returns safe string', () => {
  const result = maskToken('');
  assert.ok(typeof result === 'string' && result.length > 0, 'maskToken empty should return safe string');
});

// CONTRACT-004: DEFAULT_CONFIG has correct defaults
test('CONTRACT-004: DEFAULT_CONFIG has batch_window_ms = 30000', () => {
  assert.strictEqual(DEFAULT_CONFIG.batch_window_ms, 30000);
});

test('CONTRACT-004: DEFAULT_CONFIG has digest_interval_ms = 300000', () => {
  assert.strictEqual(DEFAULT_CONFIG.digest_interval_ms, 300000);
});

test('CONTRACT-004: DEFAULT_CONFIG has enabled = false', () => {
  assert.strictEqual(DEFAULT_CONFIG.enabled, false);
});

// CONTRACT-004: allowed_chat_ids is an array
test('CONTRACT-004: loadConfig returns allowed_chat_ids as array', () => {
  const cfg = loadConfig();
  assert.ok(Array.isArray(cfg.allowed_chat_ids), 'allowed_chat_ids must be an array');
});

console.log(`\nNotification Config Tests: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
