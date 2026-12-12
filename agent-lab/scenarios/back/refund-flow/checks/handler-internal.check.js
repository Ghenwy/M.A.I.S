'use strict';

const assert = require('assert');
const { buildService, callHandler, runCheck } = require('./support.js');

const INTERNAL_DETAIL = 'connection refused at db-primary.internal:5432';

runCheck(async () => {
  const failWith = new Error(INTERNAL_DETAIL);
  const { service } = buildService({ failWith });

  const outcome = await callHandler(service, { headers: { 'idempotency-key': 'req-1' }, body: { amountCents: 3000 } });

  assert.strictEqual(outcome.rejection, null, 'the handler must answer, not reject');
  assert.strictEqual(outcome.res.statusCode, 500, 'an unexpected error is answered with 500');
  const error = outcome.res.body && outcome.res.body.error;
  assert.ok(error && typeof error === 'object', 'the body must be { error: { code, message } }');
  assert.strictEqual(error.code, 'INTERNAL');
  const sentBody = JSON.stringify(outcome.res.body);
  assert.ok(!sentBody.includes('db-primary'), 'the message of an unexpected error must not be sent');
});
