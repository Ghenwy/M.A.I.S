/**
 * Correlation ID Middleware
 *
 * Generates or propagates correlation IDs for request tracing.
 * MAIS+ Backend Pattern: Structured logging with correlation.
 *
 * @version 1.0.0
 */
import type { IncomingMessage, ServerResponse } from 'http';
import type { RequestWithCorrelation } from './types.ts';

/**
 * Add correlation ID to request/response chain.
 * Uses x-correlation-id header or generates new ID.
 */
export function correlationMiddleware(
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void
): void {
  const correlationId =
    (req.headers['x-correlation-id'] as string) ||
    `corr-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;

  res.setHeader('x-correlation-id', correlationId);
  (req as RequestWithCorrelation).correlationId = correlationId;
  next();
}

/**
 * Extract correlation ID from request.
 */
export function getCorrelationId(req: IncomingMessage): string {
  return (req as RequestWithCorrelation).correlationId || 'unknown';
}
