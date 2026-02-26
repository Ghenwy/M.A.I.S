/**
 * MAIS+ Notification Bus - EventBus wrapper + COLON_TO_DOT_MAP
 *
 * Subscribes to dashboard-events.js EventBus as an additional listener.
 * Maps colon-notation -> dot-notation via COLON_TO_DOT_MAP.
 * Each handler isolated in try/catch (CONTRACT-006).
 *
 * @module notification-bus
 * @version 1.0.0
 */
'use strict';

const pino = require('pino');
const logger = pino({ name: 'notification-bus', level: 'info' });

// Mapping from dashboard colon-notation to MAIS+ dot-notation (>= 10 entries)
const COLON_TO_DOT_MAP = {
  'agent:start':        'agent.dispatched',
  'agent:complete':     'agent.completed',
  'agent:error':        'agent.error',
  'agent:status':       'agent.dispatched',
  'command:start':      'task.started',
  'command:end':        'task.completed',
  'command:error':      'task.failed',
  'subphase:start':     'task.started',
  'subphase:end':       'task.completed',
  'quality:gate:start': 'build.started',
  'quality:gate:result':'build.passed',
  'system:error':       'error.critical',
  'system:warning':     'error.recoverable',
  'memory:write':       'framework.started'
};

// Internal state
let _pipeline = null;
let _eventBus = null;
let _listeners = {};

/**
 * Convert colon-notation event to dot-notation.
 * Returns null if no mapping exists.
 *
 * @param {string} colonEvent
 * @returns {string|null}
 */
function mapEvent(colonEvent) {
  return COLON_TO_DOT_MAP[colonEvent] || null;
}

/**
 * Subscribe to dashboard EventBus and forward events to the pipeline.
 *
 * @param {Object} eventBus - DashboardEventBus instance
 * @param {Object} pipeline - Notification pipeline with process() method
 */
function subscribe(eventBus, pipeline) {
  _pipeline = pipeline;
  _eventBus = eventBus;

  // Register listeners for all mapped colon events
  for (const colonEvent of Object.keys(COLON_TO_DOT_MAP)) {
    const handler = (data) => {
      try {
        const dotEvent = COLON_TO_DOT_MAP[colonEvent];
        if (!dotEvent || !_pipeline) return;
        _pipeline.process({ type: dotEvent, payload: data || {} })
          .catch(err => logger.warn({ err: err.message, event: colonEvent }, 'Pipeline process error'));
      } catch (e) {
        // Subscriber isolation: errors do NOT propagate to dashboard
        logger.warn({ err: e.message, event: colonEvent }, 'Bus handler error (isolated)');
      }
    };
    _listeners[colonEvent] = handler;
    eventBus.on(colonEvent, handler);
  }

  logger.info({ mappings: Object.keys(COLON_TO_DOT_MAP).length }, 'NotificationBus subscribed');
}

/**
 * Unsubscribe all listeners from the EventBus (cleanup, no memory leak).
 */
function unsubscribe() {
  if (!_eventBus) return;
  for (const [colonEvent, handler] of Object.entries(_listeners)) {
    try {
      _eventBus.removeListener(colonEvent, handler);
    } catch (e) {
      // Best effort cleanup
    }
  }
  _listeners = {};
  _pipeline = null;
  logger.info('NotificationBus unsubscribed');
}

/**
 * Emit a custom dot-notation event directly (bypasses colon mapping).
 * Useful for events that do not originate from dashboard-events.js.
 *
 * @param {string} dotEvent - dot-notation event type
 * @param {Object} payload
 */
function emit(dotEvent, payload) {
  if (!_pipeline) return;
  try {
    _pipeline.process({ type: dotEvent, payload: payload || {} })
      .catch(err => logger.warn({ err: err.message, event: dotEvent }, 'Emit error'));
  } catch (e) {
    logger.warn({ err: e.message, event: dotEvent }, 'Emit handler error (isolated)');
  }
}

module.exports = { subscribe, unsubscribe, emit, mapEvent, COLON_TO_DOT_MAP };
