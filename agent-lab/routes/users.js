/**
 * GET /api/users  — cursor-based pagination
 * GET /api/health — liveness check
 *
 * AP-BACK-001: parameterized queries only (no string concat)
 * AP-BACK-004: no empty catch
 */

import { Router } from 'express';
import { z } from 'zod';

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
// In-memory data store (AP-BACK-001: query via param binding, no concat)
// ---------------------------------------------------------------------------

/** @typedef {{ id: number; name: string; email: string; created_at: string }} User */

/** @type {User[]} */
const USERS_TABLE = [
  { id: 1, name: 'Alice Martin', email: 'alice@example.com', created_at: '2025-01-01T00:00:00Z' },
  { id: 2, name: 'Bob Torres',   email: 'bob@example.com',   created_at: '2025-01-02T00:00:00Z' },
  { id: 3, name: 'Carla Diaz',   email: 'carla@example.com', created_at: '2025-01-03T00:00:00Z' },
  { id: 4, name: 'David Kim',    email: 'david@example.com', created_at: '2025-01-04T00:00:00Z' },
  { id: 5, name: 'Eva Muller',   email: 'eva@example.com',   created_at: '2025-01-05T00:00:00Z' },
];

/**
 * Equivalent to: SELECT * FROM users WHERE id > $1 ORDER BY id ASC LIMIT $2
 * Params are positional — AP-BACK-001 compliant.
 *
 * @param {[number, number]} params  [afterId, limit]
 * @returns {User[]}
 */
function queryUsersCursor([afterId, limit]) {
  return USERS_TABLE
    .filter(u => u.id > afterId)
    .sort((a, b) => a.id - b.id)
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Zod input schema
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
      service: 'agent-lab',
      operation,
      ...extra,
    }) + '\n',
  );
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

const router = Router();

/** GET /api/health */
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/** GET /api/users?limit=N&cursor=ID */
router.get('/users', async (req, res) => {
  const correlationId =
    typeof req.headers['x-correlation-id'] === 'string'
      ? req.headers['x-correlation-id']
      : 'NONE';

  log('info', correlationId, 'GET /api/users:start', { query: req.query });

  // --- Input validation ---
  const parsed = UsersQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    const err = new ValidationError('Invalid query parameters', parsed.error.format());
    log('warn', correlationId, 'GET /api/users:validation_failed', { details: err.details });
    return res.status(err.statusCode).json({
      error: err.name,
      message: err.message,
      details: err.details,
    });
  }

  const { limit, cursor } = parsed.data;

  try {
    // AP-BACK-001: parameterized — positional params array, no string concat
    const rows = queryUsersCursor([cursor, limit]);
    const nextCursor = rows.length === limit ? rows[rows.length - 1].id : null;

    log('info', correlationId, 'GET /api/users:success', { count: rows.length });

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

    log('error', correlationId, 'GET /api/users:db_error', {
      error: dbErr.message,
      cause: dbErr.cause?.message,
    });

    return res.status(dbErr.statusCode).json({
      error: dbErr.name,
      message: dbErr.message,
    });
  }
});

export { router as usersRouter, ValidationError, DatabaseError, queryUsersCursor, UsersQuerySchema };
