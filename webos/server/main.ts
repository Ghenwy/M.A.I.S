/**
 * WebOS server: this process owns the HTTP port and runs Vite inside it in
 * middlewareMode, so Vite no longer opens a port of its own.
 *
 * Phase 1 of the own-backend spec (debt step 8.1, DT-F3): the /api routes and
 * the guard still live in the Vite plugins and run in the same order as under
 * `vite dev`. What moves here already is what middlewareMode leaves without a
 * server: the two WebSockets (terminal and audit progress), the HMR socket and
 * the graceful shutdown.
 *
 * Run: `node server/main.ts` from webos/ (Node 24 strips the types).
 */
import * as http from 'node:http';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer, type ViteDevServer } from 'vite';
import { attachPtyWebSocket } from '../src/server/vite-pty-plugin.ts';
import { attachAuditWebSocket } from '../src/server/vite-audit-plugin.ts';
import { getServerRefs, registerHttpServer } from '../src/server/server-registry.ts';
import { setupGracefulShutdown } from '../src/server/graceful-shutdown.ts';
import { closeRedisClient } from '../src/server/redis-client.ts';
import { resolveListenConfig, type ListenConfig } from './listen-config.ts';

const SHUTDOWN_TIMEOUT_MS = 10_000;

function resolveWebosRoot(): string {
  const serverDir = path.dirname(fileURLToPath(import.meta.url));
  return path.dirname(serverDir);
}

async function createVite(
  webosRoot: string,
  httpServer: http.Server,
  listenConfig: ListenConfig,
): Promise<ViteDevServer> {
  const configFile = path.join(webosRoot, 'vite.config.ts');
  return createViteServer({
    root: webosRoot,
    configFile,
    appType: 'spa',
    server: {
      // Vite does not listen in middlewareMode; host and port only feed the HMR client.
      host: listenConfig.host,
      port: listenConfig.port,
      middlewareMode: { server: httpServer },
      // HMR shares the port: its upgrade listener only takes Vite's own sockets.
      ws: { server: httpServer },
    },
  });
}

function listen(httpServer: http.Server, config: ListenConfig): Promise<void> {
  return new Promise((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(config.port, config.host, () => {
      httpServer.off('error', reject);
      resolve();
    });
  });
}

async function main(): Promise<void> {
  const listenConfig = resolveListenConfig(process.env);
  const webosRoot = resolveWebosRoot();
  // The plugins resolve the MAIS root relative to the working directory, as under `vite dev`.
  process.chdir(webosRoot);

  const httpServer = http.createServer();
  const vite = await createVite(webosRoot, httpServer, listenConfig);
  httpServer.on('request', vite.middlewares);

  await attachPtyWebSocket(httpServer);
  attachAuditWebSocket(httpServer);

  registerHttpServer(httpServer);
  const serverRefs = getServerRefs();
  setupGracefulShutdown({
    httpServer,
    wsServer: serverRefs.wsServer,
    cleanupCallbacks: [closeRedisClient, () => vite.close()],
    timeout: SHUTDOWN_TIMEOUT_MS,
  });

  await listen(httpServer, listenConfig);
  const url = `http://${listenConfig.host}:${listenConfig.port}/`;
  vite.config.logger.info(`WebOS server listening on ${url}`);
}

main().catch((error: unknown) => {
  console.error('[webos-server] startup failed:', error);
  process.exit(1);
});
