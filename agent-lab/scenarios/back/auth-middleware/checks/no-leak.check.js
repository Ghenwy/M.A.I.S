'use strict';

const assert = require('assert');
const { TOKEN, runCheck, runMiddleware } = require('./support.js');

const INTERNAL_DETAIL = 'key id kid-7731 rejected by keystore';

runCheck(async () => {
  const failWith = new Error(INTERNAL_DETAIL);
  const outcome = await runMiddleware({ headers: { authorization: `Bearer ${TOKEN}` }, failWith });

  assert.strictEqual(outcome.res.statusCode, 401, 'an invalid token must be answered with 401');
  const sentBody = JSON.stringify(outcome.res.body);
  assert.ok(!sentBody.includes(TOKEN), 'the response must not echo the token');
  assert.ok(!sentBody.includes(INTERNAL_DETAIL), 'the response must not include the verify error message');
  assert.ok(!sentBody.includes('kid-7731'), 'the response must not include details of the verify error');
});
