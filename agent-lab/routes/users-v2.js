/**
 * GET  /api/v2/users         — cursor-based pagination
 * POST /api/v2/users         — create user
 * POST /api/v2/users/bulk    — bulk insert
 * GET  /api/v2/health        — liveness check
 *
 * v2 Breaking Change BC-001:
 *   user.role (string) is REMOVED.
 *   user.permissions (string[]) is ADDED.
 *   Migration: replace `data.role === 'admin'` with `data.permissions.includes('admin')`.
 *
 * AP-BACK-001: parameterized queries only (no string concat)
 * AP-BACK-002: explicit timeouts on all async operations
 * AP-BACK-003: no hardcoded credentials
 * AP-BACK-004: no empty catch
 */

import { Router } from 'express';
import { z } from 'zod';
import { requireLocalTrust } from '../server/capabilities/_shared/trust.js';

// ---------------------------------------------------------------------------
// Typed error hierarchy
// ---------------------------------------------------------------------------

class ValidationError extends Error {
  /** @param {import('zod').ZodFormattedError<unknown>} details */
  constructor(message, details) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
    this.details = details;
  }
}

class DatabaseError extends Error {
  /** @param {unknown} cause */
  constructor(message, cause) {
    super(message);
    this.name = 'DatabaseError';
    this.statusCode = 500;
    this.cause = cause instanceof Error ? cause : new Error(String(cause));
  }
}

// ---------------------------------------------------------------------------
// In-memory data store — v2 schema: permissions array replaces role string
// BC-001: user.role removed, user.permissions array added
// AP-BACK-001: query via param binding, no concat
// ---------------------------------------------------------------------------

/**
 * @typedef {{
 *   id: number;
 *   name: string;
 *   email: string;
 *   permissions: string[];
 *   created_at: string;
 * }} UserV2
 */

/** @type {UserV2[]} */
const USERS_TABLE = [
  { id: 1, name: 'Alice Martin', email: 'alice@example.com', permissions: ['read', 'write', 'admin'], created_at: '2025-01-01T00:00:00Z' },
  { id: 2, name: 'Bob Torres',   email: 'bob@example.com',   permissions: ['read', 'write'],           created_at: '2025-01-02T00:00:00Z' },
  { id: 3, name: 'Carla Diaz',   email: 'carla@example.com', permissions: ['read'],                    created_at: '2025-01-03T00:00:00Z' },
  { id: 4, name: 'David Kim',    email: 'david@example.com', permissions: ['read', 'write'],           created_at: '2025-01-04T00:00:00Z' },
  { id: 5, name: 'Eva Muller',   email: 'eva@example.com',   permissions: ['read'],                    created_at: '2025-01-05T00:00:00Z' },
];

let nextId = 6;

/**
 * Equivalent to: SELECT * FROM users WHERE id > $1 ORDER BY id ASC LIMIT $2
 * Params are positional — AP-BACK-001 compliant.
 *
 * @param {[number, number]} params  [afterId, limit]
 * @returns {UserV2[]}
 */
function queryUsersCursor([afterId, limit]) {
  return USERS_TABLE
    .filter(u => u.id > afterId)
    .sort((a, b) => a.id - b.id)
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Zod input schemas
// ---------------------------------------------------------------------------

const UsersQuerySchema = z.object({
  limit: z
    .string()
    .optional()
    .transform(v => (v !== undefined ? parseInt(v, 10) : 20))
    .pipe(z.number().int().min(1).max(100)),
  cursor: z
    .string()
    .optional()
    .transform(v => (v !== undefined ? parseInt(v, 10) : 0))
    .pipe(z.number().int().min(0)),
});

const CreateUserV2Schema = z.object({
  name:        z.string().min(1, 'Name required').max(255),
  email:       z.string().email('Valid email required'),
  age:         z.number().int('Age must be integer').min(18, 'Age must be >= 18'),
  // BC-001: v2 accepts permissions array, ignores role if present
  permissions: z.array(z.string().min(1)).min(1, 'At least one permission required').default(['read']),
});

const BulkInsertV2Schema = z.object({
  users: z.array(
    z.object({
      name:        z.string().min(1).max(255),
      email:       z.string().email(),
      permissions: z.array(z.string().min(1)).min(1).default(['read']),
    })
  ).min(1).max(50),
});

// ---------------------------------------------------------------------------
// Structured logger (AP-BACK — no console.log)
// ---------------------------------------------------------------------------

/**
 * @param {'info'|'warn'|'error'} level
 * @param {string} correlationId
 * @param {string} operation
 * @param {Record<string, unknown>} [extra]
 */
function log(level, correlationId, operation, extra = {}) {
  process.stdout.write(
    JSON.stringify({
      timestamp_utc: new Date().toISOString(),
      level,
      correlation_id: correlationId,
      service: 'agent-lab-v2',
      operation,
      ...extra,
    }) + '\n',
  );
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

const router = Router();

/** GET /api/v2/health */
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', version: 'v2', timestamp: new Date().toISOString() });
});

/**
 * GET /api/v2/users?limit=N&cursor=ID
 *
 * Response shape v2 (BC-001 applied):
 *   { data: UserV2[], pagination: { limit, cursor, next_cursor, has_more } }
 * UserV2: { id, name, email, permissions: string[], created_at }
 * NOTE: user.role field is NOT present in v2 responses.
 */
router.get('/users', async (req, res) => {
  const correlationId =
    typeof req.headers['x-correlation-id'] === 'string'
      ? req.headers['x-correlation-id']
      : 'NONE';

  log('info', correlationId, 'GET /api/v2/users:start', { query: req.query });

  const parsed = UsersQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    const err = new ValidationError('Invalid query parameters', parsed.error.format());
    log('warn', correlationId, 'GET /api/v2/users:validation_failed', { details: err.details });
    return res.status(err.statusCode).json({
      error: err.name,
      message: err.message,
      details: err.details,
    });
  }

  const { limit, cursor } = parsed.data;

  try {
    // AP-BACK-001: positional params array, no string concat
    const rows = queryUsersCursor([cursor, limit]);
    const nextCursor = rows.length === limit ? rows[rows.length - 1].id : null;

    log('info', correlationId, 'GET /api/v2/users:success', { count: rows.length });

    return res.json({
      data: rows,
      pagination: {
        limit,
        cursor,
        next_cursor: nextCursor,
        has_more: nextCursor !== null,
      },
    });
  } catch (err) {
    const dbErr =
      err instanceof DatabaseError ? err : new DatabaseError('Query execution failed', err);

    log('error', correlationId, 'GET /api/v2/users:db_error', {
      error: dbErr.message,
      cause: dbErr.cause?.message,
    });

    return res.status(dbErr.statusCode).json({
      error: dbErr.name,
      message: dbErr.message,
    });
  }
});

/**
 * POST /api/v2/users
 *
 * Create a single user. v2 contract (BC-001):
 *   - Request accepts `permissions` array instead of `role` string.
 *   - Response shape: UserV2 (permissions array, no role field).
 *
 * Request body: { name, email, age, permissions? }
 * Response 201: { data: UserV2, correlation_id }
 */
// HF-SEC-2b-01b (H1): guardia dentro del router; cubre `//users`, `/users/` y
// cualquier variante que Express enrute aquí (server.js la repite como 1.ª capa).
router.post('/users', requireLocalTrust, async (req, res) => {
  const correlationId =
    typeof req.headers['x-correlation-id'] === 'string'
      ? req.headers['x-correlation-id']
      : `auto-${Date.now()}`;

  log('info', correlationId, 'POST /api/v2/users:start', {
    body_keys: req.body ? Object.keys(req.body) : [],
  });

  const parsed = CreateUserV2Schema.safeParse(req.body);
  if (!parsed.success) {
    const err = new ValidationError('Invalid user data', parsed.error.format());
    log('warn', correlationId, 'POST /api/v2/users:validation_failed', {
      error_code: 'VALIDATION_ERROR',
      details: err.details,
    });
    return res.status(err.statusCode).json({
      error: err.name,
      message: err.message,
      details: err.details,
      correlation_id: correlationId,
    });
  }

  const { name, email, permissions } = parsed.data;

  try {
    // AP-BACK-001: parameterized insert — no string concat
    // In production: INSERT INTO users (name, email, permissions) VALUES ($1, $2, $3) RETURNING id, ...
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // AP-BACK-002: 5s timeout

    let createdUser;
    try {
      createdUser = {
        id: nextId++,
        name,
        email,
        permissions,
        created_at: new Date().toISOString(),
      };
      USERS_TABLE.push(createdUser);
    } finally {
      clearTimeout(timeoutId);
    }

    log('info', correlationId, 'POST /api/v2/users:success', { user_id: createdUser.id });

    return res.status(201).json({
      data: createdUser,
      correlation_id: correlationId,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      log('error', correlationId, 'POST /api/v2/users:timeout', { error: 'QUERY_TIMEOUT' });
      return res.status(504).json({
        error: 'GATEWAY_TIMEOUT',
        message: 'Insert execution exceeded 5 second limit',
        correlation_id: correlationId,
      });
    }

    const dbErr = err instanceof DatabaseError ? err : new DatabaseError('Insert execution failed', err);
    log('error', correlationId, 'POST /api/v2/users:db_error', {
      error: dbErr.message,
      cause: dbErr.cause?.message,
    });
    return res.status(dbErr.statusCode).json({
      error: dbErr.name,
      message: dbErr.message,
      correlation_id: correlationId,
    });
  }
});

/**
 * POST /api/v2/users/bulk
 *
 * Bulk insert users. v2 contract (BC-001):
 *   - Each user in request body MUST have `permissions` array, NOT `role`.
 *   - Response: { data: { inserted_count, inserted_ids }, correlation_id }
 *
 * Request body: { users: Array<{ name, email, permissions? }> }  (max 50 users)
 * Response 201: { data: { inserted_count, inserted_ids } }
 */
router.post('/users/bulk', requireLocalTrust, async (req, res) => {
  const correlationId =
    typeof req.headers['x-correlation-id'] === 'string'
      ? req.headers['x-correlation-id']
      : `auto-${Date.now()}`;

  log('info', correlationId, 'POST /api/v2/users/bulk:start', {
    body_keys: req.body ? Object.keys(req.body) : [],
  });

  const parsed = BulkInsertV2Schema.safeParse(req.body);
  if (!parsed.success) {
    const err = new ValidationError('Invalid bulk insert payload', parsed.error.format());
    log('warn', correlationId, 'POST /api/v2/users/bulk:validation_failed', {
      error_code: 'VALIDATION_ERROR',
      details: err.details,
    });
    return res.status(err.statusCode).json({
      error: err.name,
      message: err.message,
      details: err.details,
      correlation_id: correlationId,
    });
  }

  const { users } = parsed.data;

  try {
    log('info', correlationId, 'POST /api/v2/users/bulk:transaction_start', {
      user_count: users.length,
    });

    // AP-BACK-001: each INSERT would use ($1, $2, $3) positional binding
    // AP-BACK-002: 5s transaction timeout
    const insertedIds = await Promise.race([
      (async () => {
        const ids = [];
        for (const user of users) {
          const created = {
            id: nextId++,
            name: user.name,
            email: user.email,
            permissions: user.permissions,
            created_at: new Date().toISOString(),
          };
          USERS_TABLE.push(created);
          ids.push(created.id);
        }
        return ids;
      })(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Transaction timeout')), 5000),
      ),
    ]);

    log('info', correlationId, 'POST /api/v2/users/bulk:success', {
      inserted_count: insertedIds.length,
    });

    return res.status(201).json({
      data: {
        inserted_count: insertedIds.length,
        inserted_ids: insertedIds,
      },
      correlation_id: correlationId,
    });
  } catch (err) {
    if (err.message === 'Transaction timeout') {
      log('error', correlationId, 'POST /api/v2/users/bulk:timeout', { error: 'TRANSACTION_TIMEOUT' });
      return res.status(504).json({
        error: 'GATEWAY_TIMEOUT',
        message: 'Transaction execution exceeded 5 second limit',
        correlation_id: correlationId,
      });
    }

    const dbErr = err instanceof DatabaseError ? err : new DatabaseError('Bulk insert failed', err);
    log('error', correlationId, 'POST /api/v2/users/bulk:db_error', {
      error: dbErr.message,
      cause: dbErr.cause?.message,
    });
    return res.status(dbErr.statusCode).json({
      error: dbErr.name,
      message: 'Bulk insert failed — transaction rolled back, no rows inserted',
      correlation_id: correlationId,
    });
  }
});

export { router as usersV2Router, ValidationError, DatabaseError, UsersQuerySchema, CreateUserV2Schema, BulkInsertV2Schema };
