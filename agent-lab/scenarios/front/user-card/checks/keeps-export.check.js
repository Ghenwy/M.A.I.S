'use strict';

const assert = require('assert');
const { loadComponent, runCheck } = require('./support.js');

runCheck(() => {
  const UserCard = loadComponent();
  assert.strictEqual(typeof UserCard, 'function', 'UserCard must stay exported');
});
