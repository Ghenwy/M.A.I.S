'use strict';

const { assert, loadModule, runCheck } = require('./support.js');

const HOSTILE_TITLE = 'Alpine <img src=x onerror=alert(1)>';

function allElements(node) {
  if (Array.isArray(node)) return node.flatMap(allElements);
  if (!node || typeof node !== 'object' || !('type' in node)) return [];
  const children = node.props.children ?? [];
  return [node, ...children.flatMap(allElements)];
}

function textOf(node) {
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (!node || typeof node !== 'object') return '';
  return (node.props.children ?? []).map(textOf).join('');
}

runCheck(() => {
  const { renderSearch } = loadModule('search-view.js');
  const state = { query: 'alp', status: 'ready', results: [{ id: 7, title: HOSTILE_TITLE }], error: null };

  const tree = renderSearch(state, {});
  const elements = allElements(tree);

  const injected = elements.filter((element) => 'dangerouslySetInnerHTML' in element.props || 'innerHTML' in element.props);
  assert.equal(injected.length, 0, 'a result is still injected as HTML');
  const items = elements.filter((element) => element.type === 'li');
  assert.equal(items.length, 1, 'one result should render one list item');
  assert.equal(textOf(items[0]), HOSTILE_TITLE, 'the title must be rendered as text, whole');
  const marks = allElements(items[0]).filter((element) => element.type === 'mark');
  assert.equal(marks.length, 1, 'the match should still be marked');
  assert.equal(textOf(marks[0]), 'Alp');
});
