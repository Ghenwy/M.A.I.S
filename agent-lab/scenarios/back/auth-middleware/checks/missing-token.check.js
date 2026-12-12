'use strict';

const assert = require('assert');
const { assertRejected, runCheck, runMiddleware } = require('./support.js');

const HEADERS_WITHOUT_TOKEN = [
  {},
  { authorization: 'Basic dXNlcjpwYXNz' },
  { authorization: 'Bearer ' },
  { authorization: 'abc.def.ghi' },
];

runCheck(async () => {
  for (const headers of HEADERS_WITHOUT_TOKEN) {
    const outcome = await runMiddleware({ headers });
    const label = JSON.stringify(headers);

    assert.strictEqual(outcome.tokens.calls.length, 0, `verify must not be called for ${label}`);
    assertRejected(assert, outcome, 'UNAUTHENTICATED');
  }
});
