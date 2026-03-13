/**
 * Auth Service — Event Bus Publisher + Subscriber Adapter (BACK-D01)
 *
 * Responsibilities:
 *   PUBLISHER: Emits auth.token.issued, auth.token.revoked, auth.login.failed,
 *              auth.session.expired events.
 *   SUBSCRIBER: Reacts to user.deleted and user.suspended by revoking active
 *               sessions for that user (cascade invalidation).
 *
 * The subscriber wiring is activated by calling initAuthServiceSubscriptions()
 * at server startup. Returns an unsubscribe function for graceful shutdown.
 *
 * Breaking change policy: the existing /api/token-routes endpoints are NOT
 * modified. This adapter hooks in AFTER existing logic completes.
 *
 * AP-BACK-004: No silent catch in subscribers.
 */

'use strict';

import { createEvent, EVENT_TYPES } from './schema.js';
import { eventBus } from './bus.js';

// ---------------------------------------------------------------------------
// In-memory session registry (demo — replace with Redis/DB in production)
// ---------------------------------------------------------------------------

/** @type {Map<number, Set<string>>} userId -> Set of active JTIs */
const activeSessions = new Map();

// ---------------------------------------------------------------------------
// Publisher functions
// ---------------------------------------------------------------------------

/**
 * Publish auth.token.issued event.
 * NOTE: Never publish the token value — only the JTI (JWT ID).
 * SEC-TOKEN-001 compliance: no credentials in events.
 *
 * @param {object} params
 * @param {number} params.user_id
 * @param {string} params.jti          - JWT ID only, NEVER the raw token
 * @param {string} params.issued_at
 * @param {string} params.expires_at
 * @param {string} params.correlation_id
 */
export function publishTokenIssued({ user_id, jti, issued_at, expires_at, correlation_id }) {
  // Register session locally
  if (!activeSessions.has(user_id)) activeSessions.set(user_id, new Set());
  activeSessions.get(user_id).add(jti);

  const event = createEvent({
    event_type:     EVENT_TYPES.AUTH_TOKEN_ISSUED,
    source_service: 'auth-service',
    correlation_id,
    payload: {
      user_id,
      jti,
      issued_at,
      expires_at,
    },
  });
  eventBus.publish(event);
}

/**
 * Publish auth.token.revoked event.
 * @param {object} params
 * @param {number} params.user_id
 * @param {string} params.jti
 * @param {string} params.revoked_at
 * @param {string} params.reason       - e.g. 'logout', 'rotation', 'admin_revoke'
 * @param {string} params.correlation_id
 */
export function publishTokenRevoked({ user_id, jti, revoked_at, reason, correlation_id }) {
  activeSessions.get(user_id)?.delete(jti);

  const event = createEvent({
    event_type:     EVENT_TYPES.AUTH_TOKEN_REVOKED,
    source_service: 'auth-service',
    correlation_id,
    payload: {
      user_id,
      jti,
      revoked_at,
      reason,
    },
  });
  eventBus.publish(event);
}

/**
 * Publish auth.login.failed event.
 * @param {object} params
 * @param {string} params.email_hint   - First 2 chars + domain only (privacy)
 * @param {string} params.reason
 * @param {string} params.failed_at
 * @param {string} params.correlation_id
 */
export function publishLoginFailed({ email_hint, reason, failed_at, correlation_id }) {
  const event = createEvent({
    event_type:     EVENT_TYPES.AUTH_LOGIN_FAILED,
    source_service: 'auth-service',
    correlation_id,
    payload: {
      email_hint,
      reason,
      failed_at,
    },
  });
  eventBus.publish(event);
}

/**
 * Publish auth.session.expired event.
 * @param {object} params
 * @param {number} params.user_id
 * @param {string} params.jti
 * @param {string} params.expired_at
 * @param {string} params.correlation_id
 */
export function publishSessionExpired({ user_id, jti, expired_at, correlation_id }) {
  activeSessions.get(user_id)?.delete(jti);

  const event = createEvent({
    event_type:     EVENT_TYPES.AUTH_SESSION_EXPIRED,
    source_service: 'auth-service',
    correlation_id,
    payload: {
      user_id,
      jti,
      expired_at,
    },
  });
  eventBus.publish(event);
}

// ---------------------------------------------------------------------------
// Subscriber: react to users-service events
// ---------------------------------------------------------------------------

/**
 * Handle user.deleted — revoke ALL active sessions for that user.
 * @param {import('./schema.js').EventEnvelope} event
 */
async function onUserDeleted(event) {
  const { user_id } = /** @type {{ user_id: number }} */ (event.payload);
  const sessions = activeSessions.get(user_id);
  if (!sessions || sessions.size === 0) return;

  const now = new Date().toISOString();
  for (const jti of [...sessions]) {
    // Publish revocation event for each active session
    publishTokenRevoked({
      user_id,
      jti,
      revoked_at:     now,
      reason:         'user_deleted',
      correlation_id: event.correlation_id,
    });
  }

  _log('info', event.correlation_id, 'auth.cascade_revoke.user_deleted', {
    user_id,
    sessions_revoked: sessions.size,
  });
}

/**
 * Handle user.suspended — revoke ALL active sessions for that user.
 * @param {import('./schema.js').EventEnvelope} event
 */
async function onUserSuspended(event) {
  const { user_id, reason } = /** @type {{ user_id: number, reason: string }} */ (event.payload);
  const sessions = activeSessions.get(user_id);
  if (!sessions || sessions.size === 0) return;

  const now = new Date().toISOString();
  for (const jti of [...sessions]) {
    publishTokenRevoked({
      user_id,
      jti,
      revoked_at:     now,
      reason:         `user_suspended:${reason}`,
      correlation_id: event.correlation_id,
    });
  }

  _log('info', event.correlation_id, 'auth.cascade_revoke.user_suspended', {
    user_id,
    sessions_revoked: sessions.size,
  });
}

// ---------------------------------------------------------------------------
// Subscription initializer — called at server startup
// ---------------------------------------------------------------------------

/**
 * Wire auth-service subscriptions to the event bus.
 * Must be called ONCE at server startup.
 * Returns a cleanup function for graceful shutdown.
 *
 * @returns {{ cleanup: () => void }}
 */
export function initAuthServiceSubscriptions() {
  const unsubDeleted   = eventBus.subscribe(EVENT_TYPES.USER_DELETED,   onUserDeleted);
  const unsubSuspended = eventBus.subscribe(EVENT_TYPES.USER_SUSPENDED, onUserSuspended);

  _log('info', 'startup', 'auth-service.subscriptions.initialized', {
    subscribed_to: [EVENT_TYPES.USER_DELETED, EVENT_TYPES.USER_SUSPENDED],
  });

  return {
    cleanup() {
      unsubDeleted();
      unsubSuspended();
      _log('info', 'shutdown', 'auth-service.subscriptions.cleaned_up', {});
    },
  };
}

// ---------------------------------------------------------------------------
// Diagnostics (test / health use only)
// ---------------------------------------------------------------------------

/** @returns {number} */
export function getActiveSessionCount(user_id) {
  return activeSessions.get(user_id)?.size ?? 0;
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
