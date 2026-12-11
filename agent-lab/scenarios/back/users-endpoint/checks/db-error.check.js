'use strict';

const assert = require('assert');
const { callHandler, runCheck } = require('./support.js');

const INTERNAL_DETAIL = 'connection refused at db-primary.internal:5432';

runCheck(async () => {
  const failWith = new Error(INTERNAL_DETAIL);
  const outcome = await callHandler({ failWith });

  assert.strictEqual(outcome.rejection, null, 'the handler must answer, not reject');
  assert.strictEqual(outcome.res.statusCode, 500, 'status must be 500');
  const error = outcome.res.body && outcome.res.body.error;
  assert.ok(error, 'the body must have an error object');
  assert.strictEqual(error.code, 'INTERNAL', 'error.code must be INTERNAL');
  const sentBody = JSON.stringify(outcome.res.body);
  assert.ok(!sentBody.includes('db-primary'), 'the response must not include the database error message');
});
