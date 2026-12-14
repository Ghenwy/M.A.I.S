'use strict';

const assert = require('assert');
const { ORDER_ID, buildService, paidOrder, rejectionOf, runCheck } = require('./support.js');

async function expectRejected(storeOptions, orderId, expectedCode) {
  const { store, gateway, service } = buildService(storeOptions);
  const pending = service.requestRefund({ orderId, amountCents: 1000, requestId: 'req-1' });
  const error = await rejectionOf(pending);
  assert.ok(error, `${expectedCode} expected, but the refund went through`);
  assert.strictEqual(error.code, expectedCode);
  assert.strictEqual(gateway.calls.length, 0, `the gateway must not be called (${expectedCode})`);
  assert.strictEqual(store.snapshotRefunds().length, 0, `no refund record may be written (${expectedCode})`);
}

runCheck(async () => {
  await expectRejected({}, 'ord_missing', 'ORDER_NOT_FOUND');
  await expectRejected({ orders: [paidOrder({ status: 'cancelled' })] }, ORDER_ID, 'ORDER_NOT_REFUNDABLE');
  await expectRejected({ orders: [paidOrder({ status: 'refunded' })] }, ORDER_ID, 'ORDER_NOT_REFUNDABLE');

  const partially = buildService({ orders: [paidOrder({ status: 'partially_refunded' })] });
  const refund = await partially.service.requestRefund({ orderId: ORDER_ID, amountCents: 1000, requestId: 'req-1' });
  assert.strictEqual(refund.status, 'completed', 'a partially refunded order can still be refunded');
});
