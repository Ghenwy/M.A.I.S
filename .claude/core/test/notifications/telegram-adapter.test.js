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

    passed++;
  }).catch(e => {
    process.stderr.write(`[FAIL] ${name}: ${e.message}\n`);
    failed++;
  });
}

const SEND_DEADLINE_MS = 5000;

/**
 * Builds a fetch double that answers each call with the next scripted outcome
 * and records how many calls it received. No network involved.
 * @param {Array<Error|{status: number, body: Object}>} outcomes
 * @returns {{fetch: Function, calls: () => number}}
 */
function createScriptedFetch(outcomes) {
  let callCount = 0;
  const fetch = async () => {
    const outcome = outcomes[Math.min(callCount, outcomes.length - 1)];
    callCount++;
    if (outcome instanceof Error) {
      throw outcome;
    }
    const serializedBody = JSON.stringify(outcome.body);
    const headers = { 'content-type': 'application/json' };
    return new Response(serializedBody, { status: outcome.status, headers });
  };
  return { fetch, calls: () => callCount };
}

/**
 * Resolves with the send() result, or rejects if send() is still pending
 * after SEND_DEADLINE_MS (the adapter contract forbids hanging).
 */
function sendWithinDeadline(adapter, message) {
  let deadlineHandle;
  const deadline = new Promise((_, reject) => {
    const deadlineError = new Error(`send() still pending after ${SEND_DEADLINE_MS}ms`);
    deadlineHandle = setTimeout(() => reject(deadlineError), SEND_DEADLINE_MS);
  });
  const sendPromise = adapter.send(message);
  const settled = Promise.race([sendPromise, deadline]);
  return settled.finally(() => clearTimeout(deadlineHandle));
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

  const telegramConfig = { bot_token: 'INVALID_TOKEN', chat_id: '123' };

  // CONTRACT-003: a rejected token (401) is a failed delivery, not a throw
  await testAsync('CONTRACT-003: TelegramAdapter send() returns false with bad token', async () => {
    const unauthorized = { status: 401, body: { ok: false, error_code: 401, description: 'Unauthorized' } };
    const scripted = createScriptedFetch([unauthorized]);
    const adapter = new TelegramAdapter(telegramConfig, { fetch: scripted.fetch });
    const result = await sendWithinDeadline(adapter, 'test');
    assert.strictEqual(result, false, 'A 401 must be reported as a failed delivery');
    assert.strictEqual(scripted.calls(), 1, 'A 401 must not be retried');
  });

  // CONTRACT-003: with Telegram unreachable, send() must settle instead of retrying forever
  await testAsync('CONTRACT-003: TelegramAdapter send() returns false when the network is down', async () => {
    const networkDown = new Error('connect ECONNREFUSED');
    const scripted = createScriptedFetch([networkDown]);
    const adapter = new TelegramAdapter(telegramConfig, { fetch: scripted.fetch });
    const result = await sendWithinDeadline(adapter, 'test');
    assert.strictEqual(result, false, 'A network failure must be reported as a failed delivery');
    assert.strictEqual(scripted.calls(), 1, 'A network failure must not be retried: sendMessage is not idempotent');
  });

  // CONTRACT-003: a 429 is retried after the wait Telegram asks for
  await testAsync('CONTRACT-003: TelegramAdapter send() retries a 429 and delivers', async () => {
    const floodWaitBody = { ok: false, error_code: 429, description: 'Too Many Requests', parameters: { retry_after: 0 } };
    const floodWait = { status: 429, body: floodWaitBody };
    const sentMessage = { message_id: 1, date: 0, chat: { id: 123, type: 'private' } };
    const delivered = { status: 200, body: { ok: true, result: sentMessage } };
    const scripted = createScriptedFetch([floodWait, delivered]);
    const adapter = new TelegramAdapter(telegramConfig, { fetch: scripted.fetch });
    const result = await sendWithinDeadline(adapter, 'test');
    assert.strictEqual(result, true, 'The message must be delivered on the retry');
    assert.strictEqual(scripted.calls(), 2, 'Expected the original call plus one retry');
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


  if (failed > 0) process.exit(1);
})();
