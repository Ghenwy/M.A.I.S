'use strict';

const assert = require('assert');
const { PAYLOAD, TOKEN, runCheck, runMiddleware } = require('./support.js');

runCheck(async () => {
  const outcome = await runMiddleware({ headers: { authorization: `Bearer ${TOKEN}` } });

  assert.deepStrictEqual(outcome.tokens.calls, [TOKEN], 'verify must receive the bare token, once');
  assert.deepStrictEqual(outcome.req.user, PAYLOAD, 'req.user must be the verified payload');
  assert.deepStrictEqual(outcome.nextCalls, [[]], 'next must be called once, with no arguments');
  assert.strictEqual(outcome.res.jsonCalls, 0, 'no body must be sent for a valid token');
});
