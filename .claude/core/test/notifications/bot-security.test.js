/**
 * bot-security.test.js - Unit tests for bot-security module
 *
 * Tests: createAuthMiddleware, generateConfirmToken, validateConfirmToken,
 *        appendAuditLog, checkCooldown, cleanExpiredTokens
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const {
  createAuthMiddleware,
  generateConfirmToken,
  validateConfirmToken,
  cleanExpiredTokens,
  appendAuditLog,
  checkCooldown
} = require('../../scripts/notifications/bot-security');

let passed = 0;
let failed = 0;
const tests = [];

function test(name, fn) {
  tests.push({ name, fn, async: false });
}

function testAsync(name, fn) {
  tests.push({ name, fn, async: true });
}

console.log('\n=== bot-security.test.js ===\n');

// --- createAuthMiddleware ---
console.log('createAuthMiddleware:');

testAsync('allows authorized user', async () => {
  const middleware = createAuthMiddleware([1295523134]);
  let nextCalled = false;
  const ctx = { from: { id: 1295523134, is_bot: false }, message: { text: '/status' } };
  await middleware(ctx, async () => { nextCalled = true; });
  assert.strictEqual(nextCalled, true, 'next() should be called for authorized user');
});

testAsync('blocks unauthorized user (silent drop)', async () => {
  const middleware = createAuthMiddleware([1295523134]);
  let nextCalled = false;
  const ctx = { from: { id: 9999999, is_bot: false }, message: { text: '/status' } };
  await middleware(ctx, async () => { nextCalled = true; });
  assert.strictEqual(nextCalled, false, 'next() must NOT be called for unauthorized user');
});

testAsync('blocks bots (is_bot=true)', async () => {
  const middleware = createAuthMiddleware([1295523134]);
  let nextCalled = false;
  const ctx = { from: { id: 1295523134, is_bot: true }, message: { text: '/status' } };
  await middleware(ctx, async () => { nextCalled = true; });
  assert.strictEqual(nextCalled, false, 'bots must be blocked');
});

testAsync('handles missing from (no crash)', async () => {
  const middleware = createAuthMiddleware([1295523134]);
  const ctx = { from: null, message: null };
  await middleware(ctx, async () => {});
});

// --- generateConfirmToken / validateConfirmToken ---
console.log('\ngenerateConfirmToken / validateConfirmToken:');

test('generates unique tokens', () => {
  const t1 = generateConfirmToken('stop', {});
  const t2 = generateConfirmToken('stop', {});
  assert.notStrictEqual(t1, t2, 'tokens must be unique');
  assert.strictEqual(typeof t1, 'string', 'token must be string');
  assert.strictEqual(t1.length, 32, 'token must be 32 hex chars');
});

test('validates token within TTL', () => {
  const token = generateConfirmToken('stop', { userId: 123 });
  const result = validateConfirmToken(token, 60000); // 60s TTL
  assert.ok(result, 'token must be valid within TTL');
  assert.strictEqual(result.action, 'stop', 'action must match');
  assert.deepStrictEqual(result.params, { userId: 123 }, 'params must match');
});

test('single-use: second validation returns null', () => {
  const token = generateConfirmToken('stop', {});
  validateConfirmToken(token, 60000); // first use
  const result = validateConfirmToken(token, 60000); // second use
  assert.strictEqual(result, null, 'token must be single-use');
});

test('returns null for expired token (TTL=-1)', () => {
  const token = generateConfirmToken('approve', {});
  // TTL=-1ms means any token is expired immediately
  const result = validateConfirmToken(token, -1);
  assert.strictEqual(result, null, 'expired token must return null');
});

test('returns null for unknown token', () => {
  const result = validateConfirmToken('nonexistent_token_xyz_123', 60000);
  assert.strictEqual(result, null, 'unknown token must return null');
});

// BUG-002 fix tests: same-user (expectedUserId) validation
test('validates token when expectedUserId matches initiator', () => {
  const token = generateConfirmToken('stop', { userId: 42 });
  const result = validateConfirmToken(token, 60000, 42);
  assert.ok(result, 'token must be valid when userId matches');
  assert.strictEqual(result.action, 'stop', 'action must match');
});

test('returns null when expectedUserId does not match initiator (SC-011)', () => {
  const token = generateConfirmToken('stop', { userId: 42 });
  const result = validateConfirmToken(token, 60000, 999); // different userId
  assert.strictEqual(result, null, 'token must be invalid when userId does not match initiator');
});

test('validates token without expectedUserId (backward compat - no userId check)', () => {
  const token = generateConfirmToken('approve', { action: 'deploy' });
  const result = validateConfirmToken(token, 60000); // no expectedUserId
  assert.ok(result, 'token without userId check must still validate');
});

// --- appendAuditLog ---
console.log('\nappendAuditLog:');

test('does not throw on valid entry', () => {
  try {
    appendAuditLog({ event: 'TEST_EVENT', userId: 123, detail: 'unit test' });
    assert.ok(true, 'appendAuditLog must not throw');
  } catch (e) {
    throw new Error(`appendAuditLog threw: ${e.message}`);
  }
});

// --- checkCooldown ---
console.log('\ncheckCooldown:');

test('first use returns false (allowed)', () => {
  const result = checkCooldown(888001, 'test_cmd_a', 5000);
  assert.strictEqual(result, false, 'first use must return false (allowed)');
});

test('second immediate use returns true (in cooldown)', () => {
  const userId = 888002;
  checkCooldown(userId, 'test_cmd_b', 5000); // first use
  const result = checkCooldown(userId, 'test_cmd_b', 5000); // second immediate
  assert.strictEqual(result, true, 'second use within cooldown must return true (blocked)');
});

test('different commands have independent cooldowns', () => {
  const userId = 888003;
  checkCooldown(userId, 'cmdA_indep', 5000);
  const result = checkCooldown(userId, 'cmdB_indep', 5000);
  assert.strictEqual(result, false, 'different commands must have independent cooldowns');
});

// --- cleanExpiredTokens ---
console.log('\ncleanExpiredTokens:');

test('cleanExpiredTokens removes expired tokens', () => {
  const token = generateConfirmToken('expire_cleanup', {});
  cleanExpiredTokens(0); // TTL=0, should remove all tokens (elapsed > 0)
  // Since cleanExpiredTokens deletes where now - ts > ttlMs (> 0), at least 1ms passes
  // We use a tiny delay via a loop to ensure time passes
  const end = Date.now() + 2; // spin 2ms
  while (Date.now() < end) {}
  cleanExpiredTokens(0);
  const result = validateConfirmToken(token, 60000);
  assert.strictEqual(result, null, 'cleaned token must not validate');
});

// Run all tests
(async () => {
  for (const t of tests) {
    try {
      if (t.async) {
        await t.fn();
      } else {
        t.fn();
      }
      console.log(`  [PASS] ${t.name}`);
      passed++;
    } catch (e) {
      console.log(`  [FAIL] ${t.name}: ${e.message}`);
      failed++;
    }
  }
  console.log(`\n=== Results: ${passed} passed, ${failed} failed ===\n`);
  if (failed > 0) process.exit(1);
})();
