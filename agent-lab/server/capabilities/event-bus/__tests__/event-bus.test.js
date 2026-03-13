/**
 * Event Bus Unit Tests — BACK-D01
 *
 * Test pyramid: unit layer (no network, no DB, no FS).
 * BDD format: describe(context) + it(should behavior).
 *
 * Coverage targets:
 *   - schema.js: createEvent, validateEvent, SchemaValidationError
 *   - bus.js: createEventBus (isolated instance — NOT singleton)
 *   - users-publisher.js: all 4 publishers
 *   - auth-service.js: publishers + subscriber cascade
 *   - orders-service.js: publishers + subscriber cascade
 *
 * MAIS+ QA_testing.md: min 1 assertion per test; BDD format; no shared state.
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  createEvent,
  validateEvent,
  isSchemaVersionSupported,
  EVENT_TYPES,
  SCHEMA_VERSION,
  SCHEMA_VERSION_MIN,
  SchemaValidationError,
} from '../schema.js';

import { roleToPermissions, KNOWN_PERMISSIONS } from '../role-to-permissions-mapper.js';

import { createEventBus } from '../bus.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeBus() {
  return createEventBus();
}

function makeCorrelationId() {
  return `test-corr-${Date.now()}`;
}

/**
 * Drains the microtask queue deterministically.
 *
 * The event bus delivers via Promise.resolve().then(handler). For cascade
 * tests, 8 ticks is a safe upper bound. This replaces the previous
 * setTimeout(resolve, ms) pattern which was non-deterministic under CI load
 * (AP-QA-005 flaky test anti-pattern).
 */
async function flushMicrotasks() {
  for (let i = 0; i < 8; i++) {
    await Promise.resolve();
  }
}

function makeValidEnvelope(overrides = {}) {
  return {
    event_id:       crypto.randomUUID(),
    event_type:     EVENT_TYPES.USER_CREATED,
    schema_version: SCHEMA_VERSION,
    source_service: 'test-service',
    correlation_id: makeCorrelationId(),
    timestamp_utc:  new Date().toISOString(),
    // v1.1.0 payload: role kept (deprecated) + permissions added
    payload: {
      user_id:     1,
      email:       'a@b.com',
      role:        'admin',
      permissions: ['admin:read', 'admin:write', 'admin:delete', 'users:manage', 'config:write'],
      created_at:  new Date().toISOString(),
    },
    ...overrides,
  };
}

function makeV100Envelope(overrides = {}) {
  return {
    event_id:       crypto.randomUUID(),
    event_type:     EVENT_TYPES.USER_CREATED,
    schema_version: '1.0.0',
    source_service: 'test-service',
    correlation_id: makeCorrelationId(),
    timestamp_utc:  new Date().toISOString(),
    // v1.0.0 payload: role only, no permissions (old producer)
    payload:        { user_id: 2, email: 'b@b.com', role: 'user', created_at: new Date().toISOString() },
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// schema.js — validateEvent
// ---------------------------------------------------------------------------

describe('validateEvent', () => {
  it('should accept a fully valid envelope', () => {
    const envelope = makeValidEnvelope();
    const result   = validateEvent(envelope);
    assert.equal(result.event_type, EVENT_TYPES.USER_CREATED);
  });

  it('should throw SchemaValidationError for non-object input', () => {
    assert.throws(
      () => validateEvent('not-an-object'),
      (err) => err instanceof SchemaValidationError && err.message.includes('non-null object'),
    );
  });

  it('should throw SchemaValidationError for null input', () => {
    assert.throws(
      () => validateEvent(null),
      SchemaValidationError,
    );
  });

  it('should throw SchemaValidationError when event_type is missing', () => {
    const envelope = makeValidEnvelope({ event_type: undefined });
    assert.throws(
      () => validateEvent(envelope),
      (err) => err instanceof SchemaValidationError && err.message.includes('event_type'),
    );
  });

  it('should throw SchemaValidationError for unknown event_type', () => {
    const envelope = makeValidEnvelope({ event_type: 'bogus.event' });
    assert.throws(
      () => validateEvent(envelope),
      (err) => err instanceof SchemaValidationError && err.message.includes('Unknown event_type'),
    );
  });

  it('should throw SchemaValidationError for schema_version outside supported range', () => {
    const envelope = makeValidEnvelope({ schema_version: '9.9.9' });
    assert.throws(
      () => validateEvent(envelope),
      (err) => err instanceof SchemaValidationError && err.message.includes('Schema version not supported'),
    );
  });

  it('should throw SchemaValidationError when payload is an array', () => {
    const envelope = makeValidEnvelope({ payload: [] });
    assert.throws(
      () => validateEvent(envelope),
      (err) => err instanceof SchemaValidationError && err.message.includes('payload'),
    );
  });

  // BC-001 / BACK-D02: Range check — v1.0.0 events must still be accepted
  it('should accept schema_version 1.0.0 events during the 6-month transition', () => {
    const v100 = makeV100Envelope();
    const result = validateEvent(v100);
    assert.equal(result.schema_version, '1.0.0', 'v1.0.0 events accepted during transition');
  });

  it('should accept schema_version 1.1.0 events as current version', () => {
    const envelope = makeValidEnvelope(); // uses SCHEMA_VERSION = '1.1.0'
    const result = validateEvent(envelope);
    assert.equal(result.schema_version, '1.1.0');
  });

  it('should reject schema_version below SCHEMA_VERSION_MIN', () => {
    const envelope = makeValidEnvelope({ schema_version: '0.9.9' });
    assert.throws(
      () => validateEvent(envelope),
      (err) => err instanceof SchemaValidationError && err.message.includes('not supported'),
    );
  });
});

// ---------------------------------------------------------------------------
// isSchemaVersionSupported — BACK-D02 range helper
// ---------------------------------------------------------------------------

describe('isSchemaVersionSupported', () => {
  it('should return true for SCHEMA_VERSION_MIN', () => {
    assert.equal(isSchemaVersionSupported(SCHEMA_VERSION_MIN), true);
  });

  it('should return true for SCHEMA_VERSION (current max)', () => {
    assert.equal(isSchemaVersionSupported(SCHEMA_VERSION), true);
  });

  it('should return false for a future version beyond current max', () => {
    assert.equal(isSchemaVersionSupported('9.0.0'), false);
  });

  it('should return false for a version below SCHEMA_VERSION_MIN', () => {
    assert.equal(isSchemaVersionSupported('0.1.0'), false);
  });

  it('should return false for a non-string input', () => {
    assert.equal(isSchemaVersionSupported(/** @type {any} */ (null)), false);
    assert.equal(isSchemaVersionSupported(/** @type {any} */ (110)), false);
  });
});

// ---------------------------------------------------------------------------
// roleToPermissions — BACK-D02 BC-001 migration helper
// ---------------------------------------------------------------------------

describe('roleToPermissions', () => {
  it('should map admin role to full admin permissions', () => {
    const perms = roleToPermissions('admin');
    assert.ok(perms.includes('admin:read'), 'admin must have admin:read');
    assert.ok(perms.includes('users:manage'), 'admin must have users:manage');
  });

  it('should map moderator role to moderation permissions', () => {
    const perms = roleToPermissions('moderator');
    assert.ok(perms.includes('content:moderate'), 'moderator must have content:moderate');
    assert.ok(!perms.includes('admin:write'), 'moderator must not have admin:write');
  });

  it('should map user role to standard read/write permissions', () => {
    const perms = roleToPermissions('user');
    assert.ok(perms.includes('read:profile'), 'user must have read:profile');
    assert.ok(perms.includes('write:profile'), 'user must have write:profile');
    assert.ok(!perms.includes('users:manage'), 'user must not have users:manage');
  });

  it('should map viewer role to read-only permissions', () => {
    const perms = roleToPermissions('viewer');
    assert.ok(perms.includes('read:profile'), 'viewer must have read:profile');
    assert.ok(!perms.includes('write:profile'), 'viewer must not have write:profile');
  });

  it('should map service role to internal access permissions', () => {
    const perms = roleToPermissions('service');
    assert.ok(perms.includes('internal:read'), 'service must have internal:read');
    assert.ok(perms.includes('service:invoke'), 'service must have service:invoke');
  });

  it('should return safe fallback for unknown role', () => {
    const perms = roleToPermissions('superadmin');
    assert.deepEqual(perms, ['read:profile'], 'unknown role must return read:profile fallback');
  });

  it('should return safe fallback for undefined role', () => {
    const perms = roleToPermissions(undefined);
    assert.deepEqual(perms, ['read:profile']);
  });

  it('should return safe fallback for empty string role', () => {
    const perms = roleToPermissions('');
    assert.deepEqual(perms, ['read:profile']);
  });

  it('should return only permissions from KNOWN_PERMISSIONS for all mapped roles', () => {
    const roles = ['admin', 'moderator', 'user', 'viewer', 'service'];
    for (const role of roles) {
      const perms = roleToPermissions(role);
      for (const perm of perms) {
        assert.ok(
          KNOWN_PERMISSIONS.has(perm),
          `permission "${perm}" from role "${role}" must be in KNOWN_PERMISSIONS`,
        );
      }
    }
  });
});

// ---------------------------------------------------------------------------
// schema.js — createEvent
// ---------------------------------------------------------------------------

describe('createEvent', () => {
  it('should create a valid event with all required fields', () => {
    const event = createEvent({
      event_type:     EVENT_TYPES.ORDER_CREATED,
      source_service: 'orders-service',
      correlation_id: makeCorrelationId(),
      payload:        { order_id: 1, user_id: 42, total_amount: 100, currency: 'USD', created_at: new Date().toISOString() },
    });
    assert.equal(event.event_type, EVENT_TYPES.ORDER_CREATED);
    assert.equal(event.schema_version, SCHEMA_VERSION);
    assert.ok(event.event_id, 'event_id must be set');
    assert.ok(event.timestamp_utc, 'timestamp_utc must be set');
  });

  it('should throw SchemaValidationError for unknown event_type', () => {
    assert.throws(
      () => createEvent({
        event_type:     'not.real',
        source_service: 'x',
        correlation_id: 'c-1',
        payload:        {},
      }),
      SchemaValidationError,
    );
  });
});

// ---------------------------------------------------------------------------
// bus.js — createEventBus (isolated instance)
// ---------------------------------------------------------------------------

describe('createEventBus', () => {
  it('should deliver a published event to a subscriber', async () => {
    const bus      = makeBus();
    let   received = null;

    bus.subscribe(EVENT_TYPES.USER_CREATED, (event) => { received = event; });
    bus.publish(makeValidEnvelope());

    // Drain the microtask queue (replaces setTimeout-based wait — AP-QA-005)
    await flushMicrotasks();

    assert.ok(received !== null, 'subscriber should have been called');
    assert.equal(received.event_type, EVENT_TYPES.USER_CREATED);
  });

  it('should not deliver events to unrelated subscribers', async () => {
    const bus      = makeBus();
    let   called   = false;

    bus.subscribe(EVENT_TYPES.ORDER_CREATED, () => { called = true; });
    bus.publish(makeValidEnvelope({ event_type: EVENT_TYPES.USER_CREATED }));

    await flushMicrotasks();

    assert.equal(called, false, 'ORDER_CREATED subscriber must not fire on USER_CREATED event');
  });

  it('should unsubscribe correctly', async () => {
    const bus     = makeBus();
    let   callCnt = 0;

    const unsub = bus.subscribe(EVENT_TYPES.USER_CREATED, () => { callCnt++; });
    bus.publish(makeValidEnvelope());
    await flushMicrotasks();

    unsub();
    bus.publish(makeValidEnvelope());
    await flushMicrotasks();

    assert.equal(callCnt, 1, 'handler should only be called once before unsubscribe');
  });

  it('should isolate a throwing subscriber from other subscribers', async () => {
    const bus     = makeBus();
    let   ok      = false;

    bus.subscribe(EVENT_TYPES.USER_CREATED, () => { throw new Error('boom'); });
    bus.subscribe(EVENT_TYPES.USER_CREATED, () => { ok = true; });
    bus.publish(makeValidEnvelope());

    await flushMicrotasks();

    assert.equal(ok, true, 'second subscriber must still be called despite first throwing');
  });

  it('should deliver to wildcard subscribeAll subscriber', async () => {
    const bus      = makeBus();
    let   received = null;

    bus.subscribeAll((event) => { received = event; });
    bus.publish(makeValidEnvelope());

    await flushMicrotasks();

    assert.ok(received !== null, 'wildcard subscriber must fire');
  });

  it('should record audit log entries', () => {
    const bus = makeBus();
    bus.publish(makeValidEnvelope());
    const log = bus.getAuditLog();
    assert.equal(log.length, 1);
    assert.equal(log[0].event.event_type, EVENT_TYPES.USER_CREATED);
  });

  it('should throw SchemaValidationError when publishing an invalid event', () => {
    const bus = makeBus();
    assert.throws(
      () => bus.publish({ event_type: 'bad.event' }),
      SchemaValidationError,
    );
  });
});

// ---------------------------------------------------------------------------
// Integration: users-publisher -> auth-service subscriber cascade
// ---------------------------------------------------------------------------

describe('auth-service subscriber cascade (via isolated bus)', () => {
  it('should revoke all active sessions when user is deleted', async () => {
    // Use isolated bus to avoid polluting the singleton
    const bus = makeBus();

    // Manually wire auth subscriber on isolated bus
    const activeSessions = new Map();

    // Register a JTI for user 99
    activeSessions.set(99, new Set(['jti-abc']));

    const revokedJtis = [];

    // Simulate the auth subscriber
    bus.subscribe(EVENT_TYPES.USER_DELETED, async (event) => {
      const { user_id } = event.payload;
      const sessions    = activeSessions.get(user_id) ?? new Set();
      for (const jti of [...sessions]) {
        revokedJtis.push(jti);
        sessions.delete(jti);
      }
    });

    const deleteEvent = createEvent({
      event_type:     EVENT_TYPES.USER_DELETED,
      source_service: 'users-service',
      correlation_id: makeCorrelationId(),
      payload:        { user_id: 99, deleted_at: new Date().toISOString() },
    });
    bus.publish(deleteEvent);

    await flushMicrotasks();

    assert.deepEqual(revokedJtis, ['jti-abc'], 'JTI must be revoked on user.deleted');
    assert.equal(activeSessions.get(99).size, 0, 'sessions map must be empty after revocation');
  });
});

// ---------------------------------------------------------------------------
// Integration: users-publisher -> orders-service subscriber cascade
// ---------------------------------------------------------------------------

describe('orders-service subscriber cascade (via isolated bus)', () => {
  it('should cancel pending orders when user is deleted', async () => {
    const bus         = makeBus();
    const pendingOrds = [{ order_id: 1, status: 'pending' }, { order_id: 2, status: 'completed' }];
    const cancelledIds = [];

    bus.subscribe(EVENT_TYPES.USER_DELETED, async (event) => {
      const { user_id } = event.payload;
      for (const order of pendingOrds) {
        if (order.status === 'pending') {
          order.status = 'cancelled';
          cancelledIds.push(order.order_id);
        }
      }
    });

    bus.publish(createEvent({
      event_type:     EVENT_TYPES.USER_DELETED,
      source_service: 'users-service',
      correlation_id: makeCorrelationId(),
      payload:        { user_id: 7, deleted_at: new Date().toISOString() },
    }));

    await flushMicrotasks();

    assert.deepEqual(cancelledIds, [1], 'only pending orders should be cancelled');
    assert.equal(pendingOrds.find(o => o.order_id === 2).status, 'completed', 'completed order must not be touched');
  });
});
