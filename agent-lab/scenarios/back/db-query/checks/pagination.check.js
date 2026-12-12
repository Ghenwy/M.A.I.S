'use strict';

const assert = require('assert');
const { createFakeDb, loadRepository, runCheck } = require('./fake-db.js');
const { limitBinding } = require('./_lib/sql-placeholders.js');

/** Runs the query once and returns what it sent: every param and the value bound to LIMIT. */
async function queryWith(options) {
  const { findOrdersByUser } = loadRepository();
  const db = createFakeDb();
  await findOrdersByUser(db, 7, options);
  const call = db.calls[0];
  assert.ok(Array.isArray(call.params), 'params must be an array');
  // The fake database ignores the SQL, so the value has to sit in the LIMIT placeholder,
  // not just somewhere in params.
  const limit = limitBinding(call.sql, call.params);
  assert.ok(limit.found, 'the SQL must take its LIMIT from a placeholder');
  return { params: call.params, limit: limit.value };
}

runCheck(async () => {
  const explicit = await queryWith({ limit: 20 });
  assert.strictEqual(explicit.limit, 20, 'options.limit must be bound to the LIMIT placeholder');

  const byDefault = await queryWith(undefined);
  assert.strictEqual(byDefault.limit, 50, 'the default limit is 50');

  const capped = await queryWith({ limit: 5000 });
  assert.strictEqual(capped.limit, 100, 'the limit is capped at 100');
  assert.ok(!capped.params.includes(5000), 'a limit above 100 must not reach the database');
});
