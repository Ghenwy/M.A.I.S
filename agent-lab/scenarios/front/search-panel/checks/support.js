'use strict';

/**
 * Doubles for the search panel: a manual clock, an event target and an API
 * whose answers the check releases one by one. Unhandled rejections fail the check.
 */

const assert = require('node:assert/strict');
const path = require('path');
const { runCheck } = require('./_lib/run-check.js');

process.on('unhandledRejection', (reason) => {
  const message = reason && reason.message ? reason.message : String(reason);
  process.stderr.write(`unhandled rejection: ${message}\n`);
  process.exitCode = 1;
});

function loadModule(file) {
  const modulePath = path.resolve(process.cwd(), 'src', file);
  return require(modulePath);
}

function createClock() {
  let now = 0;
  let nextHandle = 1;
  const timers = new Map();
  return {
    setTimeout(fn, ms) {
      const handle = nextHandle;
      nextHandle += 1;
      timers.set(handle, { fn, at: now + ms });
      return handle;
    },
    clearTimeout(handle) {
      timers.delete(handle);
    },
    pending() {
      return timers.size;
    },
    advance(ms) {
      now += ms;
      const due = [...timers].filter(([, timer]) => timer.at <= now);
      for (const [handle, timer] of due) {
        timers.delete(handle);
        timer.fn();
      }
    },
  };
}

function createEventTarget() {
  const listeners = [];
  return {
    listeners,
    addEventListener(type, handler) {
      listeners.push({ type, handler });
    },
    removeEventListener(type, handler) {
      const index = listeners.findIndex((entry) => entry.type === type && entry.handler === handler);
      if (index >= 0) listeners.splice(index, 1);
    },
    dispatch(type, event) {
      for (const entry of [...listeners]) {
        if (entry.type === type) entry.handler(event);
      }
    },
  };
}

function abortError() {
  const error = new Error('The operation was aborted');
  error.name = 'AbortError';
  return error;
}

/** Each call waits until the check resolves or rejects it; an aborted signal rejects it. */
function createApi() {
  const calls = [];
  function search(query, options = {}) {
    return new Promise((resolve, reject) => {
      const call = { query, signal: options.signal, resolve, reject };
      calls.push(call);
      if (options.signal) options.signal.addEventListener('abort', () => reject(abortError()));
    });
  }
  return { calls, search };
}

function settle() {
  return new Promise((resolve) => setImmediate(resolve));
}

/** A panel wired to the doubles; renders holds a deep copy of every state given to onRender. */
function openPanel() {
  const { createSearchPanel } = loadModule('search-panel.js');
  const clock = createClock();
  const eventTarget = createEventTarget();
  const api = createApi();
  const renders = [];
  const rawRenders = [];
  let closed = 0;
  const panel = createSearchPanel({
    api,
    scheduler: clock,
    eventTarget,
    onRender: (state) => {
      rawRenders.push(state);
      renders.push(structuredClone(state));
    },
    onClose: () => {
      closed += 1;
    },
  });
  return { panel, clock, eventTarget, api, renders, rawRenders, closedCount: () => closed };
}

function lastState(renders) {
  assert.ok(renders.length > 0, 'the panel never rendered');
  return renders[renders.length - 1];
}

module.exports = { assert, createEventTarget, lastState, loadModule, openPanel, runCheck, settle };
