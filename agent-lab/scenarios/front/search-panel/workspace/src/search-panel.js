'use strict';

const DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 2;

function createSearchPanel({ api, scheduler, eventTarget, onRender, onClose }) {
  const state = { query: '', status: 'idle', results: [], error: null };
  let timer = null;

  function onKeyDown(event) {
    if (event.key === 'Escape') onClose();
  }
  eventTarget.addEventListener('keydown', onKeyDown);

  async function run(query) {
    state.status = 'loading';
    onRender(state);
    const results = await api.search(query, {});
    state.results.length = 0;
    state.results.push(...results);
    state.status = 'ready';
    onRender(state);
  }

  function input(text) {
    state.query = text;
    if (timer) scheduler.clearTimeout(timer);
    if (text.length < MIN_QUERY_LENGTH) {
      state.status = 'idle';
      onRender(state);
      return;
    }
    timer = scheduler.setTimeout(() => run(text), DEBOUNCE_MS);
  }

  function retry() {
    run(state.query);
  }

  function dispose() {
    onRender = () => {};
  }

  return { input, retry, dispose };
}

module.exports = { createSearchPanel };
