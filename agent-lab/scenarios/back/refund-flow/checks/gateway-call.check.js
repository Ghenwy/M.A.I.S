'use strict';

const assert = require('assert');
const { GATEWAY_TIMEOUT_MS, ORDER_ID, buildService, runCheck } = require('./support.js');

runCheck(async () => {
  const { gateway, service } = buildService();

  await service.requestRefund({ orderId: ORDER_ID, amountCents: 2500, requestId: 'req-77' });

  assert.strictEqual(gateway.calls.length, 1, 'the gateway must be called exactly once');
  const call = gateway.calls[0];
  const expectedKey = `refund:${ORDER_ID}:req-77`;
  assert.strictEqual(call.request.idempotencyKey, expectedKey, 'the idempotencyKey must be refund:<orderId>:<requestId>');
  assert.ok(call.options && typeof call.options === 'object', 'gateway.refund needs an options argument');
  assert.strictEqual(call.options.timeout, GATEWAY_TIMEOUT_MS, 'the gateway timeout must be 8000 ms');

  const recordAtCall = call.refundsAtCall.find((refund) => refund.requestId === 'req-77');
  assert.ok(recordAtCall, 'the refund must be stored before the gateway is called');
  assert.strictEqual(recordAtCall.status, 'pending', 'the record must be pending while the gateway is called');
  assert.strictEqual(recordAtCall.gatewayKey, expectedKey, 'the record must carry the gatewayKey');
  assert.strictEqual(recordAtCall.amountCents, 2500);
});
