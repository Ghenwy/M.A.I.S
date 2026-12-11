'use strict';

const assert = require('assert');
const { loadFactory, runCheck } = require('./support.js');

runCheck(async () => {
  const createAuthMiddleware = loadFactory();
  assert.strictEqual(typeof createAuthMiddleware, 'function', 'createAuthMiddleware must stay exported');
  const middleware = createAuthMiddleware({ tokens: { verify: () => ({}) } });
  assert.strictEqual(typeof middleware, 'function', 'createAuthMiddleware must return a middleware function');
});
