/**
 * Vite plugin — exposes privileged local capabilities as API endpoints.
 *
 * Composition root only:
 * - injects WEBOS_ROOT in index.html
 * - dispatches the /api routes below to their capability routers (CSRF on writes)
 *
 * The guard (security headers, canonical path, rate limit, Origin, CORS, auth)
 * is not here: the WebOS server (webos/server/main.ts) runs it in front of
 * Vite (src/server/api-guard.ts). So this plugin refuses to start under plain
 * `vite dev`, where nothing would guard these routes.
 */
import type { Plugin } from 'vite';
import type { IncomingMessage } from 'node:http';
import * as path from 'node:path';
import { closeRedisClient } from './redis-client.ts';
import { createRequestContext, type RouteHandler } from './capabilities/_shared/context.ts';
import { classifyApiPath } from './capabilities/_shared/api-path.ts';
import { createCsrfProtection, sendJSON } from './capabilities/_shared/http.ts';
import {
  handleFsBatchRead,
  handleFsExists,
  handleFsList,
  handleFsRaw,
  handleFsRead,
  handleFsReadTail,
  handleFsStat,
} from './capabilities/filesystem-read/router.ts';
import { createFilesystemWriteHandlers } from './capabilities/filesystem-write/router.ts';
import { handleExecutorStatus, handlePlanAnalytics, handlePlanArchiveStale, handlePlanDelete, handlePlanList, handlePlanStatusPatch, handlePlanWorkload } from './capabilities/plans/router.ts';
import { handleSessionIntelligence } from './capabilities/sessions/router.ts';
import { createShellExecHandler } from './capabilities/shell-exec/router.ts';
import { createShellStreamHandler } from './capabilities/shell-stream/router.ts';
import {
  createTelegramDaemonStartHandler,
  handleMaisRoot,
  handleSystemInfo,
  handleSystemMetrics,
} from './capabilities/system-info/router.ts';
import { handleZaiHealth, handleZaiMessages, handleZaiPatchCliSettings } from './capabilities/zai-proxy/router.ts';
import { handleAnthropicMessages, handleAnthropicHealth } from './capabilities/anthropic-proxy/router.ts';
// H-01 fix: replace static-token legacy protection with rotating per-session tokens.
// Synthetic userId 'webos-local' is used for the unauthenticated local dev context.
const csrf = createCsrfProtection();
const csrfValidate = (req: IncomingMessage): boolean =>
  csrf.validate(req, 'webos-local').valid;
const { handleFsWrite, handleFsMkdir, handleFsDelete, handleFsAppend, handleFsRename, handleFsCopy } = createFilesystemWriteHandlers(
  csrfValidate
);
const { handleShellExec } = createShellExecHandler(csrfValidate);
const { handleShellStream } = createShellStreamHandler(csrfValidate);
const { handleTelegramDaemonStart } = createTelegramDaemonStartHandler(csrfValidate);

const routes: Map<string, RouteHandler> = new Map([
  ['/api/fs/list', handleFsList],
  ['/api/fs/read', handleFsRead],
  ['/api/fs/raw', handleFsRaw],
  ['/api/fs/stat', handleFsStat],
  ['/api/fs/exists', handleFsExists],
  ['/api/fs/batch-read', handleFsBatchRead],
  ['/api/fs/read-tail', handleFsReadTail],
  ['/api/csrf-token', async (ctx) => {
    // H-01: generate rotating token bound to 'webos-local' synthetic session.
    // H-02: do NOT expose token in JSON body.
    //       Use double-submit cookie: non-HttpOnly so browser JS can read
    //       document.cookie and echo the value in the x-csrf-token header.
    const tokenData = csrf.generateToken('webos-local');
    // Override the HttpOnly flag from generateToken — required for double-submit:
    // JS must be able to read the cookie to copy it into the request header.
    const cookie = `csrf_token=${tokenData.token}; SameSite=Strict; Path=/; Max-Age=${Math.floor(20 * 60)}`;
    ctx.res.setHeader('Set-Cookie', cookie);
    sendJSON(ctx.res, { ok: true });
  }],
  ['/api/fs/write', handleFsWrite],
  ['/api/fs/append', handleFsAppend],
  ['/api/fs/mkdir', handleFsMkdir],
  ['/api/fs/delete', handleFsDelete],
  ['/api/fs/rename', handleFsRename],
  ['/api/fs/copy', handleFsCopy],
  ['/api/shell/exec', handleShellExec],
  ['/api/shell/stream', handleShellStream],
  ['/api/system/metrics', handleSystemMetrics],
  ['/api/system/info', handleSystemInfo],
  ['/api/system/mais-root', handleMaisRoot],
  ['/api/system/telegram-daemon/start', handleTelegramDaemonStart],
  ['/api/session/intelligence', handleSessionIntelligence],
  ['/api/plan/list', handlePlanList],
  ['/api/plan/analytics', handlePlanAnalytics],
  ['/api/plan/workload', handlePlanWorkload],
  ['/api/plan/status', handlePlanStatusPatch],
  ['/api/plan/archive-stale', handlePlanArchiveStale],
  ['/api/plan/delete', handlePlanDelete],
  ['/api/plan/executor-status', handleExecutorStatus],
  ['/api/zai/messages', handleZaiMessages],
  ['/api/zai/health', handleZaiHealth],
  ['/api/zai/patch-cli-settings', handleZaiPatchCliSettings],
  ['/api/anthropic/messages', handleAnthropicMessages],
  ['/api/anthropic/health', handleAnthropicHealth],
]);

export function viteFilesystemPlugin(): Plugin {
  const maisRoot = path.resolve('..');

  return {
    name: 'mais-webos-fs-api',
    // webos/server/main.ts closes the Redis client of this bundle's copy of
    // redis-client.ts (the one the routes use) on shutdown.
    api: { closeResources: closeRedisClient },
    transformIndexHtml(html) {
      return html.replace(
        '<head>',
        `<head>\n  <script>window.WEBOS_ROOT=${JSON.stringify(maisRoot)};</script>`
      );
    },
    configureServer(server) {
      // Under `vite dev` Vite owns the HTTP server and nothing runs the guard
      // in front of these routes. The WebOS server runs Vite in middlewareMode.
      if (server.httpServer) {
        throw new Error(
          'mais-webos-fs-api: the /api routes need the guard of the WebOS server. ' +
          'Start WebOS with `pnpm dev` (node server/main.ts), not `vite dev`.'
        );
      }

      server.middlewares.use(async (req, res, next) => {
        // The guard already answered every non-canonical /api path and checked
        // Origin and auth; here only canonical paths with a route are served.
        const apiPath = classifyApiPath(req.url);
        if (apiPath.kind !== 'canonical') {
          return next();
        }
        const handler = routes.get(apiPath.pathname);
        if (!handler) {
          return next();
        }

        const url = new URL(req.url || '/', `http://${req.headers.host}`);
        const ctx = createRequestContext(req, res, url, maisRoot);
        try {
          await handler(ctx);
        } catch (error) {
          // F-007: log full error server-side; return generic message to client
          console.error('[FS-API]', error);
          sendJSON(res, { error: 'Internal server error' }, 500);
        }
      });
    },
  };
}
