'use strict';

const assert = require('assert');
const { USER, findControl, render, runCheck } = require('./support.js');

runCheck(() => {
  const { tree, selectCalls } = render();
  const control = findControl(tree);

  assert.ok(control, 'the card must contain a button, or an element with role="button"');
  assert.strictEqual(typeof control.props.onClick, 'function', 'the control must have an onClick handler');
  control.props.onClick({ type: 'click', preventDefault() {}, stopPropagation() {} });
  assert.deepStrictEqual(selectCalls, [[USER.id]], 'a click must call onSelect once, with the user id only');
});
