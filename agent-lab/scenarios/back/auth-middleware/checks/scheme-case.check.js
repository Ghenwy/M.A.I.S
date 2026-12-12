'use strict';

const assert = require('assert');
const { PAYLOAD, TOKEN, runCheck, runMiddleware } = require('./support.js');

runCheck(async () => {
  const outcome = await runMiddleware({ headers: { authorization: `bearer ${TOKEN}` } });

  assert.deepStrictEqual(outcome.tokens.calls, [TOKEN], 'a lower-case scheme must be accepted');
  assert.deepStrictEqual(outcome.req.user, PAYLOAD, 'req.user must be the verified payload');
  assert.strictEqual(outcome.nextCalls.length, 1, 'next must be called once');
});
