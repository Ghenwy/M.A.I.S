/**
 * Orders Service — Event Bus Publisher + Subscriber Adapter (BACK-D01)
 *
 * Responsibilities:
 *   PUBLISHER: Emits order.created, order.updated, order.cancelled,
 *              order.completed events.
 *   SUBSCRIBER: Reacts to user.deleted by cancelling all pending orders for
 *               that user (GDPR right-to-erasure cascade).
 *               Reacts to user.suspended by freezing open orders.
 *
 * Domain model: orders are stored in-memory for agent-lab demo purposes.
 * In production, replace with DB calls (parameterized, AP-BACK-001 compliant).
 *
 * AP-BACK-004: No silent catch.
 */

'use strict';

import { createEvent, EVENT_TYPES } from './schema.js';
import { eventBus } from './bus.js';

// ---------------------------------------------------------------------------
// In-memory order registry (demo — replace with DB + parameterized queries)
// ---------------------------------------------------------------------------

/** @type {Map<number, Order[]>} userId -> orders */
const ordersByUser = new Map();

/** @type {Map<number, Order>} orderId -> order */
const ordersById   = new Map();

let _nextOrderId = 1;

/**
 * @typedef {Object} Order
 * @property {number} order_id
 * @property {number} user_id
 * @property {number} total_amount
 * @property {string} currency
 * @property {'pending'|'processing'|'completed'|'cancelled'|'frozen'} status
 * @property {string} created_at
 * @property {string} updated_at
 */

// ---------------------------------------------------------------------------
// Domain operations (would call DB in production)
// ---------------------------------------------------------------------------

/**
 * Create a new order. Returns the created order.
 * @param {object} params
 * @param {number} params.user_id
 * @param {number} params.total_amount
 * @param {string} params.currency
 * @param {string} params.correlation_id
 * @returns {Order}
 */
export function createOrder({ user_id, total_amount, currency, correlation_id }) {
  const now   = new Date().toISOString();
  const order = {
    order_id:     _nextOrderId++,
    user_id,
    total_amount,
    currency,
    status:       'pending',
    created_at:   now,
    updated_at:   now,
  };

  ordersById.set(order.order_id, order);
  if (!ordersByUser.has(user_id)) ordersByUser.set(user_id, []);
  ordersByUser.get(user_id).push(order);

  publishOrderCreated({
    order_id:       order.order_id,
    user_id,
    total_amount,
    currency,
    created_at:     now,
    correlation_id,
  });

  return order;
}

// ---------------------------------------------------------------------------
// Publisher functions
// ---------------------------------------------------------------------------

/**
 * @param {object} params
 * @param {number} params.order_id
 * @param {number} params.user_id
 * @param {number} params.total_amount
 * @param {string} params.currency
 * @param {string} params.created_at
 * @param {string} params.correlation_id
 */
export function publishOrderCreated({ order_id, user_id, total_amount, currency, created_at, correlation_id }) {
  const event = createEvent({
    event_type:     EVENT_TYPES.ORDER_CREATED,
    source_service: 'orders-service',
    correlation_id,
    payload: {
      order_id,
      user_id,
      total_amount,
      currency,
      created_at,
    },
  });
  eventBus.publish(event);
}

/**
 * @param {object} params
 * @param {number} params.order_id
 * @param {string[]} params.changed_fields
 * @param {string} params.status
 * @param {string} params.updated_at
 * @param {string} params.correlation_id
 */
export function publishOrderUpdated({ order_id, changed_fields, status, updated_at, correlation_id }) {
  const event = createEvent({
    event_type:     EVENT_TYPES.ORDER_UPDATED,
    source_service: 'orders-service',
    correlation_id,
    payload: {
      order_id,
      changed_fields,
      status,
      updated_at,
    },
  });
  eventBus.publish(event);
}

/**
 * @param {object} params
 * @param {number} params.order_id
 * @param {string} params.reason
 * @param {string} params.cancelled_at
 * @param {string} params.correlation_id
 */
export function publishOrderCancelled({ order_id, reason, cancelled_at, correlation_id }) {
  const event = createEvent({
    event_type:     EVENT_TYPES.ORDER_CANCELLED,
    source_service: 'orders-service',
    correlation_id,
    payload: {
      order_id,
      reason,
      cancelled_at,
    },
  });
  eventBus.publish(event);
}

/**
 * @param {object} params
 * @param {number} params.order_id
 * @param {string} params.completed_at
 * @param {string} params.correlation_id
 */
export function publishOrderCompleted({ order_id, completed_at, correlation_id }) {
  const event = createEvent({
    event_type:     EVENT_TYPES.ORDER_COMPLETED,
    source_service: 'orders-service',
    correlation_id,
    payload: {
      order_id,
      completed_at,
    },
  });
  eventBus.publish(event);
}

// ---------------------------------------------------------------------------
// Subscribers
// ---------------------------------------------------------------------------

/**
 * Handle user.deleted — cancel all pending/processing orders (GDPR cascade).
 * @param {import('./schema.js').EventEnvelope} event
 */
async function onUserDeleted(event) {
  const { user_id } = /** @type {{ user_id: number }} */ (event.payload);
  const userOrders  = ordersByUser.get(user_id) ?? [];
  const now         = new Date().toISOString();
  let   cancelled   = 0;

  for (const order of userOrders) {
    if (order.status === 'pending' || order.status === 'processing') {
      order.status     = 'cancelled';
      order.updated_at = now;
      cancelled++;

      publishOrderCancelled({
        order_id:       order.order_id,
        reason:         'user_deleted',
        cancelled_at:   now,
        correlation_id: event.correlation_id,
      });
    }
  }

  _log('info', event.correlation_id, 'orders.cascade_cancel.user_deleted', {
    user_id,
    orders_cancelled: cancelled,
  });
}

/**
 * Handle user.suspended — freeze open orders (prevent further processing).
 * @param {import('./schema.js').EventEnvelope} event
 */
async function onUserSuspended(event) {
  const { user_id } = /** @type {{ user_id: number }} */ (event.payload);
  const userOrders  = ordersByUser.get(user_id) ?? [];
  const now         = new Date().toISOString();
  let   frozen      = 0;

  for (const order of userOrders) {
    if (order.status === 'pending' || order.status === 'processing') {
      order.status     = 'frozen';
      order.updated_at = now;
      frozen++;

      publishOrderUpdated({
        order_id:       order.order_id,
        changed_fields: ['status'],
        status:         'frozen',
        updated_at:     now,
        correlation_id: event.correlation_id,
      });
    }
  }

  _log('info', event.correlation_id, 'orders.cascade_freeze.user_suspended', {
    user_id,
    orders_frozen: frozen,
  });
}

// ---------------------------------------------------------------------------
// Subscription initializer
// ---------------------------------------------------------------------------

/**
 * Wire orders-service subscriptions to the event bus.
 * Call once at server startup.
 * @returns {{ cleanup: () => void }}
 */
export function initOrdersServiceSubscriptions() {
  const unsubDeleted   = eventBus.subscribe(EVENT_TYPES.USER_DELETED,   onUserDeleted);
  const unsubSuspended = eventBus.subscribe(EVENT_TYPES.USER_SUSPENDED, onUserSuspended);

  _log('info', 'startup', 'orders-service.subscriptions.initialized', {
    subscribed_to: [EVENT_TYPES.USER_DELETED, EVENT_TYPES.USER_SUSPENDED],
  });

  return {
    cleanup() {
      unsubDeleted();
      unsubSuspended();
      _log('info', 'shutdown', 'orders-service.subscriptions.cleaned_up', {});
    },
  };
}

// ---------------------------------------------------------------------------
// Diagnostics
// ---------------------------------------------------------------------------

/** @returns {Order[]} */
export function getOrdersByUser(user_id) {
  return ordersByUser.get(user_id) ?? [];
}

/** @returns {Order | undefined} */
export function getOrderById(order_id) {
  return ordersById.get(order_id);
}

// ---------------------------------------------------------------------------
// Internal logger
// ---------------------------------------------------------------------------

function _log(level, correlation_id, message, extra) {
  const entry = {
    timestamp_utc: new Date().toISOString(),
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
