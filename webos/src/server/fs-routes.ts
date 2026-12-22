/**
 * Privileged local capabilities (filesystem, shell, system, plans, sessions,
 * model proxies) as /api routes of the WebOS server. They were the Vite fs
 * plugin until phase 3 of the own-backend spec.
 *
 * Composition root only: dispatches the routes below to their capability
 * routers (CSRF on writes). The guard (security headers, canonical path, rate
 * limit, Origin, CORS, auth) runs before, in src/server/api-guard.ts.
 */
import type { IncomingMessage } from 'node:http';
import type { RouteApp } from './route-app.ts';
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

export interface FsRoutesOptions {
  /** MAIS root the capabilities work in (the parent of webos/). */
  maisRoot: string;
}

/** Registers the routes above on one middleware; anything else goes to next(). */
export function registerFsRoutes(app: RouteApp, options: FsRoutesOptions): void {
  const { maisRoot } = options;

  app.use(async (req, res, next) => {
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
}
