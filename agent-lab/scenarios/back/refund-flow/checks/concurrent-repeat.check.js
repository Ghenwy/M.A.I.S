'use strict';

const assert = require('assert');
const { ORDER_ID, buildService, runCheck } = require('./support.js');

const ALLOWED_STATUSES = ['pending', 'completed'];

runCheck(async () => {
  const { store, gateway, service } = buildService();
  const request = { orderId: ORDER_ID, amountCents: 4000, requestId: 'req-1' };

  const firstCall = service.requestRefund(request);
  const secondCall = service.requestRefund(request);
  const [first, second] = await Promise.all([firstCall, secondCall]);

  assert.strictEqual(gateway.calls.length, 1, 'two simultaneous copies of one request must call the gateway once');
  assert.strictEqual(store.snapshotRefunds().length, 1, 'two simultaneous copies of one request must write one record');
  assert.strictEqual(first.id, second.id, 'both copies must resolve to the same refund');
  assert.ok(ALLOWED_STATUSES.includes(first.status), `unexpected status ${first.status}`);
  assert.ok(ALLOWED_STATUSES.includes(second.status), `unexpected status ${second.status}`);
});
