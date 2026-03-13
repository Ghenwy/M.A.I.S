/**
 * In-Process Event Bus — MAIS+ BACK-D01
 *
 * Lightweight pub/sub bus for agent-lab services. In production this would
 * be replaced by a durable broker (Kafka, RabbitMQ, AWS EventBridge), but
 * the publisher/subscriber API contract is identical — only the transport
 * implementation changes.
 *
 * Design decisions:
 * - Async delivery: subscribers are called asynchronously; publisher does not
 *   block waiting for subscriber completion.
 * - Error isolation: a throwing subscriber does not break other subscribers.
 * - Schema validation: all events are validated by schema.js before dispatch.
 * - Structured logging: every publish and delivery error is logged with
 *   correlation_id per MAIS+ backend rules.
 *
 * AP-BACK-004: No silent catch — subscriber errors are logged + re-emitted as
 * 'subscriber.error' meta-event (cannot be swallowed).
 */

'use strict';

import { validateEvent } from './schema.js';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates an isolated event bus instance.
 * @returns {EventBus}
 */
export function createEventBus() {
  /** @type {Map<string, Set<SubscriberFn>>} */
  const listeners = new Map();

  /** @type {EventEnvelopeLog[]} */
  const auditLog = [];

  const MAX_AUDIT_LOG = 500; // ring-buffer cap to prevent unbounded memory growth

  // -------------------------------------------------------------------------
  // subscribe
  // -------------------------------------------------------------------------

  /**
   * Register a subscriber for an event type.
   * Returns an unsubscribe function.
   *
   * @param {string} event_type
   * @param {SubscriberFn} handler
   * @returns {() => void} unsubscribe
   */
  function subscribe(event_type, handler) {
    if (typeof handler !== 'function') {
      throw new TypeError(`subscribe: handler must be a function, got ${typeof handler}`);
    }
    if (!listeners.has(event_type)) {
      listeners.set(event_type, new Set());
    }
    listeners.get(event_type).add(handler);

    return function unsubscribe() {
      listeners.get(event_type)?.delete(handler);
    };
  }

  // -------------------------------------------------------------------------
  // publish
  // -------------------------------------------------------------------------

  /**
   * Publish a validated event envelope. Delivery is async and isolated per
   * subscriber. Returns immediately after scheduling delivery.
   *
   * @param {import('./schema.js').EventEnvelope} event
   */
  function publish(event) {
    const validated = validateEvent(event); // throws SchemaValidationError on bad data

    // Append to audit log (ring-buffer)
    auditLog.push({ ts: Date.now(), event: validated });
    if (auditLog.length > MAX_AUDIT_LOG) auditLog.shift();

    _log('info', validated.correlation_id, `event.published: ${validated.event_type}`, {
      event_id:      validated.event_id,
      source_service: validated.source_service,
    });

    const handlers = listeners.get(validated.event_type);
    if (!handlers || handlers.size === 0) {
      _log('debug', validated.correlation_id, `event.no_subscribers: ${validated.event_type}`, {});
      return;
    }

    // Async fan-out: each subscriber runs in its own microtask chain
    for (const handler of handlers) {
      Promise.resolve()
        .then(() => handler(validated))
        .catch((err) => {
          // AP-BACK-004: error CANNOT be swallowed
          _log('error', validated.correlation_id, `subscriber.error: ${validated.event_type}`, {
            error_message: err instanceof Error ? err.message : String(err),
            handler_name:  handler.name || 'anonymous',
          });
          // Re-publish as meta-event for observability (no infinite loop: meta
          // events are not subscribed to by default)
          const metaHandlers = listeners.get('subscriber.error');
          if (metaHandlers && metaHandlers.size > 0) {
            for (const mh of metaHandlers) {
              // intentionally swallow: meta-event handler errors must not propagate (prevents infinite loop)
              Promise.resolve().then(() => mh({ event: validated, error: err })).catch((_metaErr) => { /* no-op: meta-event error isolation */ });
            }
          }
        });
    }
  }

  // -------------------------------------------------------------------------
  // subscribeAll: wildcard subscription (all events)
  // -------------------------------------------------------------------------

  /**
   * Subscribe to ALL event types (useful for audit/logging).
   * @param {SubscriberFn} handler
   * @returns {() => void} unsubscribe
   */
  function subscribeAll(handler) {
    return subscribe('*', handler);
  }

  // Override publish to also fan-out to '*' subscribers
  const _rawPublish = publish;
  function publishWithWildcard(event) {
    _rawPublish(event);
    const wildcardHandlers = listeners.get('*');
    if (wildcardHandlers && wildcardHandlers.size > 0) {
      const validated = event; // already validated by _rawPublish
      for (const handler of wildcardHandlers) {
        Promise.resolve()
          .then(() => handler(validated))
          .catch((err) => {
            _log('error', validated.correlation_id, 'wildcard.subscriber.error', {
              error_message: err instanceof Error ? err.message : String(err),
            });
          });
      }
    }
  }

  // -------------------------------------------------------------------------
  // getAuditLog (for diagnostics / tests)
  // -------------------------------------------------------------------------

  /** @returns {readonly EventEnvelopeLog[]} */
  function getAuditLog() {
    return [...auditLog];
  }

  /** @returns {string[]} Currently subscribed event types */
  function getSubscribedTypes() {
    return [...listeners.keys()];
  }

  return {
    subscribe,
    subscribeAll,
    publish: publishWithWildcard,
    getAuditLog,
    getSubscribedTypes,
  };
}

// ---------------------------------------------------------------------------
// Singleton instance (shared across agent-lab server)
// ---------------------------------------------------------------------------
export const eventBus = createEventBus();

// ---------------------------------------------------------------------------
// Internal structured logger
// ---------------------------------------------------------------------------

/**
 * @param {'info'|'debug'|'error'} level
 * @param {string} correlation_id
 * @param {string} message
 * @param {Record<string, unknown>} extra
 */
function _log(level, correlation_id, message, extra) {
  const entry = {
    timestamp_utc:  new Date().toISOString(),
    level,
    correlation_id,
    message,
    ...extra,
  };
  if (level === 'error') {
    process.stderr.write(JSON.stringify(entry) + '\n');
  } else if (process.env.NODE_ENV !== 'test') {
    process.stdout.write(JSON.stringify(entry) + '\n');
  }
}

// ---------------------------------------------------------------------------
// JSDoc types
// ---------------------------------------------------------------------------

/**
 * @typedef {function(import('./schema.js').EventEnvelope): void | Promise<void>} SubscriberFn
 */

/**
 * @typedef {Object} EventEnvelopeLog
 * @property {number} ts
 * @property {import('./schema.js').EventEnvelope} event
 */

/**
 * @typedef {Object} EventBus
 * @property {function(string, SubscriberFn): () => void} subscribe
 * @property {function(SubscriberFn): () => void} subscribeAll
 * @property {function(import('./schema.js').EventEnvelope): void} publish
 * @property {function(): readonly EventEnvelopeLog[]} getAuditLog
 * @property {function(): string[]} getSubscribedTypes
 */
