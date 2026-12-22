/**
 * Vite plugin — exposes privileged local capabilities as API endpoints.
 *
 * Composition root only:
 * - applies rate limiting / CORS / CSRF
 * - injects WEBOS_ROOT in index.html
 * - delegates to capability routers
 */
import type { Plugin } from 'vite';
import type { IncomingMessage } from 'node:http';
import * as fs from 'node:fs';
import * as path from 'node:path';
import helmet from 'helmet';
import { setupGracefulShutdown, type ShutdownConfig } from './graceful-shutdown.ts';
import { closeRedisClient } from './redis-client.ts';
import { registerHttpServer, getServerRefs } from './server-registry.ts';
import { createRequestContext, type RouteHandler } from './capabilities/_shared/context.ts';
import { evaluateLocalTrust, hasForbiddenOrigin } from './capabilities/_shared/trust.ts';
import { classifyApiPath, NON_CANONICAL_API_STATUS } from './capabilities/_shared/api-path.ts';
import {
  createCsrfProtection,
  createRateLimiter,
  handleOptions,
  sendJSON,
  setupCors,
} from './capabilities/_shared/http.ts';
import { resolveApiRequestsPerMinute } from './capabilities/_shared/rate-limit-config.ts';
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
// C-01: JWT auth middleware — active when JWT_SECRET env var is set.
// In dev without JWT_SECRET, privileged routes fall back to trusted-local enforcement.
// In production JWT_SECRET MUST be set; absence is fatal.
import { createJwtAuthMiddleware } from './middleware/jwt-auth.ts';

/**
 * Routes that do NOT require authentication.
 * CSRF bootstrap must be public (client needs token before it can authenticate).
 * Health/metrics must be public for monitoring probes.
 */
const PUBLIC_ROUTES: ReadonlySet<string> = new Set([
  '/api/csrf-token',
  '/api/system/health',
  '/api/system/metrics',
]);

/**
 * Lazy-initialized JWT auth middleware.
 * Instantiated only when JWT_SECRET env var is present.
 * Without JWT in dev, privileged routes require a trusted local request.
 */
function createOptionalJwtMiddleware() {
  if (!process.env.JWT_SECRET) {
    if (process.env.NODE_ENV === 'production') {
      // Fail fast in production — JWT_SECRET is mandatory
      throw new Error(
        'FATAL: JWT_SECRET must be set in production. ' +
        'All protected API routes will be unauthenticated without it.'
      );
    }
    console.warn('[FS-API] JWT_SECRET not set — privileged routes limited to trusted local requests');
    return null;
  }
  return createJwtAuthMiddleware();
}

// C-01: Declared at module scope but initialized lazily inside configureServer.
// Module-level evaluation would throw during `pnpm run build` (NODE_ENV=production,
// no JWT_SECRET) because the build process imports this module without starting a server.
let jwtMiddleware: ReturnType<typeof createOptionalJwtMiddleware> = null;

/**
 * Security headers middleware (WEBOS-FIND-003).
 * CSP strict-dynamic allows script hashes + nonces; CSP-compliant browsers ignore fallback.
 * HSTS enabled only in production (not localhost/127.0.0.1).
 * Permissions-Policy restricts sensitive device access (helmet does not set it, added manually).
 * X-Frame-Options: DENY prevents clickjacking; Referrer-Policy limits leakage.
 */
function createSecurityMiddleware() {
  const isProduction = process.env.NODE_ENV === 'production';
  const isDev = !isProduction;

  // Development-first CSP: allow Vite HMR and external fonts
  // Production should tighten these; see vite.config.ts for overrides
  const helmetMiddleware = helmet({
    contentSecurityPolicy: isDev ? false : { // Disable CSP in dev for Vite HMR
      directives: {
        'default-src': ["'self'"],
        'script-src': ["'self'", "'unsafe-inline'", "'strict-dynamic'"],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'img-src': ["'self'", 'data:', 'https:', 'http:'],
        'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://r2cdn.perplexity.ai'],
        'connect-src': ["'self'", 'ws:', 'wss:', 'https:', 'http:'],
        'object-src': ["'none'"],
        'base-uri': ["'self'"],
        'form-action': ["'self'"],
        'frame-ancestors': ["'none'"],
        'upgrade-insecure-requests': [],
      },
    },
    hsts: isProduction
      ? {
          maxAge: 31536000,
          includeSubDomains: true,
          preload: true,
        }
      : false,
    // Override helmet defaults: DENY for clickjacking protection, strict referrer policy
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });

  // Helmet has no Permissions-Policy middleware; add manually
  type HelmetRequest = Parameters<typeof helmetMiddleware>[0];
  type HelmetResponse = Parameters<typeof helmetMiddleware>[1];
  type HelmetNext = Parameters<typeof helmetMiddleware>[2];

  return (req: HelmetRequest, res: HelmetResponse, next: HelmetNext) => {
    helmetMiddleware(req, res, () => {
      // Permissions-Policy: geolocation=(), camera=(), microphone=()
      res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
      next();
    });
  };
}

// H-01 fix: replace static-token legacy protection with rotating per-session tokens.
// Synthetic userId 'webos-local' is used for the unauthenticated local dev context.
const csrf = createCsrfProtection();
const csrfValidate = (req: IncomingMessage): boolean =>
  csrf.validate(req, 'webos-local').valid;
const apiRequestsPerMinute = resolveApiRequestsPerMinute(process.env.WEBOS_API_RATE_LIMIT_PER_MINUTE);
const rateLimiter = createRateLimiter(apiRequestsPerMinute, 60_000);
const securityMiddleware = createSecurityMiddleware();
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
      // C-01: Initialize JWT middleware here (server context only, not during build).
      jwtMiddleware = createOptionalJwtMiddleware();

      // WEBOS-FIND-016: Register HTTP server and setup graceful shutdown.
      // Under the WebOS server (middlewareMode) Vite has no httpServer:
      // webos/server/main.ts owns the server and its shutdown.
      const httpServer = server.httpServer;
      if (httpServer) {
        registerHttpServer(httpServer);

        // Setup graceful shutdown handlers (SIGTERM/SIGINT)
        // Delay to allow WebSocket plugin to register its server
        setTimeout(() => {
          const wsRefs = getServerRefs();
          setupGracefulShutdown({
            httpServer,
            wsServer: wsRefs.wsServer,
            cleanupCallbacks: [closeRedisClient],
            timeout: 10000,
          });
        }, 100);
      }

      // Security headers must be applied before rate limiting (WEBOS-FIND-003)
      server.middlewares.use(securityMiddleware);
      server.middlewares.use(async (req, res, next) => {
        // W.1.0a (M1): la decisión «es /api» se toma igual que el connect de
        // Vite (URL cruda, sin distinguir mayúsculas). Toda ruta candidata a
        // /api que no sea canónica (/API/…, /../, //, %2e, %2f, \\…) se
        // rechaza aquí con 400 y nunca llega a next().
        const apiPath = classifyApiPath(req.url);
        if (apiPath.kind === 'not-api') {
          return next();
        }
        if (apiPath.kind === 'non-canonical') {
          sendJSON(res, {
            ok: false,
            error: { code: 'non_canonical_path', message: 'Non-canonical API path' },
          }, NON_CANONICAL_API_STATUS);
          return;
        }

        let url: URL;
        try {
          url = new URL(req.url || '/', `http://${req.headers.host}`);
        } catch {
          sendJSON(res, {
            ok: false,
            error: { code: 'bad_request', message: 'Invalid request target' },
          }, 400);
          return;
        }

        const ctx = createRequestContext(req, res, url, maisRoot);
        if (!rateLimiter(ctx)) {
          return;
        }

        // W.1.0a (N1, R4.2): un Origin presente que no sea exactamente el del
        // propio servidor se rechaza siempre, también con JWT y en OPTIONS.
        if (hasForbiddenOrigin(req)) {
          sendJSON(res, {
            ok: false,
            error: { code: 'origin_not_allowed', message: 'Origin not allowed' },
          }, 403);
          return;
        }

        setupCors(ctx);
        if (handleOptions(ctx)) {
          return;
        }

        if (!PUBLIC_ROUTES.has(url.pathname)) {
          if (jwtMiddleware) {
            let authPassed = false;
            await jwtMiddleware(req, res, () => { authPassed = true; });
            if (!authPassed) return;
          } else {
            // W.1.0a (N1): Origin exacto, o sin Origin el token local
            // (X-API-Key = WEBOS_API_KEY), o GET/HEAD del mismo origen
            // (Sec-Fetch-Site: same-origin). Sin Origin no hay confianza local.
            const trust = evaluateLocalTrust(req, { allowSameOriginRead: true });
            if (!trust.ok) {
              sendJSON(res, {
                ok: false,
                error: trust.status === 401
                  ? {
                      code: 'AUTH_REQUIRED',
                      message: 'Privileged WebOS routes require JWT auth, the local API key or a same-origin request',
                    }
                  : { code: trust.code, message: 'Request not allowed' },
              }, trust.status);
              return;
            }
          }
        }

        const handler = routes.get(url.pathname);
        if (!handler) {
          return next();
        }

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
