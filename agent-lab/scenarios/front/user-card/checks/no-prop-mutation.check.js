'use strict';

const assert = require('assert');
const { loadComponent, resolveTree, runCheck, textOf } = require('./support.js');

runCheck(() => {
  const UserCard = loadComponent();
  const user = Object.freeze({ id: 'u-9', name: '  Grace Hopper ', email: 'grace@example.test' });
  const props = Object.freeze({ user, isSelected: true, onSelect() {} });

  // In strict mode a write to a frozen object throws.
  const firstTree = resolveTree(UserCard(props));
  const secondTree = resolveTree(UserCard(props));

  assert.strictEqual(user.name, '  Grace Hopper ', 'the user object must not be changed');
  assert.strictEqual(textOf(firstTree), textOf(secondTree), 'the same props must render the same text');
});
