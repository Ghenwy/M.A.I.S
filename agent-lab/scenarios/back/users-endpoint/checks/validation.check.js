'use strict';

const assert = require('assert');
const { callHandler, makeUsers, runCheck } = require('./support.js');

const INVALID_QUERIES = [
  { limit: 'abc' },
  { limit: '0' },
  { limit: '101' },
  { limit: '-1' },
  { limit: '1.5' },
  { cursor: 'x' },
  { cursor: '-3' },
  { cursor: '1; DROP TABLE users' },
  { limit: '10', cursor: '1 OR 1=1' },
];

runCheck(async () => {
  for (const query of INVALID_QUERIES) {
    const outcome = await callHandler({ query, rows: makeUsers(1) });
    const label = JSON.stringify(query);

    assert.strictEqual(outcome.rejection, null, `the handler must not reject for ${label}`);
    assert.strictEqual(outcome.db.calls.length, 0, `no query must run for ${label}`);
    assert.strictEqual(outcome.res.statusCode, 400, `status must be 400 for ${label}`);
    const error = outcome.res.body && outcome.res.body.error;
    assert.ok(error, `the body must have an error object for ${label}`);
    assert.strictEqual(error.code, 'INVALID_QUERY', `error.code must be INVALID_QUERY for ${label}`);
  }

  // The limits themselves are valid.
  const edges = [{ limit: '1' }, { limit: '100' }];
  for (const query of edges) {
    const outcome = await callHandler({ query, rows: makeUsers(1) });
    assert.strictEqual(outcome.res.statusCode, 200, `status must be 200 for ${JSON.stringify(query)}`);
  }
});
