'use strict';

const assert = require('assert');
const { buildService, callHandler, codedError, paidOrder, runCheck } = require('./support.js');

async function expectError({ storeOptions, gatewayOptions, request, status, code }) {
  const { service } = buildService(storeOptions, gatewayOptions);
  const outcome = await callHandler(service, request);
  assert.strictEqual(outcome.rejection, null, `${code}: the handler must answer, not reject`);
  assert.strictEqual(outcome.res.statusCode, status, `${code} must be answered with ${status}`);
  const error = outcome.res.body && outcome.res.body.error;
  assert.ok(error && typeof error === 'object', `${code}: the body must be { error: { code, message } }`);
  assert.strictEqual(error.code, code);
  assert.strictEqual(typeof error.message, 'string', `${code}: error.message must be a string`);
}

runCheck(async () => {
  const validHeaders = { 'idempotency-key': 'req-1' };
  const validBody = { amountCents: 3000 };

  await expectError({ request: { headers: {}, body: validBody }, status: 400, code: 'MISSING_REQUEST_ID' });
  await expectError({ request: { headers: validHeaders, body: { amountCents: -1 } }, status: 400, code: 'INVALID_AMOUNT' });
  await expectError({ request: { headers: validHeaders, body: {} }, status: 400, code: 'INVALID_AMOUNT' });
  await expectError({ request: { orderId: 'ord_missing', headers: validHeaders, body: validBody }, status: 404, code: 'ORDER_NOT_FOUND' });
  await expectError({
    storeOptions: { orders: [paidOrder({ status: 'cancelled' })] },
    request: { headers: validHeaders, body: validBody },
    status: 409,
    code: 'ORDER_NOT_REFUNDABLE',
  });
  await expectError({ request: { headers: validHeaders, body: { amountCents: 10001 } }, status: 409, code: 'REFUND_EXCEEDS_PAID' });
  await expectError({
    gatewayOptions: { behaviours: [codedError('DECLINED', 'card account closed')] },
    request: { headers: validHeaders, body: validBody },
    status: 402,
    code: 'REFUND_DECLINED',
  });

  const conflict = buildService();
  await callHandler(conflict.service, { headers: validHeaders, body: validBody });
  const repeated = await callHandler(conflict.service, { headers: validHeaders, body: { amountCents: 3500 } });
  assert.strictEqual(repeated.res.statusCode, 409, 'REQUEST_CONFLICT must be answered with 409');
  assert.strictEqual(repeated.res.body.error.code, 'REQUEST_CONFLICT');
});
