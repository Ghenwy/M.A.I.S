import type { IncomingMessage, ServerResponse } from 'node:http';
import * as crypto from 'node:crypto';
import type { RequestContext } from './context.ts';
import type { CapabilityError } from './errors.ts';
import { getAllowedCorsOrigin } from './trust.ts';

// C-06 fix: enforce 1 MB body size limit to prevent DoS via unbounded accumulation.
const MAX_BODY_SIZE = 1024 * 1024; // 1 MB

export function parseBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let body = '';
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_SIZE) {
        req.destroy();
        reject(Object.assign(new Error('Request body too large'), { code: 'BODY_TOO_LARGE' }));
        return;
      }
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

export function sendJSON(res: ServerResponse, data: unknown, status = 200): void {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

export function sendCapabilityError(res: ServerResponse, error: CapabilityError): void {
  sendJSON(
    res,
    {
      ok: false,
      error: {
        code: error.code,
        message: error.message,
        ...(error.details !== undefined ? { details: error.details } : {}),
      },
    },
    error.http_status
  );
}

/**
 * W.1.0a (N2, R4.6): las cabeceras CORS solo salen con un `Origin` exacto de
 * confianza (esquema + host + puerto del propio servidor). El ACAO es ese
 * `Origin` con `Vary: Origin`; nunca un valor fijo ni `*`. Con un `Origin`
 * ausente o ajeno no se emite ninguna cabecera `Access-Control-*`.
 */
export function setupCors(
  ctx: RequestContext,
  allowedMethods = 'GET, POST, PATCH, DELETE, OPTIONS',
  allowedHeaders = 'Content-Type, x-csrf-token, x-correlation-id'
): void {
  const origin = getAllowedCorsOrigin(ctx.req);
  if (!origin) {
    return;
  }
  ctx.res.setHeader('Access-Control-Allow-Origin', origin);
  ctx.res.setHeader('Vary', 'Origin');
  ctx.res.setHeader('Access-Control-Allow-Methods', allowedMethods);
  ctx.res.setHeader('Access-Control-Allow-Headers', allowedHeaders);
}

/**
 * Preflight: solo se responde 204 a un `Origin` exacto de confianza. Sin
 * `Origin` o con uno ajeno, 403 sin cabeceras CORS.
 */
export function handleOptions(ctx: RequestContext): boolean {
  if (ctx.req.method !== 'OPTIONS') {
    return false;
  }
  if (!getAllowedCorsOrigin(ctx.req)) {
    sendJSON(ctx.res, { ok: false, error: { code: 'origin_not_allowed', message: 'Origin not allowed' } }, 403);
    return true;
  }
  ctx.res.writeHead(204);
  ctx.res.end();
  return true;
}

export function createRateLimiter(limit: number, windowMs: number) {
  const rateLimitMap = new Map<string, { count: number; reset: number }>();

  return (ctx: RequestContext): boolean => {
    const clientIp = ctx.req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    let entry = rateLimitMap.get(clientIp);
    if (!entry || now > entry.reset) {
      entry = { count: 0, reset: now + windowMs };
    }
    entry.count += 1;
    rateLimitMap.set(clientIp, entry);
    if (entry.count > limit) {
      sendJSON(ctx.res, { ok: false, error: 'Rate limit exceeded' }, 429);
      return false;
    }
    return true;
  };
}

// ============================================================================
// CSRF Protection with Per-Session Token Rotation
// ============================================================================
// MAIS+ Security Implementation (WEBOS-FIND-001 fix):
// - Per-session tokens bound to JWT userId (sub claim)
// - Short TTL (20 minutes) with automatic rotation
// - Double-submit cookie pattern (token in cookie + header)
// - No token exposure in logs (SEC-TOKEN-001)
// - Structured logging with correlation IDs
//
// Token lifecycle:
// 1. Client requests token → GET /api/csrf-token
// 2. Server generates unique token for session, sets HttpOnly cookie
// 3. Client sends both cookie and header on state-changing requests
// 4. Server validates token matches between cookie and header
// 5. Token expires after TTL, forcing refresh
// ============================================================================

interface CsrfTokenEntry {
  token: string;
  userId: string;
  expiresAt: number;
  createdAt: number;
}

interface CsrfValidationResult {
  valid: boolean;
  reason?: 'missing' | 'mismatch' | 'expired' | 'invalid_format';
  userId?: string;
}

const CSRF_TTL_MS = 20 * 60 * 1000; // 20 minutes
const CSRF_COOKIE_NAME = 'csrf_token';
const CSRF_HEADER_NAME = 'x-csrf-token';
const TOKEN_CLEANUP_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

// In-memory token store (Map: userId → token entry)
// Production: replace with Redis or similar for distributed systems
const csrfTokenStore = new Map<string, CsrfTokenEntry>();

// Cleanup loop to remove expired tokens (prevents memory leak)
let cleanupTimer: NodeJS.Timeout | null = null;

function startTokenCleanup(): void {
  if (cleanupTimer) return;

  cleanupTimer = setInterval(() => {
    const now = Date.now();
    let cleaned = 0;

    for (const [userId, entry] of csrfTokenStore.entries()) {
      if (now > entry.expiresAt) {
        csrfTokenStore.delete(userId);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      // Structured log for token cleanup (no token values logged per SEC-TOKEN-001)
      console.error(
        JSON.stringify({
          timestamp_utc: new Date().toISOString(),
          level: 'info',
          message: 'CSRF token cleanup completed',
          tokens_expired: cleaned,
          active_tokens: csrfTokenStore.size,
        })
      );
    }
  }, TOKEN_CLEANUP_INTERVAL_MS);

  // Prevent timer from keeping process alive
  if (cleanupTimer.unref) {
    cleanupTimer.unref();
  }
}

/**
 * Generate a cryptographically secure CSRF token for a user session.
 * Tokens are unique per user session and have a fixed TTL.
 */
function generateCsrfToken(userId: string): string {
  const timestamp = Date.now();
  const randomBytes = crypto.randomBytes(24);
  const userHash = crypto.createHash('sha256').update(userId).digest();

  // Token format: timestamp (8 hex) + random (48 hex) + userHash prefix (16 hex)
  const timestampHex = timestamp.toString(16).padStart(16, '0');
  const randomHex = randomBytes.toString('hex');
  const userHashPrefix = userHash.subarray(0, 8).toString('hex');

  return `${timestampHex}${randomHex}${userHashPrefix}`;
}

/**
 * Extract CSRF token from Cookie header.
 * Returns null if cookie not found or malformed.
 */
function extractCsrfFromCookie(cookieHeader?: string | string[]): string | null {
  if (!cookieHeader) return null;

  const cookies = Array.isArray(cookieHeader) ? cookieHeader : [cookieHeader];

  for (const cookie of cookies) {
    const parts = cookie.split(';').map((p) => p.trim());
    for (const part of parts) {
      const [name, value] = part.split('=');
      if (name === CSRF_COOKIE_NAME && value) {
        return value;
      }
    }
  }

  return null;
}

/**
 * Validate token format (basic structure check).
 * Expected format: 80 hex characters (16 timestamp + 48 random + 16 userHash prefix).
 */
function isValidTokenFormat(token: string): boolean {
  return /^[a-f0-9]{80}$/.test(token);
}

/**
 * Parse userId from token (extracted from userHash prefix).
 * This ensures token is bound to the user who requested it.
 */
function extractUserIdFromToken(token: string, sessionUserId: string): boolean {
  if (!isValidTokenFormat(token)) return false;

  // Extract userHash prefix from token (last 16 hex chars = 8 bytes)
  const tokenUserHashPrefix = token.slice(-16);

  // Compute expected hash prefix from session userId
  const expectedHashPrefix = crypto
    .createHash('sha256')
    .update(sessionUserId)
    .digest()
    .subarray(0, 8)
    .toString('hex');

  return crypto.timingSafeEqual(
    Buffer.from(tokenUserHashPrefix, 'hex'),
    Buffer.from(expectedHashPrefix, 'hex')
  );
}

/**
 * Initialize CSRF protection module.
 * Starts the background cleanup timer for expired tokens.
 */
export function initCsrfProtection(): void {
  startTokenCleanup();
}

/**
 * CSRF Protection Manager
 *
 * Provides per-session CSRF tokens with double-submit cookie pattern.
 *
 * Usage:
 * ```ts
 * const csrf = createCsrfProtection();
 *
 * // Generate token for authenticated user
 * const tokenData = csrf.generateToken(userId);
 * res.setHeader('Set-Cookie', tokenData.cookie);
 *
 * // Validate request
 * const result = csrf.validate(req, userId);
 * if (!result.valid) { return 403; }
 * ```
 */
export function createCsrfProtection() {
  // Start cleanup timer on first instantiation
  initCsrfProtection();

  return {
    /**
     * Generate a new CSRF token for a user session.
     * Returns the token value and the Set-Cookie header value.
     *
     * @param userId - User ID from JWT session (sub claim)
     * @returns { token: string, cookie: string, expiresAt: number }
     */
    generateToken(userId: string): { token: string; cookie: string; expiresAt: number } {
      const now = Date.now();
      const expiresAt = now + CSRF_TTL_MS;

      const existingEntry = csrfTokenStore.get(userId);
      if (existingEntry && now <= existingEntry.expiresAt) {
        existingEntry.expiresAt = expiresAt;
        const cookieValue = [
          `${CSRF_COOKIE_NAME}=${existingEntry.token}`,
          'HttpOnly',
          'SameSite=Strict',
          'Path=/',
          `Max-Age=${Math.floor(CSRF_TTL_MS / 1000)}`,
        ].join('; ');

        return {
          token: existingEntry.token,
          cookie: cookieValue,
          expiresAt,
        };
      }

      // Generate cryptographically secure token
      const token = generateCsrfToken(userId);

      // Store token entry
      const entry: CsrfTokenEntry = {
        token,
        userId,
        expiresAt,
        createdAt: now,
      };
      csrfTokenStore.set(userId, entry);

      // Build Set-Cookie header with security flags
      const cookieValue = [
        `${CSRF_COOKIE_NAME}=${token}`,
        'HttpOnly', // Prevent JavaScript access (XSS protection)
        'SameSite=Strict', // CSRF protection
        'Path=/',
        `Max-Age=${Math.floor(CSRF_TTL_MS / 1000)}`,
      ].join('; ');

      return {
        token,
        cookie: cookieValue,
        expiresAt,
      };
    },

    /**
     * Validate CSRF token from request using double-submit pattern.
     *
     * Checks:
     * 1. Token exists in both cookie and header
     * 2. Token format is valid (72 hex chars)
     * 3. Token matches between cookie and header (timing-safe compare)
     * 4. Token is bound to the user's session (userId check)
     * 5. Token has not expired
     *
     * @param req - Incoming request with Cookie and x-csrf-token header
     * @param userId - User ID from JWT session (sub claim)
     * @returns Validation result with reason if invalid
     */
    validate(req: IncomingMessage, userId: string): CsrfValidationResult {
      // Extract token from header
      const headerToken = req.headers[CSRF_HEADER_NAME];
      if (!headerToken || typeof headerToken !== 'string') {
        return { valid: false, reason: 'missing' };
      }

      // Extract token from cookie
      const cookieToken = extractCsrfFromCookie(req.headers.cookie);
      if (!cookieToken) {
        return { valid: false, reason: 'missing' };
      }

      // Validate token format
      if (!isValidTokenFormat(headerToken) || !isValidTokenFormat(cookieToken)) {
        return { valid: false, reason: 'invalid_format' };
      }

      // Check token binding to user session
      if (!extractUserIdFromToken(cookieToken, userId)) {
        return { valid: false, reason: 'mismatch' };
      }

      // Retrieve stored token entry
      const entry = csrfTokenStore.get(userId);
      if (!entry) {
        return { valid: false, reason: 'expired' };
      }

      // Check expiration
      const now = Date.now();
      if (now > entry.expiresAt) {
        csrfTokenStore.delete(userId);
        return { valid: false, reason: 'expired' };
      }

      // Timing-safe comparison of cookie token and header token
      try {
        const cookieBuffer = Buffer.from(cookieToken, 'utf8');
        const headerBuffer = Buffer.from(headerToken, 'utf8');
        const tokensMatch = crypto.timingSafeEqual(cookieBuffer, headerBuffer);

        if (!tokensMatch) {
          return { valid: false, reason: 'mismatch' };
        }
      } catch {
        // Buffer length mismatch → tokens don't match
        return { valid: false, reason: 'mismatch' };
      }

      // Verify token matches stored value (prevents token substitution)
      try {
        const storedBuffer = Buffer.from(entry.token, 'utf8');
        const requestBuffer = Buffer.from(cookieToken, 'utf8');
        const matchesStored = crypto.timingSafeEqual(storedBuffer, requestBuffer);

        if (!matchesStored) {
          return { valid: false, reason: 'mismatch' };
        }
      } catch {
        return { valid: false, reason: 'mismatch' };
      }

      return { valid: true, userId };
    },

    /**
     * Revoke CSRF token for a user (e.g., on logout).
     */
    revokeToken(userId: string): void {
      csrfTokenStore.delete(userId);
    },

    /**
     * Check if a user has an active, non-expired CSRF token.
     */
    hasActiveToken(userId: string): boolean {
      const entry = csrfTokenStore.get(userId);
      if (!entry) return false;

      const now = Date.now();
      if (now > entry.expiresAt) {
        csrfTokenStore.delete(userId);
        return false;
      }

      return true;
    },

    /**
     * Get token metadata for debugging (no actual token values exposed).
     */
    getTokenMetadata(userId: string): { exists: boolean; expiresAt: number | null; timeToExpiry: number | null } {
      const entry = csrfTokenStore.get(userId);
      if (!entry) {
        return { exists: false, expiresAt: null, timeToExpiry: null };
      }

      const now = Date.now();
      if (now > entry.expiresAt) {
        csrfTokenStore.delete(userId);
        return { exists: false, expiresAt: null, timeToExpiry: null };
      }

      return {
        exists: true,
        expiresAt: entry.expiresAt,
        timeToExpiry: entry.expiresAt - now,
      };
    },
  };
}

/**
 * Legacy interface for backward compatibility.
 * @deprecated Use createCsrfProtection() instead.
 */
export function createLegacyCsrfProtection(headerName = 'x-csrf-token') {
  const token = crypto.randomBytes(32).toString('hex');

  return {
    headerName,
    token,
    validate(req: IncomingMessage): boolean {
      const headerToken = req.headers[headerName];
      if (Array.isArray(headerToken)) {
        return headerToken.some((candidate) => candidate === token);
      }
      return headerToken === token;
    },
  };
}
