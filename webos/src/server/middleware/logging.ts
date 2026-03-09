/**
 * Structured Logging Middleware
 *
 * MAIS+ Backend Pattern: JSON structured logging with correlation IDs.
 * Required fields: timestamp_utc, level, correlation_id, message.
 *
 * @version 1.0.0
 */
import type { IncomingMessage, ServerResponse } from 'http';
import { getCorrelationId } from './correlation';

/**
 * Log entry structure following MAIS+ standards.
 */
interface LogEntry {
  timestamp_utc: string;
  correlation_id: string;
  method: string;
  path: string;
  status_code?: number;
  duration_ms?: number;
  level: 'info' | 'error' | 'warn';
  message: string;
}

/**
 * In-memory log storage (production would use external logging service).
 */
const logs: LogEntry[] = [];
const MAX_LOGS = 1000; // Prevent memory leak

/**
 * Add structured logging to request/response cycle.
 * Logs method, path, status code, duration, and correlation ID.
 */
export function loggingMiddleware(
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void
): void {
  const start = Date.now();
  const correlationId = getCorrelationId(req);

  res.on('finish', () => {
    const duration = Date.now() - start;
    const statusCode = res.statusCode;

    const entry: LogEntry = {
      timestamp_utc: new Date().toISOString(),
      correlation_id: correlationId,
      method: req.method || 'GET',
      path: req.url || '/',
      status_code: statusCode,
      duration_ms: duration,
      level: statusCode >= 400 ? 'error' : 'info',
      message: `${req.method} ${req.url} ${statusCode} ${duration}ms`
    };

    // Rotate logs to prevent memory leak
    if (logs.length >= MAX_LOGS) {
      logs.shift();
    }
    logs.push(entry);

    // Console output with JSON structure
    console.log(JSON.stringify(entry));
  });

  next();
}

/**
 * Get all logs (for debugging/monitoring).
 */
export function getLogs(): LogEntry[] {
  return [...logs];
}

/**
 * Clear logs (for testing).
 */
export function clearLogs(): void {
  logs.length = 0;
}
