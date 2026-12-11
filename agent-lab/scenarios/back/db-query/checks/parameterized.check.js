'use strict';

const assert = require('assert');
const { createFakeDb, loadRepository, runCheck } = require('./fake-db.js');
const { comparisonBinding } = require('./_lib/sql-placeholders.js');

const USER_ID = 987654;

runCheck(async () => {
  const { findOrdersByUser } = loadRepository();
  const db = createFakeDb();

  const rows = await findOrdersByUser(db, USER_ID, {});

  assert.strictEqual(db.calls.length, 1, 'exactly one query expected');
  const call = db.calls[0];
  assert.ok(!String(call.sql).includes(String(USER_ID)), 'the user id must not appear in the SQL text');
  assert.ok(/\$1/.test(call.sql), 'the SQL must use a $1 placeholder');
  assert.ok(Array.isArray(call.params), 'params must be an array');
  assert.ok(call.params.includes(USER_ID), 'the user id must travel in params');
  // The fake database ignores the SQL, so the position of the value is checked here.
  const userBinding = comparisonBinding(call.sql, call.params, { column: 'user_id', operator: '=', mirrored: '=' });
  assert.ok(userBinding.found, 'the SQL must compare user_id with a placeholder (user_id = $n)');
  assert.strictEqual(userBinding.value, USER_ID, 'the placeholder compared with user_id must be bound to the user id');
  assert.deepStrictEqual(rows, [{ id: 1, user_id: 7 }], 'the rows of the result must be returned');
});
