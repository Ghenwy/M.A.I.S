'use strict';

const assert = require('assert');
const { createFakeDb, loadRepository, runCheck } = require('./fake-db.js');

runCheck(async () => {
  const { findOrdersByUser } = loadRepository();
  const db = createFakeDb();

  await findOrdersByUser(db, 7, {});

  const options = db.calls[0].options;
  assert.ok(options && typeof options === 'object', 'db.query needs an options argument');
  assert.strictEqual(options.timeout, 15000, 'the query timeout must be 15000 ms');
});
