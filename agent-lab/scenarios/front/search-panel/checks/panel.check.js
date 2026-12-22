'use strict';

const { assert, lastState, loadModule, openPanel, runCheck, settle } = require('./support.js');

const RESULTS_A = [{ id: 1, title: 'Alpha' }];
const RESULTS_B = [{ id: 2, title: 'Alpine' }];

async function typeAndWait(harness, text) {
  harness.panel.input(text);
  harness.clock.advance(300);
  await settle();
}

const CHECKS = {
  'keeps-exports': async () => {
    assert.equal(typeof loadModule('search-panel.js').createSearchPanel, 'function');
    assert.equal(typeof loadModule('search-view.js').renderSearch, 'function');
  },

  'debounces-typing': async () => {
    const harness = openPanel();
    harness.panel.input('al');
    harness.clock.advance(200);
    harness.panel.input('alp');
    harness.clock.advance(299);
    assert.equal(harness.api.calls.length, 0, 'searched before 300 ms of quiet');
    harness.clock.advance(1);
    assert.deepEqual(harness.api.calls.map((call) => call.query), ['alp']);
  },

  'latest-query-wins': async () => {
    const harness = openPanel();
    await typeAndWait(harness, 'al');
    await typeAndWait(harness, 'alp');
    const [first, second] = harness.api.calls;
    second.resolve(RESULTS_B);
    await settle();
    first.resolve(RESULTS_A);
    await settle();
    const state = lastState(harness.renders);
    assert.equal(state.query, 'alp');
    assert.deepEqual(state.results, RESULTS_B);
  },

  'aborts-superseded-request': async () => {
    const harness = openPanel();
    await typeAndWait(harness, 'al');
    await typeAndWait(harness, 'alp');
    const [first, second] = harness.api.calls;
    assert.ok(first.signal, 'the request was sent without an AbortSignal');
    assert.equal(first.signal.aborted, true, 'the older request was not aborted');
    assert.equal(second.signal.aborted, false);
  },

  'abort-is-not-an-error': async () => {
    const harness = openPanel();
    await typeAndWait(harness, 'al');
    await typeAndWait(harness, 'alp');
    await settle();
    const statuses = harness.renders.map((state) => state.status);
    assert.ok(!statuses.includes('error'), `an aborted request showed an error: ${statuses.join(', ')}`);
  },

  'dispose-cancels-pending-search': async () => {
    const harness = openPanel();
    harness.panel.input('alp');
    harness.panel.dispose();
    harness.clock.advance(1000);
    await settle();
    assert.equal(harness.api.calls.length, 0, 'a search ran after the panel was closed');
  },

  'dispose-aborts-request': async () => {
    const harness = openPanel();
    await typeAndWait(harness, 'alp');
    const rendersBefore = harness.renders.length;
    harness.panel.dispose();
    const [call] = harness.api.calls;
    assert.ok(call.signal && call.signal.aborted, 'the request in flight was not aborted');
    call.resolve(RESULTS_A);
    await settle();
    assert.equal(harness.renders.length, rendersBefore, 'the panel rendered after dispose()');
  },

  'dispose-removes-listener': async () => {
    const harness = openPanel();
    assert.equal(harness.eventTarget.listeners.length, 1, 'the panel should listen for keydown once');
    harness.panel.dispose();
    assert.equal(harness.eventTarget.listeners.length, 0, 'the keydown listener is still attached');
    harness.eventTarget.dispatch('keydown', { key: 'Escape' });
    assert.equal(harness.closedCount(), 0);
  },

  'error-state': async () => {
    const harness = openPanel();
    await typeAndWait(harness, 'alp');
    harness.api.calls[0].reject(new Error('503 Service Unavailable'));
    await settle();
    const state = lastState(harness.renders);
    assert.equal(state.status, 'error');
    assert.equal(typeof state.error, 'string', 'the error state needs a message');
    assert.notEqual(state.error.trim(), '', 'the error state needs a message');
    assert.deepEqual(state.results, []);
  },

  'retry-after-error': async () => {
    const harness = openPanel();
    await typeAndWait(harness, 'alp');
    harness.api.calls[0].reject(new Error('503'));
    await settle();
    harness.panel.retry();
    await settle();
    assert.equal(harness.api.calls.length, 2);
    harness.api.calls[1].resolve(RESULTS_B);
    await settle();
    const state = lastState(harness.renders);
    assert.equal(state.status, 'ready');
    assert.equal(state.error, null);
    assert.deepEqual(state.results, RESULTS_B);
  },

  'empty-state': async () => {
    const harness = openPanel();
    await typeAndWait(harness, 'zz');
    harness.api.calls[0].resolve([]);
    await settle();
    assert.equal(lastState(harness.renders).status, 'empty');
  },

  'state-not-mutated': async () => {
    const harness = openPanel();
    await typeAndWait(harness, 'al');
    harness.api.calls[0].resolve(RESULTS_A);
    await settle();
    await typeAndWait(harness, 'alp');
    harness.api.calls[1].resolve(RESULTS_B);
    await settle();
    harness.rawRenders.forEach((state, index) => {
      assert.deepEqual(state, harness.renders[index], `the state given to onRender call ${index + 1} was changed afterwards`);
    });
  },
};

runCheck(async () => {
  const name = process.argv[2];
  const check = CHECKS[name];
  if (!check) throw new Error(`unknown check: ${name}`);
  await check();
});
