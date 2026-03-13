/**
 * Event Bus Schema Contract — MAIS+ BACK-D01
 *
 * Canonical event envelope shared by all services (users, auth, orders).
 * No service may publish an event that does not conform to this schema.
 *
 * Versioning: schema version is embedded in every event (schema_version field).
 * Consumers accept events within the range [SCHEMA_VERSION_MIN, SCHEMA_VERSION].
 *
 * Version history:
 *   1.0.0 — initial release (user.role string in UserCreatedPayload)
 *   1.1.0 — additive: user.permissions array added, user.role deprecated
 *            (BACK-D02 / BC-001: role -> permissions migration, Phase 1)
 *            Phase 2 (2.0.0, role removed) blocked until 2026-09-12 + gate conditions.
 *
 * AP-BACK-001: No SQL. AP-BACK-003: No credentials.
 * AP-BACK-004: No silent catch.
 */

'use strict';

// ---------------------------------------------------------------------------
// Schema version (bump on additive fields is allowed; major bump = breaking)
// SCHEMA_VERSION_MIN: oldest producer version this consumer still accepts.
// ---------------------------------------------------------------------------
export const SCHEMA_VERSION     = '1.1.0';
export const SCHEMA_VERSION_MIN = '1.0.0';

// ---------------------------------------------------------------------------
// Canonical event types — exhaustive list; add here before publishing
// ---------------------------------------------------------------------------
export const EVENT_TYPES = Object.freeze({
  // users-service
  USER_CREATED:    'user.created',
  USER_UPDATED:    'user.updated',
  USER_DELETED:    'user.deleted',
  USER_SUSPENDED:  'user.suspended',

  // auth-service
  AUTH_TOKEN_ISSUED:    'auth.token.issued',
  AUTH_TOKEN_REVOKED:   'auth.token.revoked',
  AUTH_LOGIN_FAILED:    'auth.login.failed',
  AUTH_SESSION_EXPIRED: 'auth.session.expired',

  // orders-service
  ORDER_CREATED:   'order.created',
  ORDER_UPDATED:   'order.updated',
  ORDER_CANCELLED: 'order.cancelled',
  ORDER_COMPLETED: 'order.completed',
});

// ---------------------------------------------------------------------------
// Payload shapes (JSDoc @typedef — runtime-validated in createEvent)
// ---------------------------------------------------------------------------

/**
 * @typedef {Object} EventEnvelope
 * @property {string} event_id         - UUID v4, unique per event
 * @property {string} event_type       - One of EVENT_TYPES values
 * @property {string} schema_version   - Semver string (SCHEMA_VERSION)
 * @property {string} source_service   - Emitting service name
 * @property {string} correlation_id   - Trace ID for cross-service correlation
 * @property {string} timestamp_utc    - ISO 8601 UTC
 * @property {Record<string, unknown>} payload - Event-specific data (see below)
 * @property {Record<string, string>}  [metadata] - Optional key-value bag
 */

/**
 * @typedef {Object} UserCreatedPayload
 * @property {number}   user_id
 * @property {string}   email
 * @property {string}   [role]        - DEPRECATED since schema_version 1.1.0.
 *                                      Kept during 6-month transition (until 2026-09-12).
 *                                      Will be removed in 2.0.0 after mais_back_master approval.
 * @property {string[]} permissions   - NEW in 1.1.0. Replaces role. Required from 1.1.0 onward.
 * @property {string}   created_at
 */

/**
 * @typedef {Object} OrderCreatedPayload
 * @property {number} order_id
 * @property {number} user_id
 * @property {number} total_amount
 * @property {string} currency
 * @property {string} created_at
 */

/**
 * @typedef {Object} AuthTokenIssuedPayload
 * @property {number} user_id
 * @property {string} jti              - JWT ID (not the token value)
 * @property {string} issued_at
 * @property {string} expires_at
 */

// ---------------------------------------------------------------------------
// Validation: required envelope fields
// ---------------------------------------------------------------------------
const REQUIRED_FIELDS = ['event_id', 'event_type', 'schema_version', 'source_service', 'correlation_id', 'timestamp_utc', 'payload'];

const VALID_EVENT_TYPES = new Set(Object.values(EVENT_TYPES));

/**
 * Converts a semver string "X.Y.Z" to a comparable integer X*10000 + Y*100 + Z.
 * Supports versions with up to 99 minor/patch segments.
 *
 * @param {string} version
 * @returns {number}
 */
function semverToInt(version) {
  const parts = String(version).split('.').map(Number);
  return (parts[0] ?? 0) * 10000 + (parts[1] ?? 0) * 100 + (parts[2] ?? 0);
}

/**
 * Returns true if `version` falls within the supported range
 * [SCHEMA_VERSION_MIN, SCHEMA_VERSION] (both inclusive).
 *
 * @param {string} version
 * @returns {boolean}
 */
export function isSchemaVersionSupported(version) {
  if (typeof version !== 'string') return false;
  const v   = semverToInt(version);
  const min = semverToInt(SCHEMA_VERSION_MIN);
  const max = semverToInt(SCHEMA_VERSION);
  return v >= min && v <= max;
}

/**
 * Validates an event envelope. Throws SchemaValidationError on any violation.
 * Accepts events with schema_version in [SCHEMA_VERSION_MIN, SCHEMA_VERSION].
 *
 * @param {unknown} raw
 * @returns {EventEnvelope}
 */
export function validateEvent(raw) {
  if (raw === null || typeof raw !== 'object') {
    throw new SchemaValidationError('Event must be a non-null object', { received: typeof raw });
  }

  const event = /** @type {Record<string, unknown>} */ (raw);

  for (const field of REQUIRED_FIELDS) {
    if (event[field] === undefined || event[field] === null || event[field] === '') {
      throw new SchemaValidationError(`Missing required field: ${field}`, { field });
    }
  }

  if (!VALID_EVENT_TYPES.has(/** @type {string} */ (event.event_type))) {
    throw new SchemaValidationError(`Unknown event_type: ${event.event_type}`, {
      event_type: event.event_type,
      valid_types: [...VALID_EVENT_TYPES],
    });
  }

  // Accept events within supported range [SCHEMA_VERSION_MIN, SCHEMA_VERSION].
  // This allows v1.0.0 producer events to be accepted during the 6-month transition.
  if (!isSchemaVersionSupported(/** @type {string} */ (event.schema_version))) {
    throw new SchemaValidationError(
      `Schema version not supported: ${event.schema_version}. Supported: ${SCHEMA_VERSION_MIN} to ${SCHEMA_VERSION}`,
      { received: event.schema_version, min: SCHEMA_VERSION_MIN, max: SCHEMA_VERSION },
    );
  }

  if (typeof event.payload !== 'object' || Array.isArray(event.payload)) {
    throw new SchemaValidationError('payload must be a non-array object', { payload: event.payload });
  }

  return /** @type {EventEnvelope} */ (event);
}

// ---------------------------------------------------------------------------
// Factory: createEvent — never call new directly
// ---------------------------------------------------------------------------

/**
 * Creates a validated event envelope.
 * @param {object} params
 * @param {string} params.event_type       - One of EVENT_TYPES
 * @param {string} params.source_service   - Emitting service name
 * @param {string} params.correlation_id
 * @param {Record<string, unknown>} params.payload
 * @param {Record<string, string>} [params.metadata]
 * @returns {EventEnvelope}
 */
export function createEvent({ event_type, source_service, correlation_id, payload, metadata }) {
  const envelope = {
    event_id:       crypto.randomUUID(),
    event_type,
    schema_version: SCHEMA_VERSION,
    source_service,
    correlation_id,
    timestamp_utc:  new Date().toISOString(),
    payload,
    ...(metadata ? { metadata } : {}),
  };

  return validateEvent(envelope);
}

// ---------------------------------------------------------------------------
// Typed error
// ---------------------------------------------------------------------------
export class SchemaValidationError extends Error {
  /** @param {string} message @param {Record<string, unknown>} [details] */
  constructor(message, details) {
    super(message);
    this.name = 'SchemaValidationError';
    this.statusCode = 422;
    this.details = details ?? {};
  }
}
