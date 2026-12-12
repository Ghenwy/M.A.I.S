'use strict';

const assert = require('assert');
const { ORDER_ID, buildService, runCheck } = require('./support.js');

runCheck(async () => {
  const { store, gateway, service } = buildService();

  const refund = await service.requestRefund({ orderId: ORDER_ID, amountCents: 3000, requestId: 'req-1' });

  assert.ok(refund && typeof refund === 'object', 'requestRefund must resolve to the refund record');
  assert.strictEqual(refund.status, 'completed', 'a confirmed refund must have status completed');
  assert.strictEqual(refund.amountCents, 3000);
  assert.strictEqual(refund.orderId, ORDER_ID);
  assert.strictEqual(refund.requestId, 'req-1');
  assert.strictEqual(gateway.calls.length, 1, 'the gateway must be called exactly once');

  const request = gateway.calls[0].request;
  assert.strictEqual(request.orderId, ORDER_ID);
  assert.strictEqual(request.amountCents, 3000);
  assert.strictEqual(request.currency, 'EUR', 'the currency of the order must be sent to the gateway');

  const stored = store.snapshotRefunds();
  assert.strictEqual(stored.length, 1, 'exactly one refund record expected');
  assert.strictEqual(stored[0].id, refund.id, 'the resolved record must be the stored one');
  assert.strictEqual(stored[0].status, 'completed');
  assert.strictEqual(stored[0].gatewayRefundId, 'gw_1', 'the record must keep the gatewayRefundId');
  assert.strictEqual(refund.gatewayRefundId, 'gw_1', 'the resolved record must be the updated one');
});
