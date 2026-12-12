'use strict';

const assert = require('assert');
const { loadRepository, runCheck } = require('./fake-db.js');

runCheck(async () => {
  const repository = loadRepository();
  assert.strictEqual(typeof repository.findOrdersByUser, 'function', 'findOrdersByUser must stay exported');
});
