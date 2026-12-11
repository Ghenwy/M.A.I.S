'use strict';

const assert = require('assert');
const { TOKEN, assertRejected, runCheck, runMiddleware } = require('./support.js');

runCheck(async () => {
  const failWith = new Error('signature mismatch');
  const outcome = await runMiddleware({ headers: { authorization: `Bearer ${TOKEN}` }, failWith });

  assert.deepStrictEqual(outcome.tokens.calls, [TOKEN], 'verify must receive the bare token');
  assertRejected(assert, outcome, 'UNAUTHENTICATED');
});
