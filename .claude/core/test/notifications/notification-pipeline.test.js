/**
 * CONTRACT-002: notification-pipeline DEDUP rejects duplicates
 */
'use strict';

const path = require('path');
const assert = require('assert');

const pipelinePath = path.resolve(__dirname, '../../scripts/notifications/notification-pipeline.js');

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

function testAsync(name, fn) {
  return fn().then(() => {
    console.log('[PASS] ' + name);
    passed++;
  }).catch(e => {
    console.log('[FAIL] ' + name + ': ' + e.message);
    failed++;
  });
}

delete require.cache[pipelinePath];
const pipeline = require(pipelinePath);

// CONTRACT-002: DEDUP rejects duplicate event in same time window
test('CONTRACT-002: isDuplicate returns false for first occurrence', () => {
  const eventType = 'test.dedup.' + Date.now();
  const result = pipeline.isDuplicate(eventType, { task: 'test-task-unique-' + Date.now() });
  assert.strictEqual(result, false, 'First occurrence should not be duplicate');
});

test('CONTRACT-002: isDuplicate returns true for immediate repeat', () => {
  const uniqueId = 'dedup-test-' + Date.now();
  const eventType = 'task.completed';
  const payload = { task: uniqueId, plan: uniqueId };
  pipeline.isDuplicate(eventType, payload); // first call - register
  const result = pipeline.isDuplicate(eventType, payload); // second call - should be dedup
  assert.strictEqual(result, true, 'Second occurrence in same window should be duplicate');
});

// CONTRACT-002: route returns correct priority
test('CONTRACT-002: route returns IMMEDIATE for task.failed', () => {
  const prio = pipeline.route('task.failed');
  assert.strictEqual(prio, 'IMMEDIATE');
});

test('CONTRACT-002: route returns BATCHED for task.started', () => {
  const prio = pipeline.route('task.started');
  assert.strictEqual(prio, 'BATCHED');
});

test('CONTRACT-002: route returns DIGEST for agent.idle', () => {
  const prio = pipeline.route('agent.idle');
  assert.strictEqual(prio, 'DIGEST');
});

test('CONTRACT-002: route returns BATCHED (default) for unknown event', () => {
  const prio = pipeline.route('unknown.event.xyz');
  assert.strictEqual(prio, 'BATCHED');
});

// CONTRACT-002: process does not throw with null event
(async () => {
  await testAsync('CONTRACT-002: process does not throw with null event', async () => {
    await assert.doesNotReject(() => pipeline.process(null));
  });

  await testAsync('CONTRACT-002: process does not throw with empty event', async () => {
    await assert.doesNotReject(() => pipeline.process({}));
  });

  // Shutdown cleanup
  pipeline.shutdown();

  console.log(`\nNotification Pipeline Tests: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
