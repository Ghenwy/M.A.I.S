/**
 * Server Registry -- Shared references for graceful shutdown.
 *
 * WEBOS-FIND-016: Holds references to HTTP and WebSocket servers
 * that need cleanup during shutdown. Plugins register their servers here.
 *
 * @version 1.0.0
 */

import type { Server } from 'node:http';
import type { HttpServer as ViteHttpServer } from 'vite';
import type { WebSocketServer } from 'ws';

export type ManagedHttpServer = Server | Exclude<ViteHttpServer, null>;

interface ServerRefs {
  httpServer: ManagedHttpServer | null;
  wsServer: WebSocketServer | null;
}

const refs: ServerRefs = {
  httpServer: null,
  wsServer: null,
};

/**
 * Register HTTP server reference.
 */
export function registerHttpServer(server: ManagedHttpServer | null): void {
  if (!server) return;
  refs.httpServer = server;
}

/**
 * Register WebSocket server reference.
 */
export function registerWsServer(server: WebSocketServer): void {
  refs.wsServer = server;
}

/**
 * Get all registered server references.
 */
export function getServerRefs(): ServerRefs {
  return { ...refs };
}
