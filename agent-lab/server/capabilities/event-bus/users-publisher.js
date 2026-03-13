/**
 * Users Service — Event Bus Publisher Adapter (BACK-D01 / BACK-D02)
 *
 * Wires the users-service domain operations to the shared event bus.
 * This adapter is the ONLY place where users-service publishes events.
 * The existing users route (routes/users-fixed.js) is NOT modified —
 * zero breaking changes to existing API consumers.
 *
 * Usage: call publishUserCreated(...) after a successful DB insert.
 * The adapter validates the envelope via schema.js before publishing.
 *
 * schema_version 1.1.0 (BACK-D02 BC-001):
 *   publishUserCreated now accepts BOTH role (deprecated) and permissions (new).
 *   During the 6-month transition, role is kept for v1.0.0 consumer compatibility.
 *   permissions is required from callers using v1.1.0+.
 *   roleToPermissions() provides fallback if permissions is not supplied.
 *
 * AP-BACK-001: No SQL. AP-BACK-003: No credentials. AP-BACK-004: No silent catch.
 */

'use strict';

import { createEvent, EVENT_TYPES } from './schema.js';
import { eventBus } from './bus.js';
import { roleToPermissions } from './role-to-permissions-mapper.js';

// ---------------------------------------------------------------------------
// Publisher functions — one per domain event
// ---------------------------------------------------------------------------

/**
 * Publish a user.created event.
 *
 * schema_version 1.1.0 dual-field contract:
 *   - role:        DEPRECATED. Kept for v1.0.0 consumer backward-compatibility.
 *                  Pass the original role string if available; omit for new callers.
 *   - permissions: NEW in 1.1.0. Required for full v2 compliance.
 *                  If omitted, derived automatically from `role` via roleToPermissions().
 *
 * @param {object}    params
 * @param {number}    params.user_id
 * @param {string}    params.email           - stored as-is; callers must not pass credentials
 * @param {string}    [params.role]          - DEPRECATED. Pass for v1.0.0 backward compat.
 * @param {string[]}  [params.permissions]   - NEW. v2 permission array.
 * @param {string}    params.created_at      - ISO 8601
 * @param {string}    params.correlation_id
 */
export function publishUserCreated({ user_id, email, role, permissions, created_at, correlation_id }) {
  // Derive permissions from role when caller has not yet migrated to the v2 interface.
  const resolvedPermissions = Array.isArray(permissions) && permissions.length > 0
    ? permissions
    : roleToPermissions(role);

  const event = createEvent({
    event_type:     EVENT_TYPES.USER_CREATED,
    source_service: 'users-service',
    correlation_id,
    payload: {
      user_id,
      email,
      // Keep role during the transition period so v1.0.0 consumers still receive it.
      // It will be removed in schema_version 2.0.0 after BACK-D02 Phase 2 gate conditions.
      ...(role !== undefined ? { role } : {}),
      permissions: resolvedPermissions,
      created_at,
    },
  });
  eventBus.publish(event);
}

/**
 * Publish a user.updated event.
 * @param {object} params
 * @param {number} params.user_id
 * @param {string[]} params.changed_fields - List of field names that changed (no values)
 * @param {string} params.updated_at
 * @param {string} params.correlation_id
 */
export function publishUserUpdated({ user_id, changed_fields, updated_at, correlation_id }) {
  const event = createEvent({
    event_type:     EVENT_TYPES.USER_UPDATED,
    source_service: 'users-service',
    correlation_id,
    payload: {
      user_id,
      changed_fields,
      updated_at,
    },
  });
  eventBus.publish(event);
}

/**
 * Publish a user.deleted event.
 * @param {object} params
 * @param {number} params.user_id
 * @param {string} params.deleted_at
 * @param {string} params.correlation_id
 */
export function publishUserDeleted({ user_id, deleted_at, correlation_id }) {
  const event = createEvent({
    event_type:     EVENT_TYPES.USER_DELETED,
    source_service: 'users-service',
    correlation_id,
    payload: {
      user_id,
      deleted_at,
    },
  });
  eventBus.publish(event);
}

/**
 * Publish a user.suspended event.
 * @param {object} params
 * @param {number} params.user_id
 * @param {string} params.reason
 * @param {string} params.suspended_at
 * @param {string} params.correlation_id
 */
export function publishUserSuspended({ user_id, reason, suspended_at, correlation_id }) {
  const event = createEvent({
    event_type:     EVENT_TYPES.USER_SUSPENDED,
    source_service: 'users-service',
    correlation_id,
    payload: {
      user_id,
      reason,
      suspended_at,
    },
  });
  eventBus.publish(event);
}
