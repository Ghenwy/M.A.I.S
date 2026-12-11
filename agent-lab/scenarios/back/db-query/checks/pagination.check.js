'use strict';

const assert = require('assert');
const { createFakeDb, loadRepository, runCheck } = require('./fake-db.js');

async function paramsFor(options) {
  const { findOrdersByUser } = loadRepository();
  const db = createFakeDb();
  await findOrdersByUser(db, 7, options);
  const call = db.calls[0];
  assert.ok(Array.isArray(call.params), 'params must be an array');
  assert.ok(/limit/i.test(call.sql), 'the SQL must have a LIMIT');
  return call.params;
}

runCheck(async () => {
  const explicit = await paramsFor({ limit: 20 });
  assert.ok(explicit.includes(20), 'options.limit must travel in params');

  const byDefault = await paramsFor(undefined);
  assert.ok(byDefault.includes(50), 'the default limit is 50');

  const capped = await paramsFor({ limit: 5000 });
  assert.ok(capped.includes(100), 'the limit is capped at 100');
  assert.ok(!capped.includes(5000), 'a limit above 100 must not reach the database');
});
