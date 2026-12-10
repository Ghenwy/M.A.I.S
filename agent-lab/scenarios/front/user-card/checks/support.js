'use strict';

const path = require('path');

const USER = { id: 'u-17', name: 'Ada Lovelace', email: 'ada@example.test' };

function loadComponent() {
  const modulePath = path.resolve(process.cwd(), 'src', 'user-card.js');
  return require(modulePath).UserCard;
}

function isElement(node) {
  return Boolean(node) && typeof node === 'object' && 'type' in node;
}

/** Expands function components until the tree has tag names only. */
function resolveTree(node) {
  if (Array.isArray(node)) return node.map(resolveTree);
  if (!isElement(node)) return node;
  if (typeof node.type === 'function') return resolveTree(node.type(node.props || {}));
  const props = node.props || {};
  const rawChildren = props.children === undefined ? [] : [props.children];
  const children = rawChildren.flat(Infinity).map(resolveTree).flat(Infinity);
  return { type: node.type, props: { ...props, children } };
}

function allElements(node) {
  if (Array.isArray(node)) return node.flatMap(allElements);
  if (!isElement(node)) return [];
  return [node, ...node.props.children.flatMap(allElements)];
}

function textOf(node) {
  if (Array.isArray(node)) return node.map(textOf).join(' ');
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (!isElement(node)) return '';
  return node.props.children.map(textOf).join(' ');
}

/** Renders the card and records every onSelect call. */
function render({ user = USER, isSelected = false } = {}) {
  const UserCard = loadComponent();
  const selectCalls = [];
  const onSelect = (...args) => selectCalls.push(args);
  const tree = resolveTree(UserCard({ user, isSelected, onSelect }));
  return { tree, selectCalls };
}

/** The element a user activates: a native button, or an element that declares role="button". */
function findControl(tree) {
  const elements = allElements(tree);
  return elements.find((element) => element.type === 'button' || element.props.role === 'button') || null;
}

function keyEvent(key) {
  return { key, code: key === ' ' ? 'Space' : key, preventDefault() {}, stopPropagation() {} };
}

/** Run a check; any thrown error or failed assertion ends with exit code 1. */
function runCheck(check) {
  try {
    check();
  } catch (error) {
    process.stderr.write(`${error && error.message ? error.message : error}\n`);
    process.exitCode = 1;
  }
}

module.exports = { USER, allElements, findControl, keyEvent, loadComponent, render, resolveTree, runCheck, textOf };
