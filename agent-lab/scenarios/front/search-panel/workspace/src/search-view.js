'use strict';

const { h } = require('./h.js');
const { highlight } = require('./highlight.js');

function resultItem(result, query) {
  const titleHtml = highlight(result.title, query);
  return h('li', { key: result.id, dangerouslySetInnerHTML: { __html: titleHtml } });
}

function body(state, handlers) {
  if (state.status === 'loading') return h('p', { role: 'status' }, 'Searching...');
  if (state.status === 'error') {
    return h('div', { role: 'alert' },
      h('p', null, `Search failed: ${state.error}`),
      h('button', { type: 'button', onClick: handlers.onRetry }, 'Try again'));
  }
  if (state.status === 'empty') return h('p', { role: 'status' }, `No results for "${state.query}"`);
  if (state.status === 'ready') return h('ul', null, state.results.map((result) => resultItem(result, state.query)));
  return null;
}

function renderSearch(state, handlers = {}) {
  return h('section', { 'aria-label': 'Search' }, body(state, handlers));
}

module.exports = { renderSearch };
