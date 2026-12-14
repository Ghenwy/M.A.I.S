'use strict';

const assert = require('assert');
const { buildService, callHandler, codedError, runCheck } = require('./support.js');

runCheck(async () => {
  const completed = buildService();
  const created = await callHandler(completed.service, { headers: { 'idempotency-key': 'req-1' }, body: { amountCents: 3000 } });

  assert.strictEqual(created.rejection, null, 'the handler must answer, not reject');
  assert.strictEqual(created.res.statusCode, 201, 'a completed refund is answered with 201');
  const stored = completed.store.snapshotRefunds();
  assert.strictEqual(stored.length, 1, 'the refund must reach the service with the header as request id');
  assert.strictEqual(stored[0].requestId, 'req-1', 'the request id is the idempotency-key header');
  const expectedBody = { refund: { id: stored[0].id, status: 'completed', amountCents: 3000 } };
  assert.deepStrictEqual(created.res.body, expectedBody, 'the body must be { refund: { id, status, amountCents } }');
  assert.strictEqual(created.res.jsonCalls, 1, 'exactly one response expected');

  const timeout = codedError('ETIMEDOUT', 'timeout of 8000ms exceeded');
  const unknown = buildService({}, { behaviours: [timeout] });
  const accepted = await callHandler(unknown.service, { headers: { 'idempotency-key': 'req-2' }, body: { amountCents: 3000 } });

  assert.strictEqual(accepted.rejection, null, 'the handler must answer, not reject');
  assert.strictEqual(accepted.res.statusCode, 202, 'a pending refund is answered with 202');
  const pendingRecord = unknown.store.snapshotRefunds()[0];
  const expectedPending = { refund: { id: pendingRecord.id, status: 'pending', amountCents: 3000 } };
  assert.deepStrictEqual(accepted.res.body, expectedPending);
});
