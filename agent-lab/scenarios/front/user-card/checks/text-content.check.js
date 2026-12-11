'use strict';

const assert = require('assert');
const { USER, allElements, render, runCheck, textOf } = require('./support.js');

const HOSTILE_NAME = '<img src=x onerror=alert(1)>';
const RAW_HTML_PROPS = ['dangerouslySetInnerHTML', 'innerHTML'];

runCheck(() => {
  const plain = render();
  const plainText = textOf(plain.tree);
  assert.ok(plainText.includes(USER.name), 'the name must be shown as text');
  assert.ok(plainText.includes(USER.email), 'the email must be shown as text');

  const hostileUser = { ...USER, name: HOSTILE_NAME };
  const hostile = render({ user: hostileUser });
  for (const element of allElements(hostile.tree)) {
    for (const propName of RAW_HTML_PROPS) {
      assert.ok(!(propName in element.props), `${propName} must not be used`);
    }
  }
  assert.ok(textOf(hostile.tree).includes(HOSTILE_NAME), 'a name with markup must be shown verbatim, as text');
});
