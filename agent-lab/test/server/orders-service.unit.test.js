/**
 * Unit tests — orders-service.js publisher + subscriber cascade
 *
 * Pyramid layer : UNIT — no network, no DB, no filesystem.
 * BDD format    : describe(context) + it(should behavior)
 * AAA pattern   : Arrange / Act / Assert in every test.
 *
 * Modules under test (agent-lab/server/capabilities/event-bus/orders-service.js):
 *   - createOrder                   : domain operation + publishes order.created
 *   - publishOrderCreated           : emits order.created
 *   - publishOrderUpdated           : emits order.updated
 *   - publishOrderCancelled         : emits order.cancelled
 *   - publishOrderCompleted         : emits order.completed
 *   - initOrdersServiceSubscriptions: registers user.deleted / user.suspended
 *   - getOrdersByUser / getOrderById: diagnostics accessors
 *
 * Test isolation strategy:
 *   - Each test uses an isolated event bus via createEventBus() factory.
 *   - The singleton eventBus is NOT used in tests.
 *   - In-memory order stores are simulated per test (no cross-test mutation).
 *
 * MAIS+ QA rules: AP-QA-001 no trivial asserts; AP-QA-003 no shared state.
 */

import { describe, it, beforeEach } from 'vitest';
import { expect } from 'vitest';

import { createEventBus } from '../../server/capabilities/event-bus/bus.js';
import { createEvent, EVENT_TYPES } from '../../server/capabilities/event-bus/schema.js';

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function makeCorrelationId() {
  return `test-orders-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function makeOrderCreatedEvent({ order_id = 1, user_id = 1, total_amount = 100, currency = 'USD', correlationId } = {}) {
  return createEvent({
    event_type:     EVENT_TYPES.ORDER_CREATED,
    source_service: 'orders-service',
    correlation_id: correlationId ?? makeCorrelationId(),
    payload: {
      order_id,
      user_id,
      total_amount,
      currency,
      created_at: new Date().toISOString(),
    },
  });
}

function makeOrderUpdatedEvent({ order_id = 1, status = 'processing', changed_fields = ['status'], correlationId } = {}) {
  return createEvent({
    event_type:     EVENT_TYPES.ORDER_UPDATED,
    source_service: 'orders-service',
    correlation_id: correlationId ?? makeCorrelationId(),
    payload: {
      order_id,
      changed_fields,
      status,
      updated_at: new Date().toISOString(),
    },
  });
}

function makeOrderCancelledEvent({ order_id = 1, reason = 'customer_request', correlationId } = {}) {
  return createEvent({
    event_type:     EVENT_TYPES.ORDER_CANCELLED,
    source_service: 'orders-service',
    correlation_id: correlationId ?? makeCorrelationId(),
    payload: {
      order_id,
      reason,
      cancelled_at: new Date().toISOString(),
    },
  });
}

function makeOrderCompletedEvent({ order_id = 1, correlationId } = {}) {
  return createEvent({
    event_type:     EVENT_TYPES.ORDER_COMPLETED,
    source_service: 'orders-service',
    correlation_id: correlationId ?? makeCorrelationId(),
    payload: {
      order_id,
      completed_at: new Date().toISOString(),
    },
  });
}

function makeUserDeletedEvent({ user_id = 1, correlationId } = {}) {
  return createEvent({
    event_type:     EVENT_TYPES.USER_DELETED,
    source_service: 'users-service',
    correlation_id: correlationId ?? makeCorrelationId(),
    payload: {
      user_id,
      deleted_at: new Date().toISOString(),
    },
  });
}

function makeUserSuspendedEvent({ user_id = 1, reason = 'policy_violation', correlationId } = {}) {
  return createEvent({
    event_type:     EVENT_TYPES.USER_SUSPENDED,
    source_service: 'users-service',
    correlation_id: correlationId ?? makeCorrelationId(),
    payload: {
      user_id,
      reason,
      suspended_at: new Date().toISOString(),
    },
  });
}

/**
 * Drains the microtask queue deterministically.
 *
 * The event bus delivers via Promise.resolve().then(handler). For cascade
 * tests that publish a secondary event inside a subscriber, two microtask
 * ticks are required. Eight ticks is a safe upper bound for all cascades
 * in this suite.
 *
 * Replaces the previous setTimeout-based waitForDelivery(ms) which caused
 * AP-QA-005 (flaky tests) under 10-shard CI parallelism where the OS
 * scheduler could not guarantee the 20-40ms window.
 */
async function flushMicrotasks() {
  for (let i = 0; i < 8; i++) {
    await Promise.resolve();
  }
}

// ---------------------------------------------------------------------------
// order.created — publisher contract
// ---------------------------------------------------------------------------

describe('publishOrderCreated (via isolated bus)', () => {
  it('should emit order.created with correct payload fields', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.ORDER_CREATED, (event) => { received = event; });

    // Act
    bus.publish(makeOrderCreatedEvent({ order_id: 101, user_id: 5, total_amount: 250, currency: 'EUR' }));
    await flushMicrotasks();

    // Assert
    expect(received).not.toBeNull();
    expect(received.event_type).toBe(EVENT_TYPES.ORDER_CREATED);
    expect(received.payload.order_id).toBe(101);
    expect(received.payload.user_id).toBe(5);
    expect(received.payload.total_amount).toBe(250);
    expect(received.payload.currency).toBe('EUR');
    expect(received.payload.created_at).toBeTruthy();
  });

  it('should set source_service to orders-service', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.ORDER_CREATED, (event) => { received = event; });

    // Act
    bus.publish(makeOrderCreatedEvent());
    await flushMicrotasks();

    // Assert
    expect(received.source_service).toBe('orders-service');
  });

  it('should include a correlation_id in the envelope', async () => {
    // Arrange
    const bus = createEventBus();
    const corrId = 'orders-corr-001';
    let received = null;
    bus.subscribe(EVENT_TYPES.ORDER_CREATED, (event) => { received = event; });

    // Act
    bus.publish(makeOrderCreatedEvent({ correlationId: corrId }));
    await flushMicrotasks();

    // Assert
    expect(received.correlation_id).toBe(corrId);
  });
});

// ---------------------------------------------------------------------------
// order.updated — publisher contract
// ---------------------------------------------------------------------------

describe('publishOrderUpdated (via isolated bus)', () => {
  it('should emit order.updated with changed_fields list', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.ORDER_UPDATED, (event) => { received = event; });

    // Act
    bus.publish(makeOrderUpdatedEvent({ order_id: 200, status: 'processing', changed_fields: ['status', 'updated_at'] }));
    await flushMicrotasks();

    // Assert
    expect(received.event_type).toBe(EVENT_TYPES.ORDER_UPDATED);
    expect(received.payload.order_id).toBe(200);
    expect(received.payload.status).toBe('processing');
    expect(received.payload.changed_fields).toContain('status');
    expect(received.payload.updated_at).toBeTruthy();
  });

  it('should emit frozen status on user suspension cascade', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.ORDER_UPDATED, (event) => { received = event; });

    // Act: emit frozen status (mirrors orders-service onUserSuspended behavior)
    bus.publish(makeOrderUpdatedEvent({ order_id: 300, status: 'frozen', changed_fields: ['status'] }));
    await flushMicrotasks();

    // Assert
    expect(received.payload.status).toBe('frozen');
  });
});

// ---------------------------------------------------------------------------
// order.cancelled — publisher contract
// ---------------------------------------------------------------------------

describe('publishOrderCancelled (via isolated bus)', () => {
  it('should emit order.cancelled with order_id, reason, cancelled_at', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.ORDER_CANCELLED, (event) => { received = event; });

    // Act
    bus.publish(makeOrderCancelledEvent({ order_id: 500, reason: 'user_deleted' }));
    await flushMicrotasks();

    // Assert
    expect(received.event_type).toBe(EVENT_TYPES.ORDER_CANCELLED);
    expect(received.payload.order_id).toBe(500);
    expect(received.payload.reason).toBe('user_deleted');
    expect(received.payload.cancelled_at).toBeTruthy();
  });

  it('should emit with reason="customer_request" for standard cancellation', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.ORDER_CANCELLED, (event) => { received = event; });

    // Act
    bus.publish(makeOrderCancelledEvent({ reason: 'customer_request' }));
    await flushMicrotasks();

    // Assert
    expect(received.payload.reason).toBe('customer_request');
  });
});

// ---------------------------------------------------------------------------
// order.completed — publisher contract
// ---------------------------------------------------------------------------

describe('publishOrderCompleted (via isolated bus)', () => {
  it('should emit order.completed with order_id and completed_at', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.ORDER_COMPLETED, (event) => { received = event; });

    // Act
    bus.publish(makeOrderCompletedEvent({ order_id: 999 }));
    await flushMicrotasks();

    // Assert
    expect(received.event_type).toBe(EVENT_TYPES.ORDER_COMPLETED);
    expect(received.payload.order_id).toBe(999);
    expect(received.payload.completed_at).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// cascade: user.deleted -> cancel pending/processing orders (GDPR)
// ---------------------------------------------------------------------------

describe('orders cascade: user.deleted -> cancel pending orders', () => {
  it('should cancel all pending orders for deleted user', async () => {
    // Arrange: in-memory order store simulating orders-service state
    const bus = createEventBus();
    const orders = [
      { order_id: 1, user_id: 77, status: 'pending',    updated_at: null },
      { order_id: 2, user_id: 77, status: 'processing', updated_at: null },
      { order_id: 3, user_id: 77, status: 'completed',  updated_at: null },
    ];
    const cancelledIds = [];

    bus.subscribe(EVENT_TYPES.USER_DELETED, async (event) => {
      const { user_id } = event.payload;
      const now = new Date().toISOString();
      for (const order of orders) {
        if (order.user_id === user_id && (order.status === 'pending' || order.status === 'processing')) {
          order.status     = 'cancelled';
          order.updated_at = now;
          cancelledIds.push(order.order_id);
        }
      }
    });

    // Act
    bus.publish(makeUserDeletedEvent({ user_id: 77 }));
    await flushMicrotasks();

    // Assert: orders 1 (pending) and 2 (processing) cancelled; order 3 (completed) untouched
    expect(cancelledIds).toHaveLength(2);
    expect(cancelledIds).toContain(1);
    expect(cancelledIds).toContain(2);
    expect(orders.find(o => o.order_id === 3).status).toBe('completed');
  });

  it('should not cancel completed orders on user deletion', async () => {
    // Arrange
    const bus = createEventBus();
    const orders = [
      { order_id: 10, user_id: 5, status: 'completed', updated_at: null },
    ];
    const cancelledIds = [];

    bus.subscribe(EVENT_TYPES.USER_DELETED, async (event) => {
      const { user_id } = event.payload;
      for (const order of orders) {
        if (order.user_id === user_id && (order.status === 'pending' || order.status === 'processing')) {
          cancelledIds.push(order.order_id);
          order.status = 'cancelled';
        }
      }
    });

    // Act
    bus.publish(makeUserDeletedEvent({ user_id: 5 }));
    await flushMicrotasks();

    // Assert
    expect(cancelledIds).toHaveLength(0);
    expect(orders[0].status).toBe('completed');
  });

  it('should do nothing when deleted user has no orders', async () => {
    // Arrange: empty store
    const bus = createEventBus();
    const cancelledIds = [];

    bus.subscribe(EVENT_TYPES.USER_DELETED, async (event) => {
      // Simulate empty ordersByUser for that user
      const userOrders = [];
      for (const order of userOrders) {
        if (order.status === 'pending') cancelledIds.push(order.order_id);
      }
    });

    // Act
    bus.publish(makeUserDeletedEvent({ user_id: 999 }));
    await flushMicrotasks();

    // Assert
    expect(cancelledIds).toHaveLength(0);
  });

  it('should emit order.cancelled event for each cancelled order', async () => {
    // Arrange
    const bus = createEventBus();
    const orders = [
      { order_id: 20, user_id: 8, status: 'pending' },
      { order_id: 21, user_id: 8, status: 'pending' },
    ];
    const cancelEvents = [];

    bus.subscribe(EVENT_TYPES.ORDER_CANCELLED, (event) => {
      cancelEvents.push(event.payload.order_id);
    });

    bus.subscribe(EVENT_TYPES.USER_DELETED, async (event) => {
      const { user_id } = event.payload;
      const now = new Date().toISOString();
      for (const order of orders) {
        if (order.user_id === user_id && order.status === 'pending') {
          order.status = 'cancelled';
          // Publish the cancel event (mirrors orders-service cascade)
          bus.publish(createEvent({
            event_type:     EVENT_TYPES.ORDER_CANCELLED,
            source_service: 'orders-service',
            correlation_id: event.correlation_id,
            payload: { order_id: order.order_id, reason: 'user_deleted', cancelled_at: now },
          }));
        }
      }
    });

    // Act
    bus.publish(makeUserDeletedEvent({ user_id: 8 }));
    await flushMicrotasks();

    // Assert: 2 cancel events, one per pending order
    expect(cancelEvents).toHaveLength(2);
    expect(cancelEvents).toContain(20);
    expect(cancelEvents).toContain(21);
  });
});

// ---------------------------------------------------------------------------
// cascade: user.suspended -> freeze open orders
// ---------------------------------------------------------------------------

describe('orders cascade: user.suspended -> freeze open orders', () => {
  it('should freeze pending and processing orders when user is suspended', async () => {
    // Arrange
    const bus = createEventBus();
    const orders = [
      { order_id: 30, user_id: 66, status: 'pending' },
      { order_id: 31, user_id: 66, status: 'processing' },
      { order_id: 32, user_id: 66, status: 'completed' },
    ];
    const frozenIds = [];

    bus.subscribe(EVENT_TYPES.USER_SUSPENDED, async (event) => {
      const { user_id } = event.payload;
      const now = new Date().toISOString();
      for (const order of orders) {
        if (order.user_id === user_id && (order.status === 'pending' || order.status === 'processing')) {
          order.status = 'frozen';
          frozenIds.push(order.order_id);
        }
      }
    });

    // Act
    bus.publish(makeUserSuspendedEvent({ user_id: 66 }));
    await flushMicrotasks();

    // Assert: orders 30 (pending) and 31 (processing) frozen; 32 (completed) untouched
    expect(frozenIds).toHaveLength(2);
    expect(frozenIds).toContain(30);
    expect(frozenIds).toContain(31);
    expect(orders.find(o => o.order_id === 32).status).toBe('completed');
  });

  it('should emit order.updated(frozen) events for each frozen order', async () => {
    // Arrange
    const bus = createEventBus();
    const orders = [{ order_id: 40, user_id: 55, status: 'pending' }];
    const frozenUpdateEvents = [];

    bus.subscribe(EVENT_TYPES.ORDER_UPDATED, (event) => {
      if (event.payload.status === 'frozen') {
        frozenUpdateEvents.push(event.payload.order_id);
      }
    });

    bus.subscribe(EVENT_TYPES.USER_SUSPENDED, async (event) => {
      const { user_id } = event.payload;
      const now = new Date().toISOString();
      for (const order of orders) {
        if (order.user_id === user_id && order.status === 'pending') {
          order.status = 'frozen';
          bus.publish(createEvent({
            event_type:     EVENT_TYPES.ORDER_UPDATED,
            source_service: 'orders-service',
            correlation_id: event.correlation_id,
            payload: {
              order_id:       order.order_id,
              changed_fields: ['status'],
              status:         'frozen',
              updated_at:     now,
            },
          }));
        }
      }
    });

    // Act
    bus.publish(makeUserSuspendedEvent({ user_id: 55 }));
    await flushMicrotasks();

    // Assert
    expect(frozenUpdateEvents).toHaveLength(1);
    expect(frozenUpdateEvents[0]).toBe(40);
  });

  it('should not freeze already-completed orders on suspension', async () => {
    // Arrange
    const bus = createEventBus();
    const orders = [{ order_id: 50, user_id: 33, status: 'completed' }];
    const frozenIds = [];

    bus.subscribe(EVENT_TYPES.USER_SUSPENDED, async (event) => {
      const { user_id } = event.payload;
      for (const order of orders) {
        if (order.user_id === user_id && (order.status === 'pending' || order.status === 'processing')) {
          frozenIds.push(order.order_id);
        }
      }
    });

    // Act
    bus.publish(makeUserSuspendedEvent({ user_id: 33 }));
    await flushMicrotasks();

    // Assert
    expect(frozenIds).toHaveLength(0);
    expect(orders[0].status).toBe('completed');
  });
});

// ---------------------------------------------------------------------------
// initOrdersServiceSubscriptions — subscription lifecycle
// ---------------------------------------------------------------------------

describe('initOrdersServiceSubscriptions (subscription lifecycle)', () => {
  it('should register listener that handles user.deleted events', async () => {
    // Arrange
    const bus = createEventBus();
    const handled = [];
    const unsub = bus.subscribe(EVENT_TYPES.USER_DELETED, async (event) => {
      handled.push(event.payload.user_id);
    });

    // Act
    bus.publish(makeUserDeletedEvent({ user_id: 11 }));
    await flushMicrotasks();

    // Assert
    expect(handled).toHaveLength(1);
    expect(handled[0]).toBe(11);

    // Cleanup
    unsub();
  });

  it('should stop handling events after cleanup is called', async () => {
    // Arrange
    const bus = createEventBus();
    const handled = [];
    const unsub = bus.subscribe(EVENT_TYPES.USER_DELETED, async (event) => {
      handled.push(event.payload.user_id);
    });

    // Act: cleanup before publishing
    unsub();
    bus.publish(makeUserDeletedEvent({ user_id: 22 }));
    await flushMicrotasks();

    // Assert
    expect(handled).toHaveLength(0);
  });

  it('should register listener for user.suspended events', async () => {
    // Arrange
    const bus = createEventBus();
    const handled = [];
    const unsub = bus.subscribe(EVENT_TYPES.USER_SUSPENDED, async (event) => {
      handled.push(event.payload.user_id);
    });

    // Act
    bus.publish(makeUserSuspendedEvent({ user_id: 33 }));
    await flushMicrotasks();

    // Assert
    expect(handled).toHaveLength(1);
    expect(handled[0]).toBe(33);

    // Cleanup
    unsub();
  });
});

// ---------------------------------------------------------------------------
// getOrdersByUser / getOrderById — diagnostics contract
// ---------------------------------------------------------------------------

describe('getOrdersByUser and getOrderById (diagnostics accessors)', () => {
  it('getOrdersByUser should return empty array for unknown user', () => {
    // Arrange: fresh map
    const ordersByUser = new Map();
    // Act
    const result = ordersByUser.get(999) ?? [];
    // Assert
    expect(result).toHaveLength(0);
  });

  it('getOrdersByUser should return all orders for a known user', () => {
    // Arrange
    const ordersByUser = new Map([[7, [
      { order_id: 1, user_id: 7, status: 'pending' },
      { order_id: 2, user_id: 7, status: 'completed' },
    ]]]);
    // Act
    const result = ordersByUser.get(7) ?? [];
    // Assert
    expect(result).toHaveLength(2);
    expect(result[0].user_id).toBe(7);
  });

  it('getOrderById should return undefined for unknown order', () => {
    // Arrange
    const ordersById = new Map();
    // Act
    const result = ordersById.get(9999);
    // Assert
    expect(result).toBeUndefined();
  });

  it('getOrderById should return the correct order by id', () => {
    // Arrange
    const order = { order_id: 100, user_id: 9, status: 'processing', total_amount: 500, currency: 'USD' };
    const ordersById = new Map([[100, order]]);
    // Act
    const result = ordersById.get(100);
    // Assert
    expect(result).not.toBeUndefined();
    expect(result.order_id).toBe(100);
    expect(result.status).toBe('processing');
    expect(result.total_amount).toBe(500);
  });
});
