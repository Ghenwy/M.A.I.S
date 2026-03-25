import express, { Request, Response } from 'express';
import { createTimeoutMiddleware, createErrorHandler } from './timeout-middleware';

interface RequestWithAbortSignal extends Request {
  abortSignal?: AbortSignal;
}

/**
 * Example Express app setup with timeout middleware
 * ORDERING: timeout middleware BEFORE routes, error handler AFTER routes
 */

const app = express();

// Middleware setup
app.use(express.json());

// CRITICAL: Register timeout middleware FIRST (before routes)
// Enforces 10 second timeout on all requests
const timeoutMiddleware = createTimeoutMiddleware(10000);
app.use(timeoutMiddleware);

// Example route with slow operation
app.get('/api', async (req: Request, res: Response) => {
  const request = req as RequestWithAbortSignal;
  let operationTimeoutId: ReturnType<typeof setTimeout> | null = null;

  try {
    // Simulate slow operation
    const delay = req.query.delay ? parseInt(req.query.delay as string) : 5000;

    // Use AbortSignal from request for cancellable async operations
    const signal = request.abortSignal;

    // Example: fetch with timeout support
    await new Promise((resolve, reject) => {
      operationTimeoutId = setTimeout(resolve, delay);
      signal?.addEventListener('abort', () => {
        if (operationTimeoutId) {
          clearTimeout(operationTimeoutId);
          operationTimeoutId = null;
        }
        reject(new Error('Request aborted'));
      });
    });

    res.json({ message: 'Operation completed', delay });
  } catch (error) {
    // Cleanup timeout on error
    if (operationTimeoutId) {
      clearTimeout(operationTimeoutId);
      operationTimeoutId = null;
    }

    // Propagate errors to error handler middleware
    res.status(503).json({
      error: {
        code: 'OPERATION_ABORTED',
        message: 'Request was cancelled due to timeout',
        timestamp: new Date().toISOString()
      }
    });
  } finally {
    // Ensure timeout is cleaned up
    if (operationTimeoutId) {
      clearTimeout(operationTimeoutId);
      operationTimeoutId = null;
    }
  }
});

// Another example: fast endpoint (completes within 10s)
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// CRITICAL: Register error handler LAST (after all routes)
// 4-parameter signature required for Express error handling
const errorHandler = createErrorHandler();
app.use(errorHandler);

export default app;

/**
 * USAGE EXAMPLES:
 *
 * 1. Fast request (completes successfully):
 *    GET /api?delay=2000 → 200 {message: "Operation completed", delay: 2000}
 *
 * 2. Slow request (exceeds timeout):
 *    GET /api?delay=15000 → 503 {error: {code: "REQUEST_TIMEOUT", ...}}
 *
 * 3. Health check (no timeout):
 *    GET /health → 200 {status: "ok"}
 *
 * STRUCTURED LOG OUTPUT (JSON):
 * {
 *   "timestamp_utc": "2026-03-12T10:15:30.123Z",
 *   "correlation_id": "550e8400-e29b-41d4-a716-446655440000",
 *   "level": "info",
 *   "message": "request_received",
 *   "method": "GET",
 *   "path": "/api",
 *   "timeout_ms": 10000
 * }
 */
