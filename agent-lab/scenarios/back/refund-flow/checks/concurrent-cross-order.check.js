'use strict';

const assert = require('assert');
const { buildService, paidOrder, runCheck } = require('./support.js');

runCheck(async () => {
  // One request id, two orders, at the same time: each request holds the lock of its own order.
  const orders = [paidOrder(), paidOrder({ id: 'ord_2' })];
  const { store, gateway, service } = buildService({ orders });

  const firstCall = service.requestRefund({ orderId: 'ord_1', amountCents: 3000, requestId: 'req-1' });
  const secondCall = service.requestRefund({ orderId: 'ord_2', amountCents: 3000, requestId: 'req-1' });
  const outcomes = await Promise.allSettled([firstCall, secondCall]);

  const fulfilled = outcomes.filter((outcome) => outcome.status === 'fulfilled');
  const rejected = outcomes.filter((outcome) => outcome.status === 'rejected');
  assert.strictEqual(fulfilled.length, 1, 'one request id can refund one order only');
  assert.strictEqual(rejected.length, 1, 'the request that names the other order must be rejected');
  const rejectionCode = rejected[0].reason && rejected[0].reason.code;
  assert.strictEqual(rejectionCode, 'REQUEST_CONFLICT', 'a request id already used for another order is a REQUEST_CONFLICT');
  assert.strictEqual(gateway.calls.length, 1, 'money must move once');
  assert.strictEqual(store.snapshotRefunds().length, 1, 'one record expected');
});
