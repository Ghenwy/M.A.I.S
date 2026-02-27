/**
 * MAIS+ Notification Pipeline - ROUTE->GROUP->DEDUP->DELIVER
 * @module notification-pipeline
 * @version 1.0.0
 */
'use strict';

const crypto = require('crypto');
const pino = require('pino');
const { registerState, getState } = require('../shared/state-sync');

const logger = pino({ name: 'notification-pipeline', level: 'info' });

const PRIORITY_MAP = {
  'task.completed': 'IMMEDIATE', 'task.failed': 'IMMEDIATE',
  'task.started': 'BATCHED', 'task.waiting_input': 'IMMEDIATE',
  'agent.dispatched': 'BATCHED', 'agent.completed': 'BATCHED',
  'agent.error': 'IMMEDIATE', 'agent.idle': 'DIGEST',
  'build.started': 'DIGEST', 'build.passed': 'BATCHED',
  'build.failed': 'IMMEDIATE', 'test.suite_passed': 'BATCHED',
  'test.suite_failed': 'IMMEDIATE', 'error.critical': 'IMMEDIATE',
  'error.recoverable': 'BATCHED', 'input.required': 'IMMEDIATE',
  'decision.pending': 'IMMEDIATE', 'framework.started': 'IMMEDIATE',
  'framework.shutdown': 'IMMEDIATE', 'git.commit_complete': 'DIGEST',
  'git.pr_created': 'IMMEDIATE'
};

const DEDUP_NS = 'notification_dedup';
const DEDUP_WINDOW_MS = 60000;

let _adapter = null;
let _renderFn = null;
let _batchTimer = null;
let _digestTimer = null;
let _batchQueue = [];
let _digestQueue = [];
let _batchWindowMs = 30000;

function init(adapter, renderFn, config) {
  _adapter = adapter;
  _renderFn = renderFn;
  _batchWindowMs = (config && config.batch_window_ms) || 30000;
  const digestInterval = (config && config.digest_interval_ms) || 300000;
  if (_digestTimer) { clearInterval(_digestTimer); _digestTimer = null; }
  _digestTimer = setInterval(() => flushDigest(), digestInterval);
  if (_digestTimer.unref) _digestTimer.unref();
  try {
    if (!getState(DEDUP_NS)) registerState(DEDUP_NS, { seen: {} });
  } catch (e) { /* graceful */ }
  logger.info({ batchWindowMs: _batchWindowMs, digestInterval }, 'Pipeline initialized');
}

function shutdown() {
  if (_batchTimer) { clearTimeout(_batchTimer); _batchTimer = null; }
  if (_digestTimer) { clearInterval(_digestTimer); _digestTimer = null; }
  const queued = _batchQueue.splice(0);
  _digestQueue = [];
  for (const item of queued) {
    _deliverSingle(item.event, item.message, 'BATCHED', item.start_ts).catch(() => {});
  }
}

function route(eventType) {
  return PRIORITY_MAP[eventType] || 'BATCHED';
}

function isDuplicate(eventType, payload) {
  const entityId = (payload && (payload.task || payload.agent || payload.suite || payload.plan || payload.branch || '')) || '';
  const timeWindow = Math.floor(Date.now() / DEDUP_WINDOW_MS);
  const key = crypto.createHash('md5').update(`${eventType}:${entityId}:${timeWindow}`).digest('hex');
  try {
    let state = getState(DEDUP_NS) || { seen: {} };
    if (!state.seen) state.seen = {};
    const now = Date.now();
    for (const k of Object.keys(state.seen)) {
      if (now - state.seen[k] > DEDUP_WINDOW_MS) delete state.seen[k];
    }
    if (state.seen[key]) return true;
    state.seen[key] = now;
    registerState(DEDUP_NS, { seen: state.seen });
    return false;
  } catch (e) { return false; }
}

async function _deliverSingle(event, message, priority, start_ts) {
  const ts = start_ts || Date.now();
  let delivery_status = 'failed';
  try {
    if (_adapter && typeof _adapter.send === 'function') {
      const ok = await _adapter.send(message);
      delivery_status = ok ? 'delivered' : 'failed';
    }
  } catch (e) { delivery_status = 'failed'; }
  const latency_ms = Date.now() - ts;
  logger.info({ delivery_status, latency_ms, event_type: event.type, priority }, 'DELIVER');
}

function flushBatch() {
  const queued = _batchQueue.splice(0);
  _batchTimer = null;
  for (const item of queued) {
    _deliverSingle(item.event, item.message, 'BATCHED', item.start_ts).catch(() => {});
  }
}

function flushDigest() {
  if (_digestQueue.length === 0) return;
  const queued = _digestQueue.splice(0);
  const summary = queued.map(i => `- ${i.event.type}`).join('\n');
  const message = `<b>[DIGEST] Resumen periodico MAIS+</b>\n${queued.length} eventos:\n${summary}`;
  if (_adapter && typeof _adapter.send === 'function') {
    _adapter.send(message).catch(() => {});
  }
  logger.info({ delivery_status: 'delivered', latency_ms: 0, event_type: 'digest', priority: 'DIGEST' }, 'DELIVER');
}

async function process(event) {
  const start_ts = Date.now();
  try {
    if (!event || !event.type) return;
    const priority = route(event.type); // ROUTE
    const message = _renderFn ? _renderFn(event.type, event.payload || {}) : event.type;
    if (isDuplicate(event.type, event.payload)) { // DEDUP
      logger.info({ delivery_status: 'deduped', latency_ms: Date.now() - start_ts, event_type: event.type, priority }, 'DELIVER');
      return;
    }
    // GROUP + DELIVER
    if (priority === 'IMMEDIATE') {
      await _deliverSingle(event, message, priority, start_ts);
    } else if (priority === 'BATCHED') {
      _batchQueue.push({ event, message, start_ts });
      if (!_batchTimer) {
        _batchTimer = setTimeout(() => flushBatch(), _batchWindowMs);
        if (_batchTimer.unref) _batchTimer.unref();
      }
    } else {
      _digestQueue.push({ event, message });
    }
  } catch (e) {
    logger.error({ err: e.message, event_type: event && event.type }, 'Pipeline error');
  }
}

module.exports = { process, init, shutdown, route, isDuplicate };
