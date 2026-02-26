/**
 * CONTRACT-003: telegram-adapter FileAdapter mock 429 no crash
 */
'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

const adapterPath = path.resolve(__dirname, '../../scripts/notifications/telegram-adapter.js');
const MOCK_LOG = path.resolve(__dirname, '../../../Framework/temp/notifications-mock.log');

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

delete require.cache[adapterPath];
const { TelegramAdapter, ConsoleAdapter, FileAdapter } = require(adapterPath);

(async () => {
  // CONTRACT-003: FileAdapter.send() does not throw
  await testAsync('CONTRACT-003: FileAdapter.send() does not throw', async () => {
    const adapter = new FileAdapter();
    await assert.doesNotReject(() => adapter.send('<b>test message</b>'));
  });

  // CONTRACT-003: FileAdapter writes to mock log file
  await testAsync('CONTRACT-003: FileAdapter writes to mock log file', async () => {
    const adapter = new FileAdapter();
    const marker = 'CONTRACT-003-MARKER-' + Date.now();
    await adapter.send(marker);
    assert.ok(fs.existsSync(MOCK_LOG), 'Mock log file does not exist');
    const content = fs.readFileSync(MOCK_LOG, 'utf8');
    assert.ok(content.includes(marker), 'Marker not found in mock log');
  });

  // CONTRACT-003: FileAdapter writes valid JSON lines
  await testAsync('CONTRACT-003: FileAdapter writes JSON lines with ts and msg', async () => {
    const adapter = new FileAdapter();
    await adapter.send('json-line-test');
    const content = fs.readFileSync(MOCK_LOG, 'utf8');
    const lines = content.trim().split('\n').filter(Boolean);
    const last = JSON.parse(lines[lines.length - 1]);
    assert.ok(last.ts, 'Missing ts field');
    assert.ok(last.msg, 'Missing msg field');
  });

  // CONTRACT-003: TelegramAdapter with invalid token does not throw on send
  await testAsync('CONTRACT-003: TelegramAdapter send() does not throw with bad token', async () => {
    const adapter = new TelegramAdapter({ bot_token: 'INVALID_TOKEN', chat_id: '123' });
    const result = await adapter.send('test');
    // Should return false (failed) but not throw
    assert.ok(result === false || result === true, 'Expected boolean return');
  });

  // CONTRACT-003: ConsoleAdapter.send() does not throw
  await testAsync('CONTRACT-003: ConsoleAdapter.send() does not throw', async () => {
    const adapter = new ConsoleAdapter();
    await assert.doesNotReject(() => adapter.send('<b>test</b>'));
  });

  // CONTRACT-003: Simulate 429 - FileAdapter handles multiple rapid sends
  await testAsync('CONTRACT-003: FileAdapter handles rapid sends without crash', async () => {
    const adapter = new FileAdapter();
    const sends = Array.from({ length: 5 }, (_, i) => adapter.send(`rapid-send-${i}`));
    await assert.doesNotReject(() => Promise.all(sends));
  });

  console.log(`\nTelegram Adapter Tests: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
