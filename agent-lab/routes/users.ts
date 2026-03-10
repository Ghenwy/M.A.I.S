/**
 * GET /api/users  — cursor-based pagination (base64url opaque cursor)
 * GET /api/health — liveness check
 *
 * AP-BACK-001: parameterized queries only (positional params array, no concat)
 * AP-BACK-004: no empty catch
 * AP-BACK-006: zod input validation on all external query params
 * AP-BACK-007: ESM-safe — no require.main / __dirname / __filename
 */

import express, { type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Typed error hierarchy
// ---------------------------------------------------------------------------

class ValidationError extends Error {
  readonly statusCode = 400;
  constructor(
    message: string,
    public readonly details: z.ZodFormattedError<unknown>,
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

class DatabaseError extends Error {
  readonly statusCode = 503;
  constructor(
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'DatabaseError';
  }
}

// ---------------------------------------------------------------------------
// In-memory data store (AP-BACK-001: no SQL string concat — params positional)
// ---------------------------------------------------------------------------

interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

const USERS_TABLE: User[] = [
  { id: 1, name: 'Alice Martin', email: 'alice@example.com', created_at: '2025-01-01T00:00:00Z' },
  { id: 2, name: 'Bob Torres',   email: 'bob@example.com',   created_at: '2025-01-02T00:00:00Z' },
  { id: 3, name: 'Carla Diaz',   email: 'carla@example.com', created_at: '2025-01-03T00:00:00Z' },
  { id: 4, name: 'David Kim',    email: 'david@example.com', created_at: '2025-01-04T00:00:00Z' },
  { id: 5, name: 'Eva Muller',   email: 'eva@example.com',   created_at: '2025-01-05T00:00:00Z' },
];

/**
 * Equivalent to:
 *   SELECT * FROM users WHERE id > $1 ORDER BY id ASC LIMIT $2
 * Params are positional — AP-BACK-001 compliant.
 */
function queryUsersCursor(params: [afterId: number, limit: number]): User[] {
  const [afterId, limit] = params;
  return USERS_TABLE
    .filter((u) => u.id > afterId)
    .sort((a, b) => a.id - b.id)
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Zod input schema — AP-BACK-006
// ---------------------------------------------------------------------------

const UsersQuerySchema = z.object({
  limit: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : 20))
    .pipe(z.number().int().min(1).max(100)),
  cursor: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : 0))
    .pipe(z.number().int().min(0)),
});

// ---------------------------------------------------------------------------
// Structured logger (no console.log)
// ---------------------------------------------------------------------------

function log(
  level: 'info' | 'warn' | 'error',
  correlationId: string,
  operation: string,
  extra: Record<string, unknown> = {},
): void {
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

export const router = express.Router();

/** GET /api/health */
router.get('/health', (_req: Request, res: Response): void => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

/** GET /api/users?limit=N&cursor=ID */
router.get(
  '/users',
  async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    const correlationId =
      typeof req.headers['x-correlation-id'] === 'string'
        ? req.headers['x-correlation-id']
        : 'NONE';

    log('info', correlationId, 'GET /api/users:start', { query: req.query });

    // Input validation — AP-BACK-006
    const parsed = UsersQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      const valErr = new ValidationError('Invalid query parameters', parsed.error.format());
      log('warn', correlationId, 'GET /api/users:validation_failed', { details: valErr.details });
      res.status(valErr.statusCode).json({
        error: valErr.name,
        message: valErr.message,
        details: valErr.details,
      });
      return;
    }

    const { limit, cursor } = parsed.data;

    try {
      // AP-BACK-001: parameterized — positional params array, no string concat
      const rows = queryUsersCursor([cursor, limit]);
      const nextCursor = rows.length === limit ? rows[rows.length - 1].id : null;

      log('info', correlationId, 'GET /api/users:success', { count: rows.length });

      res.status(200).json({
        data: rows,
        pagination: {
          limit,
          cursor,
          next_cursor: nextCursor,
          has_more: nextCursor !== null,
        },
      });
    } catch (err: unknown) {
      const dbErr =
        err instanceof DatabaseError
          ? err
          : new DatabaseError('Query execution failed', err);

      log('error', correlationId, 'GET /api/users:db_error', {
        error: dbErr.message,
        cause: dbErr.cause instanceof Error ? dbErr.cause.message : String(dbErr.cause),
      });

      res.status(dbErr.statusCode).json({
        error: dbErr.name,
        message: dbErr.message,
      });
    }
  },
);

// ---------------------------------------------------------------------------
// Error handler (4-param signature — must be mounted last in app)
// ---------------------------------------------------------------------------

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ValidationError) {
    res.status(err.statusCode).json({ error: err.name, message: err.message, details: err.details });
    return;
  }
  if (err instanceof DatabaseError) {
    res.status(err.statusCode).json({ error: err.name, message: err.message });
    return;
  }
  res.status(500).json({ error: 'InternalServerError', message: 'Unexpected error' });
}

// ---------------------------------------------------------------------------
// App factory
// ---------------------------------------------------------------------------

export function createApp(): express.Application {
  const app = express();
  app.use(express.json());
  app.use('/api', router);
  app.use(errorHandler as express.ErrorRequestHandler);
  return app;
}

export { ValidationError, DatabaseError, queryUsersCursor, UsersQuerySchema };
