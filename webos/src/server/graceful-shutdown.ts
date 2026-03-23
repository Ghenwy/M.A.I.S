/**
 * Graceful Shutdown Handler for webOS Server
 *
 * WEBOS-FIND-016: SIGTERM/SIGINT handlers with connection draining.
 *
 * Lifecycle:
 * 1. Process receives SIGTERM/SIGINT
 * 2. Server stops accepting new connections
 * 3. In-flight requests drain (10s timeout)
 * 4. Resources closed (WebSocket, Redis)
 * 5. Force exit if timeout exceeded
 *
 * @version 1.0.0
 */

import type { WebSocketServer } from 'ws';
import { closeRedisClient } from './redis-client';
import type { ManagedHttpServer } from './server-registry';

/**
 * Shutdown configuration.
 */
export interface ShutdownConfig {
  /** Milliseconds to wait for graceful shutdown before force exit */
  timeout: number;
  /** HTTP server instance */
  httpServer: ManagedHttpServer | null;
  /** WebSocket server instance (pty) */
  wsServer: WebSocketServer | null;
  /** Custom cleanup callbacks */
  cleanupCallbacks: Array<() => Promise<void>>;
}

/**
 * Shutdown state tracker.
 */
interface ShutdownState {
  isShuttingDown: boolean;
  startTime: number | null;
}

const state: ShutdownState = {
  isShuttingDown: false,
  startTime: null,
};

/**
 * Default timeout: 10 seconds.
 */
const DEFAULT_TIMEOUT = 10_000;

/**
 * Structured logging for shutdown events.
 */
function logShutdown(event: string, details?: Record<string, unknown>): void {
  const timestamp = new Date().toISOString();
  const payload = {
    timestamp_utc: timestamp,
    level: 'INFO',
    message: `[GRACEFUL-SHUTDOWN] ${event}`,
    ...details,
  };
  console.error(JSON.stringify(payload)); // stderr to avoid stdout buffering
}

/**
 * Stop accepting new connections on HTTP server.
 */
function closeHttpServer(server: ManagedHttpServer): Promise<void> {
  return new Promise((resolve) => {
    logShutdown('HTTP server closing', { address: server.address() });

    // Stop accepting new connections
    server.close((err) => {
      if (err) {
        logShutdown('HTTP server close error', { error: (err as Error).message });
      } else {
        logShutdown('HTTP server closed');
      }
      resolve(); // Always resolve to continue shutdown
    });

    // Set timeout for server.close() - force continue if it hangs
    setTimeout(() => {
      logShutdown('HTTP server close timeout - forcing continue');
      resolve();
    }, 2000);
  });
}

/**
 * Close all WebSocket connections.
 */
function closeWebSocketServer(wss: WebSocketServer): Promise<void> {
  return new Promise((resolve) => {
    try {
      logShutdown('WebSocket server closing', { clients: wss.clients.size });

      // Close all client connections
      const clients = Array.from(wss.clients);
      for (const client of clients) {
        client.close(1001, 'Server shutting down');
      }

      wss.close((err) => {
        if (err) {
          logShutdown('WebSocket server close error', { error: (err as Error).message });
        } else {
          logShutdown('WebSocket server closed');
        }
        resolve();
      });
    } catch (err) {
      logShutdown('WebSocket close error', { error: (err as Error).message });
      resolve();
    }
  });
}

/**
 * Execute custom cleanup callbacks (Redis, DB, etc.).
 */
async function executeCleanup(callbacks: Array<() => Promise<void>>): Promise<void> {
  logShutdown('Executing cleanup callbacks', { count: callbacks.length });

  for (let i = 0; i < callbacks.length; i++) {
    const callback = callbacks[i];
    try {
      await callback();
      logShutdown('Cleanup callback completed', { index: i + 1 });
    } catch (err) {
      const error = err as Error;
      logShutdown('Cleanup callback failed', {
        index: i + 1,
        error: error.message,
      });
      // GEN-ERRORS-001: log but continue shutdown
    }
  }
}

/**
 * Main shutdown handler.
 */
async function performShutdown(config: ShutdownConfig, signal: string): Promise<void> {
  if (state.isShuttingDown) {
    logShutdown('Shutdown already in progress, ignoring duplicate signal', { signal });
    return;
  }

  state.isShuttingDown = true;
  state.startTime = Date.now();

  logShutdown('Initiating graceful shutdown', { signal, timeout_ms: config.timeout });

  try {
    // Step 1: Stop accepting new connections
    if (config.httpServer) {
      await closeHttpServer(config.httpServer);
    }

    // Step 2: Close WebSocket connections
    if (config.wsServer) {
      await closeWebSocketServer(config.wsServer);
    }

    // Step 3: Execute custom cleanup (Redis, DB, etc.)
    await executeCleanup(config.cleanupCallbacks);

    const duration = Date.now() - (state.startTime || 0);
    logShutdown('Graceful shutdown completed', { duration_ms: duration });

    // Exit successfully
    process.exit(0);
  } catch (err) {
    const error = err as Error;
    logShutdown('Shutdown error', { error: error.message, stack: error.stack });
    process.exit(1);
  }
}

/**
 * Setup graceful shutdown handlers.
 *
 * Registers SIGTERM and SIGINT handlers. Call once during server initialization.
 *
 * @example
 * ```ts
 * const { httpServer, wsServer } = ...;
 * setupGracefulShutdown({
 *   httpServer,
 *   wsServer,
 *   cleanupCallbacks: [closeRedisClient],
 *   timeout: 10000,
 * });
 * ```
 */
export function setupGracefulShutdown(config: Partial<ShutdownConfig> = {}): void {
  const fullConfig: ShutdownConfig = {
    timeout: config.timeout ?? DEFAULT_TIMEOUT,
    httpServer: config.httpServer ?? null,
    wsServer: config.wsServer ?? null,
    cleanupCallbacks: config.cleanupCallbacks ?? [],
  };

  // SIGTERM handler (container orchestration, systemd)
  // Force-exit timer starts when the signal arrives, not at setup time.
  const handleSigterm = () => {
    const forceExitTimer = setTimeout(() => {
      const duration = Date.now() - (state.startTime || 0);
      logShutdown('Graceful shutdown timeout - forcing exit', {
        duration_ms: duration,
        timeout_ms: fullConfig.timeout,
      });
      process.exit(1);
    }, fullConfig.timeout);

    performShutdown(fullConfig, 'SIGTERM').then(() => clearTimeout(forceExitTimer)).catch((err) => {
      clearTimeout(forceExitTimer);
      console.error('[GRACEFUL-SHUTDOWN] Unhandled SIGTERM error:', err);
      process.exit(1);
    });
  };

  // SIGINT handler (Ctrl+C)
  const handleSigint = () => {
    const forceExitTimer = setTimeout(() => {
      const duration = Date.now() - (state.startTime || 0);
      logShutdown('Graceful shutdown timeout - forcing exit', {
        duration_ms: duration,
        timeout_ms: fullConfig.timeout,
      });
      process.exit(1);
    }, fullConfig.timeout);

    performShutdown(fullConfig, 'SIGINT').then(() => clearTimeout(forceExitTimer)).catch((err) => {
      clearTimeout(forceExitTimer);
      console.error('[GRACEFUL-SHUTDOWN] Unhandled SIGINT error:', err);
      process.exit(1);
    });
  };

  process.once('SIGTERM', handleSigterm);
  process.once('SIGINT', handleSigint);

  logShutdown('Graceful shutdown handlers registered', {
    signals: ['SIGTERM', 'SIGINT'],
    timeout_ms: fullConfig.timeout,
  });
}

/**
 * Check if server is shutting down.
 * Useful for rejecting new work during shutdown.
 */
export function isShuttingDown(): boolean {
  return state.isShuttingDown;
}
