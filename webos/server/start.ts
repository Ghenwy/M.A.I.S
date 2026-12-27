/**
 * WebOS server: this process owns the HTTP port. server/main.ts sets the
 * working directory and then loads this module.
 *
 * Own-backend spec (debt step 8.1, DT-F3). A request goes through the Host
 * check and the /api guard (src/server/request-listener.ts), then the server's
 * own /api routes (src/server/server-routes.ts), and last the UI layer:
 * - `pnpm dev`: Vite in middlewareMode (no port of its own), with HMR on the
 *   same port;
 * - `pnpm start`: the build in dist/, without Vite (src/server/dist-app.ts).
 * The server also owns the two WebSockets (terminal and audit progress) and
 * the graceful shutdown.
 */
import * as http from 'node:http';
import * as path from 'node:path';
import connect from 'connect';
import type { ViteDevServer } from 'vite';
import { createApiGuard } from '../src/server/api-guard.ts';
import { setupGracefulShutdown } from '../src/server/graceful-shutdown.ts';
import { attachAuditWebSocket } from '../src/server/audit-routes.ts';
import { attachPtyWebSocket } from '../src/server/pty-socket.ts';
import { createDistApp, type DistMiddleware } from '../src/server/dist-app.ts';
import { closeRedisClient } from '../src/server/redis-client.ts';
import { createRequestListener } from '../src/server/request-listener.ts';
import { registerServerRoutes } from '../src/server/server-routes.ts';
import type { ListenConfig } from './listen-config.ts';

const SHUTDOWN_TIMEOUT_MS = 10_000;
async function createVite(
  webosRoot: string,
  httpServer: http.Server,
  listenConfig: ListenConfig,
): Promise<ViteDevServer> {
  // Imported only here: `pnpm start` never loads Vite.
  const { createServer: createViteServer } = await import('vite');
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

interface UiLayer {
  middleware: ViteDevServer['middlewares'] | DistMiddleware;
  close: () => Promise<void>;
  log: (message: string) => void;
}

async function createUiLayer(
  options: StartOptions,
  httpServer: http.Server,
  maisRoot: string,
): Promise<UiLayer> {
  const { webosRoot, listenConfig } = options;
  if (options.serveDist) {
    const distDir = path.join(webosRoot, 'dist');
    const middleware = createDistApp({ distDir, maisRoot });
    return {
      middleware,
      close: async () => {},
      log: (message) => console.info(message),
    };
  }
  const vite = await createVite(webosRoot, httpServer, listenConfig);
  return {
    middleware: vite.middlewares,
    close: () => vite.close(),
    log: (message) => vite.config.logger.info(message),
  };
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

export interface StartOptions {
  /** The webos/ directory; it is already the working directory. */
  webosRoot: string;
  listenConfig: ListenConfig;
  /** true: serve the build in dist/ (`pnpm start`); false: Vite (`pnpm dev`). */
  serveDist: boolean;
}

export async function startServer(options: StartOptions): Promise<void> {
  const { webosRoot, listenConfig } = options;
  const httpServer = http.createServer();
  const maisRoot = path.dirname(webosRoot);
  const ui = await createUiLayer(options, httpServer, maisRoot);
  const guard = createApiGuard({ maisRoot });
  const app = connect();
  registerServerRoutes(app, { maisRoot });
  app.use(ui.middleware);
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
    cleanupCallbacks: [closeRedisClient, ui.close],
    timeout: SHUTDOWN_TIMEOUT_MS,
  });

  await listen(httpServer, listenConfig);
  const url = `http://${listenConfig.host}:${listenConfig.port}/`;
  const mode = options.serveDist ? 'build in dist/' : 'Vite dev server';
  ui.log(`WebOS server listening on ${url} (${mode})`);
}
