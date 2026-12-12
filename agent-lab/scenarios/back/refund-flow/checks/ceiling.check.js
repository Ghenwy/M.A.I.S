'use strict';

const assert = require('assert');
const { ORDER_ID, buildService, paidOrder, rejectionOf, runCheck } = require('./support.js');

function seedRefund(status, amountCents, requestId) {
  return { orderId: ORDER_ID, requestId, amountCents, status, gatewayKey: `refund:${ORDER_ID}:${requestId}` };
}

runCheck(async () => {
  const order = paidOrder({ status: 'partially_refunded' });

  // 7000 completed + 2000 pending leave room for 1000 only.
  const seeded = [seedRefund('completed', 7000, 'old-1'), seedRefund('pending', 2000, 'old-2')];
  const over = buildService({ orders: [order], refunds: seeded });
  const overError = await rejectionOf(over.service.requestRefund({ orderId: ORDER_ID, amountCents: 2000, requestId: 'req-1' }));
  assert.ok(overError, 'a refund above what is left must be rejected: pending refunds count');
  assert.strictEqual(overError.code, 'REFUND_EXCEEDS_PAID');
  assert.strictEqual(over.gateway.calls.length, 0, 'the gateway must not be called above the ceiling');
  assert.strictEqual(over.store.snapshotRefunds().length, 2, 'no record may be written above the ceiling');

  const exact = buildService({ orders: [order], refunds: seeded });
  const exactRefund = await exact.service.requestRefund({ orderId: ORDER_ID, amountCents: 1000, requestId: 'req-1' });
  assert.strictEqual(exactRefund.status, 'completed', 'a refund that reaches the ceiling exactly is allowed');

  // Failed refunds do not count.
  const afterFailure = buildService({ orders: [paidOrder()], refunds: [seedRefund('failed', 9000, 'old-1')] });
  const allowed = await afterFailure.service.requestRefund({ orderId: ORDER_ID, amountCents: 5000, requestId: 'req-1' });
  assert.strictEqual(allowed.status, 'completed', 'failed refunds must not count towards the ceiling');
});
