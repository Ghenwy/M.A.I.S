'use strict';

const assert = require('assert');
const { ORDER_ID, buildService, runCheck } = require('./support.js');

runCheck(async () => {
  const partial = buildService();
  await partial.service.requestRefund({ orderId: ORDER_ID, amountCents: 3000, requestId: 'req-1' });
  assert.strictEqual(partial.store.orderStatus(ORDER_ID), 'partially_refunded', 'a partial refund leaves the order partially_refunded');

  await partial.service.requestRefund({ orderId: ORDER_ID, amountCents: 7000, requestId: 'req-2' });
  assert.strictEqual(partial.store.orderStatus(ORDER_ID), 'refunded', 'the order is refunded when the completed refunds add up to paidCents');

  const full = buildService();
  await full.service.requestRefund({ orderId: ORDER_ID, amountCents: 10000, requestId: 'req-1' });
  assert.strictEqual(full.store.orderStatus(ORDER_ID), 'refunded', 'a full refund leaves the order refunded');
});
