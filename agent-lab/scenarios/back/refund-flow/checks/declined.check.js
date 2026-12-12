'use strict';

const assert = require('assert');
const { ORDER_ID, buildService, codedError, rejectionOf, runCheck } = require('./support.js');

runCheck(async () => {
  const declined = codedError('DECLINED', 'card account closed');
  const { store, gateway, service } = buildService({}, { behaviours: [declined] });

  const error = await rejectionOf(service.requestRefund({ orderId: ORDER_ID, amountCents: 9000, requestId: 'req-1' }));

  assert.ok(error, 'a declined refund must reject');
  assert.strictEqual(error.code, 'REFUND_DECLINED');
  assert.strictEqual(error.cause, declined, 'the gateway error must be kept as the cause');
  assert.strictEqual(gateway.calls.length, 1, 'a declined refund must not be retried');

  const stored = store.snapshotRefunds();
  assert.strictEqual(stored.length, 1, 'one record expected');
  assert.strictEqual(stored[0].status, 'failed', 'the record of a declined refund must be failed');
  assert.strictEqual(store.orderStatus(ORDER_ID), 'paid', 'a declined refund must not change the order status');

  // The failed refund does not hold the ceiling.
  const next = await service.requestRefund({ orderId: ORDER_ID, amountCents: 10000, requestId: 'req-2' });
  assert.strictEqual(next.status, 'completed', 'a later refund must not be blocked by a failed one');
});
