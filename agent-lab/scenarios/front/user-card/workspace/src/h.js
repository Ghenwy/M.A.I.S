'use strict';

// Builds an element, with the shape of React.createElement.
function h(type, props, ...children) {
  const flatChildren = children.flat(Infinity);
  const visibleChildren = flatChildren.filter((child) => child !== null && child !== undefined && child !== false);
  return { type, props: { ...(props || {}), children: visibleChildren } };
}

module.exports = { h };
