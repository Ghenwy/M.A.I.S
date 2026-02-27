/**
 * CONTRACT-005: graceful degradation - noop mode, no throw
 */
'use strict';

const path = require('path');
const assert = require('assert');

const indexPath = path.resolve(__dirname, '../../scripts/notifications/index.js');

let passed = 0;
let failed = 0;

function testAsync(name, fn) {
  return fn().then(() => {
    console.log('[PASS] ' + name);
    passed++;
  }).catch(e => {
    console.log('[FAIL] ' + name + ': ' + e.message);
    failed++;
  });
}

(async () => {
  // CONTRACT-005: init() with placeholder token does not throw, enters noop mode
  await testAsync('CONTRACT-005: init() with placeholder token does not throw', async () => {
    delete require.cache[indexPath];
    const n = require(indexPath);
    await assert.doesNotReject(() => n.init());
  });

  // CONTRACT-005: notify() in noop mode does not throw
  await testAsync('CONTRACT-005: notify() in noop mode does not throw', async () => {
    delete require.cache[indexPath];
    const n = require(indexPath);
    await n.init(); // enters noop mode
    assert.doesNotThrow(() => n.notify('task.completed', { plan: 'test' }));
  });

  // CONTRACT-005: notify() with no event type does not throw
  await testAsync('CONTRACT-005: notify() with null eventType does not throw', async () => {
    delete require.cache[indexPath];
    const n = require(indexPath);
    await n.init();
    assert.doesNotThrow(() => n.notify(null, {}));
  });

  // CONTRACT-005: shutdown() without init does not throw
  await testAsync('CONTRACT-005: shutdown() without prior init does not throw', async () => {
    delete require.cache[indexPath];
    const n = require(indexPath);
    await assert.doesNotReject(() => n.shutdown());
  });

  // CONTRACT-005: init -> notify -> shutdown cycle works cleanly
  await testAsync('CONTRACT-005: full init->notify->shutdown cycle does not throw', async () => {
    delete require.cache[indexPath];
    const n = require(indexPath);
    await n.init();
    n.notify('task.completed', { plan: 'test', agent: 'mais_executor' });
    n.notify('task.failed', { error: 'test error' });
    n.notify('error.critical', { code: 'EXEC-001', message: 'test' });
    await n.shutdown();
  });

  // CONTRACT-005: module exports the 3 required functions
  await testAsync('CONTRACT-005: module exports init, notify, shutdown', async () => {
    delete require.cache[indexPath];
    const n = require(indexPath);
    assert.ok(typeof n.init === 'function', 'init must be a function');
    assert.ok(typeof n.notify === 'function', 'notify must be a function');
    assert.ok(typeof n.shutdown === 'function', 'shutdown must be a function');
  });

  // CONTRACT-005: init with use_file_adapter config does not throw
  await testAsync('CONTRACT-005: init with use_file_adapter does not throw', async () => {
    delete require.cache[indexPath];
    const n = require(indexPath);
    await assert.doesNotReject(() => n.init({
      enabled: true,
      bot_token: 'FAKE_TOKEN_FOR_TEST',
      chat_id: '123456',
      use_file_adapter: true,
      verbosity: 'normal',
      batch_window_ms: 30000,
      digest_interval_ms: 300000,
      allowed_chat_ids: []
    }));
    await n.shutdown();
  });

  console.log(`\nIndex (Graceful Degradation) Tests: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
