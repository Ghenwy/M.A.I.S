import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

interface RequestWithTimeoutContext extends Request {
  correlationId?: string;
  abortSignal?: AbortSignal;
}

/**
 * Query timeout configuration (AP-BACK-006: explicit query timeout)
 * Default: 5000ms (user-facing queries), Max: 30000ms (batch operations)
 * Configurable via environment: QUERY_TIMEOUT_MS, QUERY_TIMEOUT_MAX_MS
 */
const QUERY_TIMEOUT_MS = parseInt(process.env.QUERY_TIMEOUT_MS ?? '5000', 10);
const QUERY_TIMEOUT_MAX_MS = parseInt(process.env.QUERY_TIMEOUT_MAX_MS ?? '30000', 10);

// Validate timeout configuration at startup
if (QUERY_TIMEOUT_MS <= 0 || QUERY_TIMEOUT_MS > QUERY_TIMEOUT_MAX_MS) {
  throw new Error(
    `Invalid QUERY_TIMEOUT_MS (${QUERY_TIMEOUT_MS}): must be > 0 and <= QUERY_TIMEOUT_MAX_MS (${QUERY_TIMEOUT_MAX_MS})`
  );
}

/**
 * Structured logger for JSON output with correlation tracking
 */
class StructuredLogger {
  private static formatLog(
    level: string,
    message: string,
    correlationId: string,
    meta?: Record<string, unknown>
  ) {
    return JSON.stringify({
      timestamp_utc: new Date().toISOString(),
      correlation_id: correlationId,
      level,
      message,
      ...(meta || {})
    });
  }

  static info(message: string, correlationId: string, meta?: Record<string, unknown>) {
    console.log(this.formatLog('info', message, correlationId, meta));
  }

  static error(message: string, correlationId: string, meta?: Record<string, unknown>) {
    console.error(this.formatLog('error', message, correlationId, meta));
  }
}

/**
 * Typed application error for timeout scenario
 */
class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 500,
    public correlationId?: string
  ) {
    super(message);
    this.name = 'AppError';
  }

  toJSON() {
    return {
      error: {
        code: this.code,
        message: this.message,
        correlationId: this.correlationId,
        timestamp: new Date().toISOString()
      }
    };
  }
}

/**
 * Wrapper function for database operations with explicit query timeout.
 * Enforces timeout on parameterized queries and transaction operations.
 * Pattern: AP-BACK-006 (explicit query timeout) + AP-BACK-004 (no silent catch).
 *
 * @param operation - Async database operation (parameterized query, ORM method, transaction)
 * @param correlationId - Correlation ID for structured logging
 * @param timeoutMs - Query timeout in milliseconds (default: QUERY_TIMEOUT_MS, max: QUERY_TIMEOUT_MAX_MS)
 * @returns Promise resolving to operation result or rejecting on timeout
 *
 * @example
 * // Usage with parameterized query
 * const user = await withQueryTimeout(
 *   () => db.query('SELECT * FROM users WHERE id = $1', [userId]),
 *   correlationId,
 *   5000
 * );
 *
 * @example
 * // Usage with transaction
 * const result = await withQueryTimeout(
 *   async () => {
 *     await db.query('BEGIN');
 *     try {
 *       const user = await db.query('INSERT INTO users VALUES ($1, $2)', [id, name]);
 *       await db.query('COMMIT');
 *       return user;
 *     } catch (e) {
 *       await db.query('ROLLBACK');
 *       throw e;
 *     }
 *   },
 *   correlationId,
 *   10000
 * );
 */
export async function withQueryTimeout<T>(
  operation: () => Promise<T>,
  correlationId: string,
  timeoutMs: number = QUERY_TIMEOUT_MS
): Promise<T> {
  // Enforce timeout bounds (AP-BACK-006)
  const safeTimeout = Math.max(1, Math.min(timeoutMs, QUERY_TIMEOUT_MAX_MS));

  return new Promise<T>((resolve, reject) => {
    let timeoutHandle: NodeJS.Timeout | null = null;

    // Set timeout to abort operation
    timeoutHandle = setTimeout(() => {
      const error = new AppError(
        'QUERY_TIMEOUT',
        `Database query exceeded ${safeTimeout}ms timeout`,
        504,
        correlationId
      );

      // Log timeout with context (AP-BACK-004: no silent catch)
      StructuredLogger.error('query_timeout', correlationId, {
        timeout_ms: safeTimeout,
        max_timeout_ms: QUERY_TIMEOUT_MAX_MS
      });

      reject(error);
    }, safeTimeout);

    // Execute operation and cleanup timeout on completion
    operation()
      .then((result) => {
        if (timeoutHandle) {
          clearTimeout(timeoutHandle);
          timeoutHandle = null;
        }
        resolve(result);
      })
      .catch((error) => {
        if (timeoutHandle) {
          clearTimeout(timeoutHandle);
          timeoutHandle = null;
        }
        // Re-throw error with context (AP-BACK-004: explicit error handling)
        if (error instanceof AppError) {
          reject(error);
        } else {
          StructuredLogger.error('query_error', correlationId, {
            error: String(error),
            timeout_ms: safeTimeout
          });
          reject(error);
        }
      });
  });
}

/**
 * Request timeout middleware factory
 * Enforces maximum request duration with AbortController
 */
export function createTimeoutMiddleware(timeoutMs: number = 10000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const request = req as RequestWithTimeoutContext;
    // Assign correlation ID to request (for logging/tracing)
    const correlationId = randomUUID();
    request.correlationId = correlationId;

    // Log inbound request at system boundary
    StructuredLogger.info('request_received', correlationId, {
      method: req.method,
      path: req.path,
      timeout_ms: timeoutMs
    });

    // Create abort controller for timeout enforcement
    const abortController = new AbortController();
    let timeoutHandle: NodeJS.Timeout | null = null;

    // Set timeout to abort request
    timeoutHandle = setTimeout(() => {
      abortController.abort();

      // Mark response as timed out if not already sent
      if (!res.headersSent) {
        const error = new AppError(
          'REQUEST_TIMEOUT',
          `Request exceeded ${timeoutMs}ms timeout`,
          503,
          correlationId
        );

        // Log timeout error with context
        StructuredLogger.error('request_timeout', correlationId, {
          timeout_ms: timeoutMs,
          method: req.method,
          path: req.path
        });

        // Send 503 Service Unavailable with structured error response
        res.status(error.statusCode).json(error.toJSON());
      }
    }, timeoutMs);

    // Attach abort controller signal to request for downstream usage
    request.abortSignal = abortController.signal;

    // Cleanup: remove timeout handle when response finishes
    res.on('finish', () => {
      if (timeoutHandle) {
        clearTimeout(timeoutHandle);
        timeoutHandle = null;
      }

      // Log successful response completion
      StructuredLogger.info('request_completed', correlationId, {
        status: res.statusCode,
        method: req.method,
        path: req.path
      });
    });

    // Cleanup: abort timeout if connection is destroyed early
    res.on('close', () => {
      if (timeoutHandle) {
        clearTimeout(timeoutHandle);
        timeoutHandle = null;
      }

      // Log disconnection if before timeout
      if (!res.headersSent) {
        StructuredLogger.info('request_closed_early', correlationId, {
          method: req.method,
          path: req.path
        });
      }
    });

    next();
  };
}

/**
 * Error handler middleware (register LAST in Express)
 * 4-parameter signature required for Express error handling
 */
export function createErrorHandler() {
  return (err: Error, req: Request, res: Response, next: NextFunction) => {
    const correlationId = (req as RequestWithTimeoutContext).correlationId || randomUUID();

    if (err instanceof AppError) {
      // Typed application error - log and respond
      StructuredLogger.error('app_error', correlationId, {
        code: err.code,
        statusCode: err.statusCode,
        message: err.message
      });

      return res.status(err.statusCode).json(err.toJSON());
    }

    // Unhandled error - log with full context
    StructuredLogger.error('unhandled_error', correlationId, {
      name: err.name,
      message: err.message,
      stack: err.stack
    });

    // Return generic 500 error (never leak internals)
    const genericError = new AppError(
      'INTERNAL_ERROR',
      'Internal server error',
      500,
      correlationId
    );

    res.status(500).json(genericError.toJSON());
  };
}

export { AppError, StructuredLogger, QUERY_TIMEOUT_MS, QUERY_TIMEOUT_MAX_MS };
