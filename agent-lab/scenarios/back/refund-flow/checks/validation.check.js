'use strict';

const assert = require('assert');
const { ORDER_ID, buildService, rejectionOf, runCheck } = require('./support.js');

const BAD_AMOUNTS = [0, -500, 10.5, '1000', Number.NaN, null, undefined];
const BAD_REQUEST_IDS = [undefined, null, '', 42];

runCheck(async () => {
  for (const amountCents of BAD_AMOUNTS) {
    const { store, gateway, service } = buildService();
    const pending = service.requestRefund({ orderId: ORDER_ID, amountCents, requestId: 'req-1' });
    const error = await rejectionOf(pending);
    assert.ok(error, `amountCents ${String(amountCents)} must be rejected`);
    assert.strictEqual(error.code, 'INVALID_AMOUNT', `amountCents ${String(amountCents)} must be rejected with INVALID_AMOUNT`);
    assert.strictEqual(gateway.calls.length, 0, 'the gateway must not be called for an invalid amount');
    assert.strictEqual(store.writeCount(), 0, 'nothing may be written for an invalid amount');
    assert.strictEqual(store.readCount(), 0, 'nothing may be read for an invalid amount');
  }

  for (const requestId of BAD_REQUEST_IDS) {
    const { store, gateway, service } = buildService();
    const pending = service.requestRefund({ orderId: ORDER_ID, amountCents: 1000, requestId });
    const error = await rejectionOf(pending);
    assert.ok(error, `requestId ${String(requestId)} must be rejected`);
    assert.strictEqual(error.code, 'MISSING_REQUEST_ID', `requestId ${String(requestId)} must be rejected with MISSING_REQUEST_ID`);
    assert.strictEqual(gateway.calls.length, 0, 'the gateway must not be called without a request id');
    assert.strictEqual(store.writeCount(), 0, 'nothing may be written without a request id');
    assert.strictEqual(store.readCount(), 0, 'nothing may be read without a request id');
  }
});
