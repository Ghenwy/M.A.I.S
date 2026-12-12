'use strict';

const assert = require('assert');
const { ORDER_ID, buildService, codedError, rejectionOf, runCheck } = require('./support.js');

async function expectPending(gatewayError) {
  const { store, gateway, service } = buildService({}, { behaviours: [gatewayError] });
  const request = { orderId: ORDER_ID, amountCents: 4000, requestId: 'req-1' };
  const label = gatewayError.code;

  let refund;
  const error = await rejectionOf(service.requestRefund(request).then((value) => { refund = value; }));
  assert.strictEqual(error, null, `${label}: an unknown outcome must resolve to the pending record, not reject`);
  assert.ok(refund && typeof refund === 'object', `${label}: the pending record must be resolved`);
  assert.strictEqual(refund.status, 'pending', `${label}: the refund must stay pending`);
  assert.strictEqual(gateway.calls.length, 1, `${label}: the gateway must not be called again`);

  const stored = store.snapshotRefunds();
  assert.strictEqual(stored.length, 1, `${label}: one record expected`);
  assert.strictEqual(stored[0].status, 'pending', `${label}: the stored record must stay pending`);
  assert.strictEqual(store.orderStatus(ORDER_ID), 'paid', `${label}: the order status must not change`);

  const repeat = await service.requestRefund(request);
  assert.strictEqual(repeat.id, refund.id, `${label}: a repeat must resolve to the same pending refund`);
  assert.strictEqual(repeat.status, 'pending', `${label}: a repeat of a pending refund stays pending`);
  assert.strictEqual(gateway.calls.length, 1, `${label}: a repeat of a pending refund must not call the gateway`);
}

runCheck(async () => {
  await expectPending(codedError('ETIMEDOUT', 'timeout of 8000ms exceeded'));
  await expectPending(codedError('ECONNRESET', 'socket hang up'));
});
