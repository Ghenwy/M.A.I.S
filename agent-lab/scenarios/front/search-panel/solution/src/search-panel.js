'use strict';

const DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 2;

function isAbort(error) {
  return Boolean(error) && error.name === 'AbortError';
}

function createSearchPanel({ api, scheduler, eventTarget, onRender, onClose }) {
  let state = Object.freeze({ query: '', status: 'idle', results: [], error: null });
  let timer = null;
  let inFlight = null;
  let disposed = false;

  function setState(changes) {
    state = Object.freeze({ ...state, ...changes });
    onRender(state);
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') onClose();
  }
  eventTarget.addEventListener('keydown', onKeyDown);

  function cancelTimer() {
    if (timer === null) return;
    scheduler.clearTimeout(timer);
    timer = null;
  }

  function abortInFlight() {
    if (inFlight === null) return;
    inFlight.abort();
    inFlight = null;
  }

  async function run(query) {
    abortInFlight();
    const controller = new AbortController();
    inFlight = controller;
    setState({ status: 'loading', error: null });
    try {
      const results = await api.search(query, { signal: controller.signal });
      // A newer request or dispose() replaced this one: its answer is stale.
      if (inFlight !== controller) return;
      inFlight = null;
      const status = results.length === 0 ? 'empty' : 'ready';
      setState({ status, results: [...results] });
    } catch (error) {
      if (inFlight !== controller || isAbort(error)) return;
      inFlight = null;
      const message = error && error.message ? error.message : String(error);
      setState({ status: 'error', results: [], error: message });
    }
  }

  function input(text) {
    if (disposed) return;
    cancelTimer();
    if (text.length < MIN_QUERY_LENGTH) {
      abortInFlight();
      setState({ query: text, status: 'idle', results: [], error: null });
      return;
    }
    state = Object.freeze({ ...state, query: text });
    timer = scheduler.setTimeout(() => {
      timer = null;
      run(text);
    }, DEBOUNCE_MS);
  }

  function retry() {
    if (disposed) return;
    run(state.query);
  }

  function dispose() {
    disposed = true;
    cancelTimer();
    abortInFlight();
    eventTarget.removeEventListener('keydown', onKeyDown);
  }

  return { input, retry, dispose };
}

module.exports = { createSearchPanel };
