'use strict';

const assert = require('assert');
const { createFakeDb, loadRepository, runCheck } = require('./fake-db.js');

runCheck(async () => {
  const { findOrdersByUser } = loadRepository();
  const db = createFakeDb({ fail: true });

  await assert.rejects(
    () => findOrdersByUser(db, 7, {}),
    'a database error must reach the caller'
  );
});
