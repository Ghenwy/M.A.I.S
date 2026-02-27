/**
 * CONTRACT-001: notification-bus COLON_TO_DOT_MAP >= 10 entries
 * CONTRACT-006: subscriber isolation - handler error does not propagate
 */
'use strict';

const path = require('path');
const assert = require('assert');
const { EventEmitter } = require('events');

const busPath = path.resolve(__dirname, '../../scripts/notifications/notification-bus.js');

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

// Load module fresh for each test
delete require.cache[busPath];
const bus = require(busPath);

// CONTRACT-001: COLON_TO_DOT_MAP has >= 10 entries
test('CONTRACT-001: COLON_TO_DOT_MAP has >= 10 entries', () => {
  const count = Object.keys(bus.COLON_TO_DOT_MAP).length;
  assert.ok(count >= 10, `Expected >= 10 mappings, got ${count}`);
});

// CONTRACT-001: All mapped colon events produce a dot-notation event
test('CONTRACT-001: all colon events map to dot-notation string', () => {
  for (const [k, v] of Object.entries(bus.COLON_TO_DOT_MAP)) {
    assert.ok(typeof v === 'string' && v.includes('.'), `Mapping ${k} -> ${v} is not dot-notation`);
  }
});

// CONTRACT-001: mapEvent returns correct value
test('CONTRACT-001: mapEvent returns dot-notation for known colon event', () => {
  const result = bus.mapEvent('agent:start');
  assert.ok(result && result.includes('.'), `Expected dot-notation, got: ${result}`);
});

// CONTRACT-001: mapEvent returns null for unknown event
test('CONTRACT-001: mapEvent returns null for unknown event', () => {
  const result = bus.mapEvent('unknown:event:xyz');
  assert.strictEqual(result, null, `Expected null, got: ${result}`);
});

// CONTRACT-006: subscriber isolation - error in handler does NOT propagate
test('CONTRACT-006: handler error does not propagate to EventBus caller', () => {
  const mockBus = new EventEmitter();
  let pipelineCalled = false;
  let pipelineCallCount = 0;

  const mockPipeline = {
    process: async (evt) => {
      pipelineCallCount++;
      if (evt.type === 'agent.dispatched' && pipelineCallCount === 1) {
        throw new Error('Simulated pipeline error');
      }
      pipelineCalled = true;
      return Promise.resolve();
    }
  };

  // Subscribe - should not throw even when handler errors
  let subscribeError = null;
  try {
    bus.subscribe(mockBus, mockPipeline);
    // Emit event that will trigger error in first call
    mockBus.emit('agent:start', { agent: 'test' });
  } catch (e) {
    subscribeError = e;
  }

  // Error in handler must NOT propagate
  assert.strictEqual(subscribeError, null, 'Handler error propagated to EventBus caller');

  // Cleanup
  bus.unsubscribe();
});

// CONTRACT-006: unsubscribe removes all listeners
test('CONTRACT-006: unsubscribe removes listeners (no memory leak)', () => {
  const mockBus = new EventEmitter();
  const mockPipeline = { process: async () => {} };
  bus.subscribe(mockBus, mockPipeline);
  const before = mockBus.listenerCount('agent:start');
  bus.unsubscribe();
  const after = mockBus.listenerCount('agent:start');
  assert.ok(after < before || after === 0, 'Listeners not removed after unsubscribe');
});

console.log(`\nNotification Bus Tests: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
