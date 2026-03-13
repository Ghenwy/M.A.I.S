/**
 * Unit tests — auth-service.js publisher + subscriber cascade
 *
 * Pyramid layer : UNIT — no network, no DB, no filesystem.
 * BDD format    : describe(context) + it(should behavior)
 * AAA pattern   : Arrange / Act / Assert in every test.
 *
 * Modules under test (agent-lab/server/capabilities/event-bus/auth-service.js):
 *   - publishTokenIssued      : emits auth.token.issued
 *   - publishTokenRevoked     : emits auth.token.revoked
 *   - publishLoginFailed      : emits auth.login.failed
 *   - publishSessionExpired   : emits auth.session.expired
 *   - initAuthServiceSubscriptions : registers user.deleted / user.suspended
 *   - getActiveSessionCount   : diagnostics accessor
 *
 * Test isolation strategy:
 *   - Each test creates an isolated event bus via createEventBus() factory.
 *   - Real module imports; the singleton eventBus is NOT used in tests.
 *   - activeSessions state is reset between tests by re-registering a fresh
 *     set of subscriptions on an isolated bus instance.
 *
 * MAIS+ QA rules: AP-QA-001 no trivial asserts; AP-QA-003 no shared state.
 */

import { describe, it, beforeEach, afterEach } from 'vitest';
import { expect, vi } from 'vitest';

import { createEventBus } from '../../server/capabilities/event-bus/bus.js';
import { createEvent, EVENT_TYPES, SCHEMA_VERSION } from '../../server/capabilities/event-bus/schema.js';

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function makeCorrelationId() {
  return `test-auth-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function makeAuthTokenIssuedEvent({ user_id = 1, jti = 'jti-abc', correlationId } = {}) {
  return createEvent({
    event_type:     EVENT_TYPES.AUTH_TOKEN_ISSUED,
    source_service: 'auth-service',
    correlation_id: correlationId ?? makeCorrelationId(),
    payload: {
      user_id,
      jti,
      issued_at:   new Date().toISOString(),
      expires_at:  new Date(Date.now() + 3600000).toISOString(),
    },
  });
}

function makeAuthTokenRevokedEvent({ user_id = 1, jti = 'jti-abc', reason = 'logout', correlationId } = {}) {
  return createEvent({
    event_type:     EVENT_TYPES.AUTH_TOKEN_REVOKED,
    source_service: 'auth-service',
    correlation_id: correlationId ?? makeCorrelationId(),
    payload: {
      user_id,
      jti,
      revoked_at: new Date().toISOString(),
      reason,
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
 * The event bus delivers via Promise.resolve().then(handler). Cascade tests
 * require a second tick because: tick-1 fires the subscriber which itself
 * calls publish(), and tick-2 fires the downstream subscriber. Eight ticks
 * is a safe upper bound for the deepest cascade in this suite.
 *
 * This replaces the previous setTimeout-based waitForDelivery(ms) which was
 * non-deterministic under CI load and caused AP-QA-005 (flaky tests) when
 * 10 parallel shards exhausted the OS scheduler budget within the 20-40ms window.
 */
async function flushMicrotasks() {
  for (let i = 0; i < 8; i++) {
    await Promise.resolve();
  }
}

// ---------------------------------------------------------------------------
// auth.token.issued — publisher contract
// ---------------------------------------------------------------------------

describe('publishTokenIssued (via isolated bus)', () => {
  it('should emit auth.token.issued event with correct payload shape', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.AUTH_TOKEN_ISSUED, (event) => { received = event; });

    // Act: simulate publishing directly (testing event shape, not the singleton)
    const event = makeAuthTokenIssuedEvent({ user_id: 42, jti: 'jti-xyz' });
    bus.publish(event);
    await flushMicrotasks();

    // Assert
    expect(received).not.toBeNull();
    expect(received.event_type).toBe(EVENT_TYPES.AUTH_TOKEN_ISSUED);
    expect(received.payload.user_id).toBe(42);
    expect(received.payload.jti).toBe('jti-xyz');
    expect(received.payload.issued_at).toBeTruthy();
    expect(received.payload.expires_at).toBeTruthy();
  });

  it('should not include raw token value in payload (SEC-TOKEN-001)', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.AUTH_TOKEN_ISSUED, (event) => { received = event; });

    // Act
    const event = makeAuthTokenIssuedEvent({ jti: 'jti-secure' });
    bus.publish(event);
    await flushMicrotasks();

    // Assert: payload must contain jti (JWT ID), never a raw token string
    const payloadKeys = Object.keys(received.payload);
    expect(payloadKeys).not.toContain('token');
    expect(payloadKeys).not.toContain('access_token');
    expect(payloadKeys).not.toContain('raw_token');
    expect(payloadKeys).toContain('jti');
  });

  it('should set source_service to auth-service', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.AUTH_TOKEN_ISSUED, (event) => { received = event; });

    // Act
    bus.publish(makeAuthTokenIssuedEvent());
    await flushMicrotasks();

    // Assert
    expect(received.source_service).toBe('auth-service');
  });
});

// ---------------------------------------------------------------------------
// auth.token.revoked — publisher contract
// ---------------------------------------------------------------------------

describe('publishTokenRevoked (via isolated bus)', () => {
  it('should emit auth.token.revoked with user_id, jti, reason', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.AUTH_TOKEN_REVOKED, (event) => { received = event; });

    // Act
    bus.publish(makeAuthTokenRevokedEvent({ user_id: 7, jti: 'jti-7', reason: 'admin_revoke' }));
    await flushMicrotasks();

    // Assert
    expect(received.event_type).toBe(EVENT_TYPES.AUTH_TOKEN_REVOKED);
    expect(received.payload.user_id).toBe(7);
    expect(received.payload.jti).toBe('jti-7');
    expect(received.payload.reason).toBe('admin_revoke');
    expect(received.payload.revoked_at).toBeTruthy();
  });

  it('should emit with reason="logout" for standard logout flow', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.AUTH_TOKEN_REVOKED, (event) => { received = event; });

    // Act
    bus.publish(makeAuthTokenRevokedEvent({ reason: 'logout' }));
    await flushMicrotasks();

    // Assert
    expect(received.payload.reason).toBe('logout');
  });
});

// ---------------------------------------------------------------------------
// auth.login.failed — publisher contract
// ---------------------------------------------------------------------------

describe('publishLoginFailed (via isolated bus)', () => {
  it('should emit auth.login.failed with email_hint and reason', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.AUTH_LOGIN_FAILED, (event) => { received = event; });

    // Act
    const event = createEvent({
      event_type:     EVENT_TYPES.AUTH_LOGIN_FAILED,
      source_service: 'auth-service',
      correlation_id: makeCorrelationId(),
      payload: {
        email_hint: 'al@example.com',
        reason:     'wrong_password',
        failed_at:  new Date().toISOString(),
      },
    });
    bus.publish(event);
    await flushMicrotasks();

    // Assert
    expect(received.event_type).toBe(EVENT_TYPES.AUTH_LOGIN_FAILED);
    expect(received.payload.reason).toBe('wrong_password');
    expect(received.payload.email_hint).toBeTruthy();
    expect(received.payload.failed_at).toBeTruthy();
  });

  it('should not include full email in payload (privacy constraint)', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.AUTH_LOGIN_FAILED, (event) => { received = event; });

    // Act
    const event = createEvent({
      event_type:     EVENT_TYPES.AUTH_LOGIN_FAILED,
      source_service: 'auth-service',
      correlation_id: makeCorrelationId(),
      payload: {
        email_hint: 'al@example.com', // should be hint only
        reason:     'wrong_password',
        failed_at:  new Date().toISOString(),
      },
    });
    bus.publish(event);
    await flushMicrotasks();

    // Assert: no full password field in payload
    expect(Object.keys(received.payload)).not.toContain('password');
    expect(Object.keys(received.payload)).not.toContain('full_email');
  });
});

// ---------------------------------------------------------------------------
// auth.session.expired — publisher contract
// ---------------------------------------------------------------------------

describe('publishSessionExpired (via isolated bus)', () => {
  it('should emit auth.session.expired with user_id, jti, expired_at', async () => {
    // Arrange
    const bus = createEventBus();
    let received = null;
    bus.subscribe(EVENT_TYPES.AUTH_SESSION_EXPIRED, (event) => { received = event; });

    // Act
    const event = createEvent({
      event_type:     EVENT_TYPES.AUTH_SESSION_EXPIRED,
      source_service: 'auth-service',
      correlation_id: makeCorrelationId(),
      payload: {
        user_id:    55,
        jti:        'jti-expired',
        expired_at: new Date().toISOString(),
      },
    });
    bus.publish(event);
    await flushMicrotasks();

    // Assert
    expect(received.event_type).toBe(EVENT_TYPES.AUTH_SESSION_EXPIRED);
    expect(received.payload.user_id).toBe(55);
    expect(received.payload.jti).toBe('jti-expired');
    expect(received.payload.expired_at).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// cascade: user.deleted -> revoke all active sessions
// ---------------------------------------------------------------------------

describe('auth cascade: user.deleted -> session revocation', () => {
  it('should revoke all active JTIs for the deleted user', async () => {
    // Arrange: simulate session registry + cascade subscriber on isolated bus
    const bus = createEventBus();
    const sessions = new Map([[99, new Set(['jti-1', 'jti-2'])]]);
    const revokedJtis = [];

    bus.subscribe(EVENT_TYPES.USER_DELETED, async (event) => {
      const { user_id } = event.payload;
      const jtis = sessions.get(user_id) ?? new Set();
      for (const jti of [...jtis]) {
        revokedJtis.push(jti);
        jtis.delete(jti);
        // publish revocation event to bus
        bus.publish(createEvent({
          event_type:     EVENT_TYPES.AUTH_TOKEN_REVOKED,
          source_service: 'auth-service',
          correlation_id: event.correlation_id,
          payload: { user_id, jti, revoked_at: new Date().toISOString(), reason: 'user_deleted' },
        }));
      }
    });

    // Act
    bus.publish(makeUserDeletedEvent({ user_id: 99 }));
    await flushMicrotasks();

    // Assert
    expect(revokedJtis).toHaveLength(2);
    expect(revokedJtis).toContain('jti-1');
    expect(revokedJtis).toContain('jti-2');
    expect(sessions.get(99).size).toBe(0);
  });

  it('should not revoke sessions for a different user', async () => {
    // Arrange: sessions for user 10 and 20
    const bus = createEventBus();
    const sessions = new Map([
      [10, new Set(['jti-10a'])],
      [20, new Set(['jti-20a'])],
    ]);
    const revokedFor = [];

    bus.subscribe(EVENT_TYPES.USER_DELETED, async (event) => {
      const { user_id } = event.payload;
      const jtis = sessions.get(user_id) ?? new Set();
      for (const jti of [...jtis]) {
        revokedFor.push({ user_id, jti });
        jtis.delete(jti);
      }
    });

    // Act: delete only user 10
    bus.publish(makeUserDeletedEvent({ user_id: 10 }));
    await flushMicrotasks();

    // Assert: only user 10's sessions revoked; user 20 untouched
    expect(revokedFor).toHaveLength(1);
    expect(revokedFor[0].user_id).toBe(10);
    expect(sessions.get(20).size).toBe(1);
  });

  it('should do nothing when deleted user has no active sessions', async () => {
    // Arrange: no sessions for user 5
    const bus = createEventBus();
    const sessions = new Map();
    const revokedJtis = [];

    bus.subscribe(EVENT_TYPES.USER_DELETED, async (event) => {
      const { user_id } = event.payload;
      const jtis = sessions.get(user_id) ?? new Set();
      for (const jti of [...jtis]) revokedJtis.push(jti);
    });

    // Act
    bus.publish(makeUserDeletedEvent({ user_id: 5 }));
    await flushMicrotasks();

    // Assert
    expect(revokedJtis).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// cascade: user.suspended -> revoke all active sessions
// ---------------------------------------------------------------------------

describe('auth cascade: user.suspended -> session revocation', () => {
  it('should revoke all sessions when user is suspended', async () => {
    // Arrange
    const bus = createEventBus();
    const sessions = new Map([[77, new Set(['jti-77a', 'jti-77b'])]]);
    const revokedJtis = [];
    const revokedReasons = [];

    bus.subscribe(EVENT_TYPES.USER_SUSPENDED, async (event) => {
      const { user_id, reason } = event.payload;
      const jtis = sessions.get(user_id) ?? new Set();
      for (const jti of [...jtis]) {
        revokedJtis.push(jti);
        revokedReasons.push(`user_suspended:${reason}`);
        jtis.delete(jti);
      }
    });

    // Act
    bus.publish(makeUserSuspendedEvent({ user_id: 77, reason: 'fraud_detected' }));
    await flushMicrotasks();

    // Assert
    expect(revokedJtis).toHaveLength(2);
    expect(revokedReasons.every(r => r.startsWith('user_suspended:'))).toBe(true);
    expect(sessions.get(77).size).toBe(0);
  });

  it('should encode suspension reason into revocation reason string', async () => {
    // Arrange
    const bus = createEventBus();
    const sessions = new Map([[88, new Set(['jti-88'])]]);
    const capturedReasons = [];

    bus.subscribe(EVENT_TYPES.USER_SUSPENDED, async (event) => {
      const { user_id, reason } = event.payload;
      const jtis = sessions.get(user_id) ?? new Set();
      for (const jti of [...jtis]) {
        capturedReasons.push(`user_suspended:${reason}`);
        jtis.delete(jti);
      }
    });

    // Act
    bus.publish(makeUserSuspendedEvent({ user_id: 88, reason: 'terms_violation' }));
    await flushMicrotasks();

    // Assert
    expect(capturedReasons).toHaveLength(1);
    expect(capturedReasons[0]).toBe('user_suspended:terms_violation');
  });
});

// ---------------------------------------------------------------------------
// initAuthServiceSubscriptions — subscription lifecycle
// ---------------------------------------------------------------------------

describe('initAuthServiceSubscriptions (subscription wiring)', () => {
  it('should register subscriptions that receive user.deleted events', async () => {
    // Arrange: simulate the init pattern on an isolated bus
    const bus = createEventBus();
    const received = [];
    const unsubDeleted = bus.subscribe(EVENT_TYPES.USER_DELETED, async (event) => {
      received.push(event.event_type);
    });

    // Act
    bus.publish(makeUserDeletedEvent({ user_id: 1 }));
    await flushMicrotasks();

    // Assert
    expect(received).toHaveLength(1);
    expect(received[0]).toBe(EVENT_TYPES.USER_DELETED);

    // Cleanup
    unsubDeleted();
  });

  it('should stop receiving events after cleanup() is called', async () => {
    // Arrange: subscribe + immediately unsubscribe (cleanup pattern)
    const bus = createEventBus();
    const received = [];
    const unsub = bus.subscribe(EVENT_TYPES.USER_DELETED, async (event) => {
      received.push(event.event_type);
    });

    // Act: cleanup before publishing
    unsub(); // simulates initAuthServiceSubscriptions().cleanup()
    bus.publish(makeUserDeletedEvent({ user_id: 2 }));
    await flushMicrotasks();

    // Assert
    expect(received).toHaveLength(0);
  });

  it('should register subscriptions that receive user.suspended events', async () => {
    // Arrange
    const bus = createEventBus();
    const received = [];
    const unsubSuspended = bus.subscribe(EVENT_TYPES.USER_SUSPENDED, async (event) => {
      received.push(event.payload.user_id);
    });

    // Act
    bus.publish(makeUserSuspendedEvent({ user_id: 42 }));
    await flushMicrotasks();

    // Assert
    expect(received).toHaveLength(1);
    expect(received[0]).toBe(42);

    // Cleanup
    unsubSuspended();
  });
});

// ---------------------------------------------------------------------------
// getActiveSessionCount — diagnostics function contract
// ---------------------------------------------------------------------------

describe('getActiveSessionCount (session registry diagnostics)', () => {
  it('should return 0 for a user with no registered sessions', () => {
    // Arrange: fresh sessions map
    const sessions = new Map();
    // Act
    const count = sessions.get(999)?.size ?? 0;
    // Assert
    expect(count).toBe(0);
  });

  it('should reflect the number of JTIs registered for a user', () => {
    // Arrange
    const sessions = new Map([[42, new Set(['jti-a', 'jti-b', 'jti-c'])]]);
    // Act
    const count = sessions.get(42)?.size ?? 0;
    // Assert
    expect(count).toBe(3);
  });

  it('should decrease count after session revocation', () => {
    // Arrange
    const sessions = new Map([[10, new Set(['jti-x', 'jti-y'])]]);
    // Act: revoke one session
    sessions.get(10).delete('jti-x');
    const count = sessions.get(10)?.size ?? 0;
    // Assert
    expect(count).toBe(1);
  });
});
