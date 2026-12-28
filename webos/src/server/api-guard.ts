/**
 * Guard of the WebOS /api, run by the WebOS server in front of Vite.
 *
 * Phase 2 of the own-backend spec (debt step 8.1, DT-F3): this is the chain
 * that used to open the Vite fs plugin middleware, moved here as it was
 * (decision D2): security headers, canonical path, rate limit, exact Origin,
 * CORS and preflight, and auth (JWT, or trusted local without it). It is the
 * only guard: the route modules behind it (server-routes.ts) check none of this
 * again, so they must never be mounted without it.
 *
 * The health routes keep answering before the guard, as when the health plugin
 * ran first: they skip rate limit, Origin and auth, but not the canonical-path
 * check or the security headers.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import helmet from 'helmet';
import { createRequestContext } from './capabilities/_shared/context.ts';
import { evaluateLocalTrust, hasForbiddenOrigin } from './capabilities/_shared/trust.ts';
import { classifyApiPath, NON_CANONICAL_API_STATUS } from './capabilities/_shared/api-path.ts';
import {
  createRateLimiter,
  handleOptions,
  sendJSON,
  setupCors,
} from './capabilities/_shared/http.ts';
import { resolveApiRequestsPerMinute } from './capabilities/_shared/rate-limit-config.ts';
import { createJwtAuthMiddleware } from './middleware/jwt-auth.ts';

export type NextFunction = (error?: unknown) => void;
export type GuardMiddleware = (req: IncomingMessage, res: ServerResponse, next: NextFunction) => Promise<void>;

export interface ApiGuardOptions {
  /** MAIS root the request context carries (the parent of webos/). */
  maisRoot: string;
}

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
 * Routes that act with the GitHub token of the machine: a valid JWT is not
 * enough, the request must also be a trusted local one.
 */
const LOCAL_ONLY_PREFIX = '/api/github/';

type JwtMiddleware = ReturnType<typeof createJwtAuthMiddleware>;

/** Mount points of the health routes (health-routes.ts); they answer everything under them. */
const HEALTH_MOUNTS: readonly string[] = ['/api/health', '/api/ready'];

function isHealthRoute(pathname: string): boolean {
  return HEALTH_MOUNTS.some((mount) => pathname === mount || pathname.startsWith(`${mount}/`));
}

/**
 * JWT auth middleware, active when the JWT_SECRET env var is set.
 * In dev without JWT_SECRET, privileged routes fall back to trusted-local enforcement.
 * In production JWT_SECRET MUST be set; its absence is fatal.
 */
function createOptionalJwtMiddleware() {
  if (!process.env.JWT_SECRET) {
    if (process.env.NODE_ENV === 'production') {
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

  // Development-first CSP: allow Vite HMR and external fonts.
  const helmetMiddleware = helmet({
    contentSecurityPolicy: isDev ? false : {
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
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });

  return (req: IncomingMessage, res: ServerResponse): Promise<void> => new Promise((resolve, reject) => {
    helmetMiddleware(req, res, (error?: unknown) => {
      if (error) {
        reject(error);
        return;
      }
      res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
      resolve();
    });
  });
}

function parseRequestUrl(req: IncomingMessage): URL | null {
  try {
    return new URL(req.url || '/', `http://${req.headers.host}`);
  } catch {
    return null;
  }
}

/** Answers 401/403 and returns false when the request has no local trust. */
function requireLocalTrust(req: IncomingMessage, res: ServerResponse): boolean {
  // W.1.0a (N1): Origin exacto, o sin Origin el token local
  // (X-API-Key = WEBOS_API_KEY), o GET/HEAD del mismo origen
  // (Sec-Fetch-Site: same-origin). Sin Origin no hay confianza local.
  const trust = evaluateLocalTrust(req, { allowSameOriginRead: true });
  if (trust.ok) {
    return true;
  }
  const error = trust.status === 401
    ? {
        code: 'AUTH_REQUIRED',
        message: 'Privileged WebOS routes require JWT auth, the local API key or a same-origin request',
      }
    : { code: trust.code, message: 'Request not allowed' };
  sendJSON(res, { ok: false, error }, trust.status);
  return false;
}

/** Auth step: the JWT when JWT_SECRET is set, local trust otherwise; LOCAL_ONLY_PREFIX needs both. */
async function authorize(
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string,
  jwtMiddleware: JwtMiddleware | null,
): Promise<boolean> {
  if (PUBLIC_ROUTES.has(pathname)) {
    return true;
  }
  if (!jwtMiddleware) {
    return requireLocalTrust(req, res);
  }
  let jwtPassed = false;
  await jwtMiddleware(req, res, () => { jwtPassed = true; });
  if (!jwtPassed) {
    return false;
  }
  const isLocalOnly = pathname.startsWith(LOCAL_ONLY_PREFIX);
  return isLocalOnly ? requireLocalTrust(req, res) : true;
}

/** Builds the guard. Reads JWT_SECRET and the rate limit env vars once, here. */
export function createApiGuard(options: ApiGuardOptions): GuardMiddleware {
  const jwtMiddleware = createOptionalJwtMiddleware();
  const securityHeaders = createSecurityMiddleware();
  const apiRequestsPerMinute = resolveApiRequestsPerMinute(process.env.WEBOS_API_RATE_LIMIT_PER_MINUTE);
  const rateLimiter = createRateLimiter(apiRequestsPerMinute, 60_000);

  return async (req, res, next) => {
    await securityHeaders(req, res);

    // W.1.0a (M1): la decisión «es /api» se toma igual que el connect de
    // Vite (URL cruda, sin distinguir mayúsculas). Toda ruta candidata a
    // /api que no sea canónica (/API/…, /../, //, %2e, %2f, \\…) se
    // rechaza aquí con 400 y nunca llega a next().
    const apiPath = classifyApiPath(req.url);
    if (apiPath.kind === 'not-api') {
      next();
      return;
    }
    if (apiPath.kind === 'non-canonical') {
      sendJSON(res, {
        ok: false,
        error: { code: 'non_canonical_path', message: 'Non-canonical API path' },
      }, NON_CANONICAL_API_STATUS);
      return;
    }
    if (isHealthRoute(apiPath.pathname)) {
      next();
      return;
    }

    const url = parseRequestUrl(req);
    if (!url) {
      sendJSON(res, {
        ok: false,
        error: { code: 'bad_request', message: 'Invalid request target' },
      }, 400);
      return;
    }

    const ctx = createRequestContext(req, res, url, options.maisRoot);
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

    const authorized = await authorize(req, res, url.pathname, jwtMiddleware);
    if (!authorized) {
      return;
    }

    next();
  };
}
