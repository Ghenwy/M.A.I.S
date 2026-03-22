/**
 * Extended HTTP request types for Vite middleware handlers.
 *
 * Eliminates `as any` casts across middleware and plugin handlers
 * by providing typed extensions of Node.js IncomingMessage and ServerResponse.
 *
 * @version 1.0.0
 */
import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * IncomingMessage extended with correlation ID added by correlationMiddleware.
 */
export interface RequestWithCorrelation extends IncomingMessage {
  correlationId: string;
}

/**
 * Vite middleware handler function type.
 * Use for request handlers registered via server.middlewares.use().
 */
export type ViteRequestHandler = (
  req: IncomingMessage,
  res: ServerResponse,
  next?: () => void
) => void | Promise<void>;
