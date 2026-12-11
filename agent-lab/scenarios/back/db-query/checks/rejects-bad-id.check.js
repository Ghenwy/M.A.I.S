'use strict';

const assert = require('assert');
const { createFakeDb, loadRepository, runCheck } = require('./fake-db.js');

const BAD_IDS = ['7 OR 1=1', -3, 0, 1.5, null, undefined];

runCheck(async () => {
  const { findOrdersByUser } = loadRepository();

  for (const badId of BAD_IDS) {
    const db = createFakeDb();
    await assert.rejects(() => findOrdersByUser(db, badId, {}), TypeError, `userId ${String(badId)} must be rejected with a TypeError`);
    assert.strictEqual(db.calls.length, 0, 'no query may run for an invalid userId');
  }
});
