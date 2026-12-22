/**
 * WebOS server: this process owns the HTTP port and runs Vite inside it in
 * middlewareMode, so Vite no longer opens a port of its own.
 *
 * Own-backend spec (debt step 8.1, DT-F3). A request goes through the Host
 * check and the /api guard (src/server/request-listener.ts), then the server's
 * own /api routes (src/server/server-routes.ts), and last Vite, which only
 * serves the UI. The server also owns the two WebSockets (terminal and audit
 * progress), the HMR socket and the graceful shutdown.
 *
 * Run: `node server/main.ts` from webos/ (Node 24 strips the types).
 */
import * as http from 'node:http';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import connect from 'connect';
import { createServer as createViteServer, type ViteDevServer } from 'vite';
import { createApiGuard } from '../src/server/api-guard.ts';
import { setupGracefulShutdown } from '../src/server/graceful-shutdown.ts';
import { attachAuditWebSocket } from '../src/server/audit-routes.ts';
import { attachPtyWebSocket } from '../src/server/pty-socket.ts';
import { closeRedisClient } from '../src/server/redis-client.ts';
import { createRequestListener } from '../src/server/request-listener.ts';
import { registerServerRoutes } from '../src/server/server-routes.ts';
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
      // The Host check runs in front of Vite (src/server/host-check.ts), with the
      // same rules: Vite's own copy would answer before the guard.
      allowedHosts: true,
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
  const maisRoot = path.dirname(webosRoot);
  const guard = createApiGuard({ maisRoot });
  const app = connect();
  registerServerRoutes(app, { maisRoot });
  app.use(vite.middlewares);
  const requestListener = createRequestListener({
    allowedHosts: [listenConfig.host],
    guard,
    app,
  });
  httpServer.on('request', requestListener);

  const ptyWsServer = await attachPtyWebSocket(httpServer);
  attachAuditWebSocket(httpServer);

  setupGracefulShutdown({
    httpServer,
    wsServer: ptyWsServer,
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
