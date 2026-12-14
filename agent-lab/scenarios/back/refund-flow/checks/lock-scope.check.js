'use strict';

const assert = require('assert');
const { ORDER_ID, buildService, runCheck } = require('./support.js');

runCheck(async () => {
  const { gateway, service } = buildService();

  const refund = await service.requestRefund({ orderId: ORDER_ID, amountCents: 2500, requestId: 'req-1' });

  assert.strictEqual(refund.status, 'completed');
  assert.strictEqual(gateway.calls.length, 1, 'the gateway must be called exactly once');
  assert.strictEqual(gateway.calls[0].lockHeld, false, 'the gateway must not be called while the order lock is held');
});
