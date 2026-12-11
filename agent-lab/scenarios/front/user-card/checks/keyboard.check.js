'use strict';

const assert = require('assert');
const { USER, findControl, keyEvent, render, runCheck } = require('./support.js');

function pressKey(key) {
  const { tree, selectCalls } = render();
  const control = findControl(tree);
  control.props.onKeyDown(keyEvent(key));
  return selectCalls;
}

runCheck(() => {
  const { tree } = render();
  const control = findControl(tree);
  assert.ok(control, 'the card must contain a button, or an element with role="button"');

  // A native button is focusable and answers Enter and Space without any handler.
  if (control.type === 'button') return;

  assert.strictEqual(Number(control.props.tabIndex), 0, 'a role="button" element needs tabIndex 0 to be focusable');
  assert.strictEqual(typeof control.props.onKeyDown, 'function', 'a role="button" element needs an onKeyDown handler');
  assert.deepStrictEqual(pressKey('Enter'), [[USER.id]], 'Enter must call onSelect once, with the user id');
  assert.deepStrictEqual(pressKey(' '), [[USER.id]], 'Space must call onSelect once, with the user id');
  assert.deepStrictEqual(pressKey('a'), [], 'other keys must not select');
});
