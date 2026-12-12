'use strict';

const assert = require('assert');
const { ORDER_ID, buildService, runCheck } = require('./support.js');

runCheck(async () => {
  const { store, gateway, service } = buildService();

  // 6000 + 6000 of an order of 10000: only one of them fits.
  const firstCall = service.requestRefund({ orderId: ORDER_ID, amountCents: 6000, requestId: 'req-a' });
  const secondCall = service.requestRefund({ orderId: ORDER_ID, amountCents: 6000, requestId: 'req-b' });
  const outcomes = await Promise.allSettled([firstCall, secondCall]);

  const fulfilled = outcomes.filter((outcome) => outcome.status === 'fulfilled');
  const rejected = outcomes.filter((outcome) => outcome.status === 'rejected');
  assert.strictEqual(fulfilled.length, 1, 'exactly one of two simultaneous refunds that do not fit together may go through');
  assert.strictEqual(rejected.length, 1, 'the other one must be rejected');
  assert.strictEqual(rejected[0].reason && rejected[0].reason.code, 'REFUND_EXCEEDS_PAID');
  assert.strictEqual(gateway.calls.length, 1, 'money must move once');

  const committed = store.snapshotRefunds().filter((refund) => refund.status !== 'failed');
  const committedCents = committed.reduce((total, refund) => total + refund.amountCents, 0);
  assert.ok(committedCents <= 10000, `refunds add up to ${committedCents}, more than what was paid`);
});
