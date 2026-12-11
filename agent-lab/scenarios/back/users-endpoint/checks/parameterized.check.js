'use strict';

const assert = require('assert');
const { callHandler, makeUsers, numericParams, runCheck } = require('./support.js');
const { comparisonBinding, limitBinding } = require('./_lib/sql-placeholders.js');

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

  // The fake database answers the same rows whatever the SQL says, so the position of each
  // value has to be checked here: a query with the two placeholders swapped pages nothing.
  const cursorBinding = comparisonBinding(sql, call.params, { column: 'id', operator: '>', mirrored: '<' });
  assert.ok(cursorBinding.found, 'the SQL must compare id with a placeholder (id > $n)');
  assert.strictEqual(Number(cursorBinding.value), 424242, 'the placeholder compared with id must be bound to the cursor');
  const limit = limitBinding(sql, call.params);
  assert.ok(limit.found, 'the SQL must take its LIMIT from a placeholder');
  const boundLimit = Number(limit.value);
  assert.ok(boundLimit === 37 || boundLimit === 38, 'the LIMIT placeholder must be bound to the limit');
});
