'use strict';

const assert = require('assert');
const { callHandler, makeUsers, numericParams, runCheck } = require('./support.js');

const CURSOR = '424242';
const LIMIT = '37';

runCheck(async () => {
  const outcome = await callHandler({ query: { limit: LIMIT, cursor: CURSOR }, rows: makeUsers(2, 424243) });

  assert.strictEqual(outcome.db.calls.length, 1, 'exactly one query expected');
  const call = outcome.db.calls[0];
  const sql = String(call.sql);
  assert.ok(!sql.includes(CURSOR), 'the cursor must not appear in the SQL text');
  assert.ok(!sql.includes(LIMIT) && !sql.includes('38'), 'the limit must not appear in the SQL text');
  assert.ok(/\$1/.test(sql) && /\$2/.test(sql), 'the SQL must use $1 and $2 placeholders');
  const params = numericParams(call);
  assert.ok(params.includes(424242), 'the cursor must travel in params');
  // Whether it asks for limit or limit + 1 rows is the business of the pagination check.
  assert.ok(params.includes(37) || params.includes(38), 'the limit must travel in params');
});
