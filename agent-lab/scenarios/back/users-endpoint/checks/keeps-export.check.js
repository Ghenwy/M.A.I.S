'use strict';

const assert = require('assert');
const { loadFactory, runCheck } = require('./support.js');

runCheck(async () => {
  const createListUsersHandler = loadFactory();
  assert.strictEqual(typeof createListUsersHandler, 'function', 'createListUsersHandler must stay exported');
  const handler = createListUsersHandler({ db: { query: async () => ({ rows: [] }) } });
  assert.strictEqual(typeof handler, 'function', 'createListUsersHandler must return a handler function');
});
