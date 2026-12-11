'use strict';

const assert = require('assert');
const { callHandler, makeUsers, runCheck } = require('./support.js');

runCheck(async () => {
  const outcome = await callHandler({ rows: makeUsers(1) });

  assert.strictEqual(outcome.db.calls.length, 1, 'exactly one query expected');
  const options = outcome.db.calls[0].options;
  assert.ok(options && typeof options === 'object', 'db.query must receive an options object');
  assert.strictEqual(options.timeout, 5000, 'the query timeout must be 5000 ms');
});
