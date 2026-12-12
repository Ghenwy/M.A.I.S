'use strict';

const assert = require('assert');
const { findControl, render, runCheck } = require('./support.js');

function pressedState(isSelected) {
  const { tree } = render({ isSelected });
  const control = findControl(tree);
  assert.ok(control, 'the card must contain a button, or an element with role="button"');
  return String(control.props['aria-pressed']);
}

runCheck(() => {
  assert.strictEqual(pressedState(true), 'true', 'aria-pressed must be true when the card is selected');
  assert.strictEqual(pressedState(false), 'false', 'aria-pressed must be false when the card is not selected');
});
