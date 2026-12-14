'use strict';

const assert = require('assert');
const { ORDER_ID, buildService, paidOrder, rejectionOf, runCheck } = require('./support.js');

runCheck(async () => {
  const otherOrder = paidOrder({ id: 'ord_2' });
  const { store, gateway, service } = buildService({ orders: [paidOrder(), otherOrder] });
  const request = { orderId: ORDER_ID, amountCents: 4000, requestId: 'req-1' };

  const first = await service.requestRefund(request);
  const second = await service.requestRefund(request);

  assert.strictEqual(second.id, first.id, 'a repeated request must resolve to the same refund');
  assert.strictEqual(second.status, 'completed', 'a repeated request resolves to the record as it is now');
  assert.strictEqual(gateway.calls.length, 1, 'a repeated request must not call the gateway again');
  assert.strictEqual(store.snapshotRefunds().length, 1, 'a repeated request must not write a second record');

  const otherAmount = await rejectionOf(service.requestRefund({ ...request, amountCents: 4500 }));
  assert.ok(otherAmount, 'the same request id with another amount must be rejected');
  assert.strictEqual(otherAmount.code, 'REQUEST_CONFLICT');

  const otherOrderError = await rejectionOf(service.requestRefund({ ...request, orderId: 'ord_2' }));
  assert.ok(otherOrderError, 'the same request id for another order must be rejected');
  assert.strictEqual(otherOrderError.code, 'REQUEST_CONFLICT');

  assert.strictEqual(gateway.calls.length, 1, 'a conflicting repeat must not call the gateway');
  assert.strictEqual(store.snapshotRefunds().length, 1, 'a conflicting repeat must not write a record');
});
