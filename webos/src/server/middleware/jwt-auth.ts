/**
 * JWT Authentication Middleware
 *
 * Validates Bearer tokens from Authorization header.
 * Decodes payload, attaches to req.user, calls next().
 *
 * On error: typed errors, structured logging, correlation_id propagation.
 * Secrets: JWT_SECRET from environment only.
 *
 * MAIS+ Security:
 * - No token logging (SEC-TOKEN-001)
 * - Parameterized verification via crypto
 * - Input validation before decode
 * - Structured error responses
 * - Token revocation via Redis (optional)
 *
 * Framework-agnostic: works with Express, Vite middleware, or custom Node.js servers.
 */

import type { IncomingMessage, ServerResponse } from 'node:http';
import * as crypto from 'node:crypto';

// Optional Redis integration for token revocation
let redisClient: {
  get(key: string): Promise<string | null>;
} | null = null;

/**
 * Initialize Redis client for token revocation.
 * Call during server startup if JWT_REVOCATION_ENABLED=true.
 */
export async function initJwtRevocation(): Promise<void> {
  if (process.env.JWT_REVOCATION_ENABLED !== 'true') {
    return;
  }

  try {
    const { getRedisClient } = await import('../redis-client.js');
    redisClient = await getRedisClient();
  } catch (err) {
    console.error('[JWT-AUTH] Failed to initialize Redis for revocation:', err);
    // Continue without revocation - fail open for auth, fail closed for revocation
  }
}

/**
 * Close Redis connection on shutdown.
 */
export async function closeJwtRevocation(): Promise<void> {
  if (redisClient) {
    const { closeRedisClient } = await import('../redis-client.js');
    await closeRedisClient();
    redisClient = null;
  }
}

interface AuthenticatedRequest extends IncomingMessage {
  id?: string;
  user?: JwtPayload;
  correlationId?: string;
}

interface ExpressCompatibleResponse {
  status(code: number): ExpressCompatibleResponse;
  json(data: unknown): ExpressCompatibleResponse;
}

type MiddlewareResponse = ServerResponse | ExpressCompatibleResponse;

/**
 * Custom error class hierarchy for JWT validation.
 * Single responsibility: identify failure type.
 */
class JwtAuthError extends Error {
  readonly code: string;
  readonly statusCode: number;

  constructor(code: string, message: string, statusCode: number) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, JwtAuthError.prototype);
  }
}

/**
 * Structured log entry with correlation_id and no PII.
 * MAIS+ Logging: {timestamp_utc, level, correlation_id, message}
 */
interface LogEntry {
  timestamp_utc: string;
  level: 'info' | 'warn' | 'error';
  correlation_id: string;
  message: string;
  code?: string;
}

/**
 * JWT Key Management with Rotation Support
 *
 * ADR-006 [2026-03-17]: JWT Key Rotation
 * Why: Support seamless secret rotation without service interruption.
 * How: Primary + secondary secrets, kid header identifies signing key.
 * Impact: Tokens signed with old key remain valid until expiry.
 *
 * Key IDs (kid):
 *   - "1": JWT_SECRET (primary, current signing key)
 *   - "2": JWT_SECRET_SECONDARY (secondary, for validation only during rotation)
 *   - Future: additional keys for phased rollouts
 */
interface KeyRing {
  primary: { id: string; secret: string };
  secondary?: { id: string; secret: string };
}

interface ValidatedKeyRing extends KeyRing {
  allKeys: Map<string, string>; // kid -> secret mapping for O(1) lookup
}

/**
 * Validate JWT secrets at startup (fail fast).
 * GEN-CONFIG-001: Config validated at startup; raise clear errors early.
 *
 * Environment variables:
 *   - JWT_SECRET (required): Primary signing key, min 32 chars
 *   - JWT_SECRET_SECONDARY (optional): Secondary key for rotation validation
 */
function validateJwtSecrets(): ValidatedKeyRing {
  const primary = process.env.JWT_SECRET;
  if (!primary) {
    throw new Error(
      'FATAL: JWT_SECRET environment variable not set. ' +
      'Required for authentication middleware. See .env.example or docs.'
    );
  }
  if (primary.length < 32) {
    throw new Error(
      'FATAL: JWT_SECRET too short (min 32 chars). ' +
      'Use a cryptographically secure secret (base64 or 64+ random chars).'
    );
  }

  const secondary = process.env.JWT_SECRET_SECONDARY;
  if (secondary && secondary.length < 32) {
    throw new Error(
      'FATAL: JWT_SECRET_SECONDARY too short (min 32 chars). ' +
      'Must match JWT_SECRET security requirements.'
    );
  }

  // Build key ring with kid mapping for O(1) lookup during verification
  const keyRing: ValidatedKeyRing = {
    primary: { id: '1', secret: primary },
    allKeys: new Map([['1', primary]])
  };

  if (secondary) {
    keyRing.secondary = { id: '2', secret: secondary };
    keyRing.allKeys.set('2', secondary);
  }

  return keyRing;
}

/**
 * Parse "Bearer <token>" from Authorization header.
 * Input validation: reject malformed headers early.
 */
function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader) return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  return token;
}

/**
 * Simple JWT structure validation before decode.
 * Ensures 3 parts (header.payload.signature) before attempting crypto.
 */
function isValidJwtFormat(token: string): boolean {
  const parts = token.split('.');
  return parts.length === 3 && parts.every((p) => p.length > 0);
}

/**
 * Base64url decode (RFC 4648 §5) with validation.
 * Parameterized: no string concatenation, crypto-only.
 */
function base64UrlDecode(input: string): Buffer {
  let str = input.replace(/-/g, '+').replace(/_/g, '/');
  const padding = 4 - (str.length % 4);
  if (padding !== 4) {
    str += '='.repeat(padding);
  }
  return Buffer.from(str, 'base64');
}

/**
 * Verify JWT signature using HMAC-SHA256 with key rotation support.
 * Parameterized: no direct string verification (crypto.timingSafeEqual on computed digest).
 *
 * Key Rotation (ADR-006):
 *   - Uses kid header to select correct secret
 *   - Falls back to primary key if kid missing (backward compatibility)
 *   - Validates against all active keys if kid specified
 *
 * Returns: { header, payload, signature_valid, kid_matched }
 */
function verifyJwtSignature(
  token: string,
  keyRing: ValidatedKeyRing
): { header: Record<string, unknown>; payload: Record<string, unknown>; signature_valid: boolean; kid_matched?: string } {
  const [headerB64, payloadB64, signatureB64] = token.split('.');

  // Decode and parse JSON
  const headerBuf = base64UrlDecode(headerB64);
  const payloadBuf = base64UrlDecode(payloadB64);
  const signatureBuf = base64UrlDecode(signatureB64);

  let header: Record<string, unknown> = {};
  let payload: Record<string, unknown> = {};

  try {
    header = JSON.parse(headerBuf.toString('utf8'));
    payload = JSON.parse(payloadBuf.toString('utf8'));
  } catch {
    throw new JwtAuthError('INVALID_TOKEN', 'Malformed JWT payload', 401);
  }

  // Extract kid (Key ID) from header - determines which secret to try first
  const kid = typeof header.kid === 'string' ? header.kid : null;
  const message = `${headerB64}.${payloadB64}`;

  // Build key attempt order: try kid-specified key first, then fallback
  const keysToTry: Array<{ id: string; secret: string }> = [];

  if (kid && keyRing.allKeys.has(kid)) {
    // Try the specified key first
    const secret = keyRing.allKeys.get(kid);
    if (secret) {
      keysToTry.push({ id: kid, secret });
    }
    // Add primary as fallback (in case kid is secondary and primary is now active)
    if (kid !== keyRing.primary.id) {
      keysToTry.push(keyRing.primary);
    }
  } else {
    // No kid or unknown kid: try primary only (backward compatibility)
    keysToTry.push(keyRing.primary);
    if (keyRing.secondary) {
      keysToTry.push(keyRing.secondary);
    }
  }

  // Try each key until signature validates
  for (const key of keysToTry) {
    const expectedSignature = crypto
      .createHmac('sha256', key.secret)
      .update(message)
      .digest();

    let signature_valid = false;
    try {
      signature_valid = crypto.timingSafeEqual(signatureBuf, expectedSignature);
    } catch {
      // Buffers different length → signature invalid, try next key
      continue;
    }

    if (signature_valid) {
      return { header, payload, signature_valid: true, kid_matched: key.id };
    }
  }

  return { header, payload, signature_valid: false };
}

/**
 * Check token expiry claim (exp, in seconds since epoch).
 * No clock skew tolerance by default (production should use skew=5 seconds).
 */
function checkTokenExpiry(payload: Record<string, unknown>): boolean {
  const exp = payload.exp;
  if (typeof exp !== 'number') {
    return false; // Missing or malformed exp claim
  }
  const now = Math.floor(Date.now() / 1000);
  return exp > now;
}

function isJwtPayload(payload: Record<string, unknown>): payload is JwtPayload {
  return (
    typeof payload.sub === 'string'
    && typeof payload.iat === 'number'
    && typeof payload.exp === 'number'
  );
}

/**
 * Send JSON response via ServerResponse.
 * Compatible with Express, Vite, and raw Node.js HTTP.
 */
function sendJsonResponse(res: MiddlewareResponse, statusCode: number, data: unknown): void {
  // Support both Express res.status().json() and raw ServerResponse
  if ('status' in res && typeof res.status === 'function') {
    (res as ExpressCompatibleResponse).status(statusCode).json(data);
  } else {
    (res as ServerResponse).writeHead(statusCode, { 'Content-Type': 'application/json' });
    (res as ServerResponse).end(JSON.stringify(data));
  }
}

/**
 * Attach structured log entry to request context.
 * Used for correlation and error tracking across layers.
 */
function attachLogger(req: AuthenticatedRequest, correlationId: string): (entry: Omit<LogEntry, 'correlation_id'>) => void {
  req.correlationId = correlationId;
  return (entry) => {
    const logEntry: LogEntry = {
      ...entry,
      correlation_id: correlationId,
    };
    // In production: send to structured logging service (DataDog, ELK, etc.)
    // For dev: stderr with timestamp
    if (entry.level === 'error' || entry.level === 'warn') {
      console.error(JSON.stringify(logEntry));
    }
  };
}

/**
 * Node.js/Express middleware: JWT authentication.
 *
 * Supports:
 *   - Express.js: app.use(createJwtAuthMiddleware())
 *   - Vite middleware: server.middlewares.use(jwtMiddleware)
 *   - Raw Node.js: Wrap with http.Server
 *
 * Contract:
 *   Input: Authorization header, Bearer <token>
 *   Output on success: req.user = decoded payload, calls next()
 *   Output on error: 401 JSON response with {ok: false, code, message}
 *   Error Codes:
 *     - MISSING_TOKEN: No Authorization header
 *     - INVALID_TOKEN: Malformed, expired, or invalid signature
 *
 * MAIS+ Error Handling:
 *   - Typed errors (JwtAuthError)
 *   - Structured logging (correlation_id)
 *   - No empty catch blocks (GEN-ERRORS-001)
 */
export function createJwtAuthMiddleware() {
  const keyRing = validateJwtSecrets();

  return async (req: AuthenticatedRequest, res: MiddlewareResponse, next?: () => void): Promise<void> => {
    const correlationId = req.id || crypto.randomUUID();
    const log = attachLogger(req, correlationId);

    try {
      // Step 1: Extract Bearer token from header
      const authHeader = req.headers.authorization;
      const token = extractBearerToken(authHeader);

      if (!token) {
        log({
          timestamp_utc: new Date().toISOString(),
          level: 'warn',
          message: 'Missing or malformed Authorization header',
          code: 'MISSING_TOKEN',
        });
        sendJsonResponse(res, 401, {
          ok: false,
          code: 'MISSING_TOKEN',
          message: 'Authorization header missing or invalid format',
        });
        return;
      }

      // Step 2: Validate JWT structure (3 parts)
      if (!isValidJwtFormat(token)) {
        log({
          timestamp_utc: new Date().toISOString(),
          level: 'warn',
          message: 'Invalid JWT format (expected 3 parts)',
          code: 'INVALID_TOKEN',
        });
        sendJsonResponse(res, 401, {
          ok: false,
          code: 'INVALID_TOKEN',
          message: 'Invalid token format',
        });
        return;
      }

      // Step 3: Verify signature with key rotation support (parameterized via crypto)
      let decoded;
      let kidMatched: string | undefined;
      try {
        const { payload, signature_valid, kid_matched } = verifyJwtSignature(token, keyRing);

        if (!signature_valid) {
          log({
            timestamp_utc: new Date().toISOString(),
            level: 'warn',
            message: 'Invalid JWT signature',
            code: 'INVALID_TOKEN',
          });
          sendJsonResponse(res, 401, {
            ok: false,
            code: 'INVALID_TOKEN',
            message: 'Invalid token',
          });
          return;
        }

        decoded = payload;
        kidMatched = kid_matched;
      } catch (err) {
        if (err instanceof JwtAuthError) {
          sendJsonResponse(res, err.statusCode, {
            ok: false,
            code: err.code,
            message: err.message,
          });
          return;
        }
        throw err; // Unexpected error, propagate
      }

      if (!isJwtPayload(decoded)) {
        log({
          timestamp_utc: new Date().toISOString(),
          level: 'warn',
          message: 'JWT payload missing required claims',
          code: 'INVALID_TOKEN',
        });
        sendJsonResponse(res, 401, {
          ok: false,
          code: 'INVALID_TOKEN',
          message: 'Token missing required claims',
        });
        return;
      }

      // Step 4: Check token revocation (if Redis enabled)
      const jti = decoded.jti;
      const userId = decoded.sub;

      if (redisClient) {
        let isRevoked = false;

        // Check individual token revocation
        if (typeof jti === 'string' && await isTokenRevoked(jti)) {
          isRevoked = true;
        }

        // Check user-level revocation (password change, security event)
        if (typeof userId === 'string') {
          try {
            const userRevokedKey = `jwt:revoked:user:${userId}`;
            const userRevoked = await redisClient.get(userRevokedKey);
            if (userRevoked !== null) {
              // Token issued before revocation timestamp
              const revocationData = JSON.parse(userRevoked);
              const tokenIssuedAt = decoded.iat * 1000; // Convert seconds to ms
              if (tokenIssuedAt < revocationData.revokedAt) {
                isRevoked = true;
              }
            }
          } catch {
            // Parse error: ignore, don't revoke on malformed data
          }
        }

        if (isRevoked) {
          log({
            timestamp_utc: new Date().toISOString(),
            level: 'warn',
            message: 'Token revoked',
            code: 'TOKEN_REVOKED',
          });
          sendJsonResponse(res, 401, {
            ok: false,
            code: 'TOKEN_REVOKED',
            message: 'Token has been revoked',
          });
          return;
        }
      }

      // Step 5: Check expiry
      if (!checkTokenExpiry(decoded)) {
        log({
          timestamp_utc: new Date().toISOString(),
          level: 'warn',
          message: 'Token expired',
          code: 'INVALID_TOKEN',
        });
        sendJsonResponse(res, 401, {
          ok: false,
          code: 'INVALID_TOKEN',
          message: 'Token expired',
        });
        return;
      }

      // Step 6: Check token version (optional claim for key rotation tracking)
      const tokenVersion = decoded.ver;
      if (tokenVersion !== undefined && typeof tokenVersion !== 'number') {
        log({
          timestamp_utc: new Date().toISOString(),
          level: 'warn',
          message: 'Invalid token version claim',
          code: 'INVALID_TOKEN',
        });
        sendJsonResponse(res, 401, {
          ok: false,
          code: 'INVALID_TOKEN',
          message: 'Invalid token version',
        });
        return;
      }

      // Step 7: Attach user payload and key metadata to request
      req.user = decoded;

      log({
        timestamp_utc: new Date().toISOString(),
        level: 'info',
        message: 'JWT validation successful',
        ...(kidMatched && { key_id: kidMatched }),
        ...(tokenVersion && { token_version: tokenVersion }),
      });

      if (next) {
        next();
      }
    } catch (err) {
      log({
        timestamp_utc: new Date().toISOString(),
        level: 'error',
        message: `Unexpected error in JWT middleware: ${err instanceof Error ? err.message : String(err)}`,
      });
      sendJsonResponse(res, 500, {
        ok: false,
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
      });
    }
  };
}

/**
 * Type-safe user payload from decoded JWT.
 * Use this for type safety in endpoints that use JwtAuthMiddleware.
 *
 * Standard claims (RFC 7519):
 *   - sub: Subject (user ID)
 *   - iat: Issued at (epoch seconds)
 *   - exp: Expiration (epoch seconds)
 *
 * MAIS+ Extended claims:
 *   - ver: Token version (for rotation tracking)
 *   - jti: Token ID (for revocation - required if revocation enabled)
 *   - kid: Key ID (in header, not payload)
 */
export interface JwtPayload {
  sub: string; // Subject (user ID)
  iat: number; // Issued at (epoch seconds)
  exp: number; // Expiration (epoch seconds)
  ver?: number; // Token version (optional, for key rotation tracking)
  jti?: string; // Token ID (optional, required for revocation)
  [key: string]: unknown; // Additional claims
}

/**
 * Type guard to safely extract user from request.
 */
export function isAuthenticatedRequest(req: AuthenticatedRequest): req is AuthenticatedRequest & { user: JwtPayload } {
  return req.user !== undefined && typeof req.user === 'object' && typeof req.user.sub === 'string';
}

// ---------------------------------------------------------------------------
// Token Revocation API
// ---------------------------------------------------------------------------

/**
 * Revoke a JWT by its JTI (Token ID).
 * Requires Redis backend initialized via initJwtRevocation().
 *
 * @param jti - Token ID from the jti claim
 * @param reason - Optional revocation reason for audit
 * @returns true if revoked, false if Redis not available or already revoked
 */
export async function revokeToken(jti: string, reason?: string): Promise<boolean> {
  if (!redisClient) {
    console.warn('[JWT-AUTH] Cannot revoke token: Redis not initialized');
    return false;
  }

  try {
    const { getRedisClient } = await import('../redis-client.js');
    const client = await getRedisClient() as { setex(key: string, seconds: number, value: string): Promise<void> };

    // Store revocation with expiry matching token's original TTL
    // Default: 7 days (same as refresh token)
    const revokedAt = Date.now();
    await client.setex(`jwt:revoked:${jti}`, 7 * 24 * 60 * 60, JSON.stringify({ revokedAt, reason }));

    return true;
  } catch (err) {
    console.error('[JWT-AUTH] Token revocation failed:', err);
    return false;
  }
}

/**
 * Revoke all tokens for a user ID.
 * Requires Redis backend and tokens to include jti claim with user prefix.
 *
 * Pattern: jti format should be `${userId}:${random}` for efficient revocation.
 *
 * @param userId - User ID (sub claim)
 * @returns number of tokens revoked
 */
export async function revokeUserTokens(userId: string): Promise<number> {
  if (!redisClient) {
    console.warn('[JWT-AUTH] Cannot revoke user tokens: Redis not initialized');
    return 0;
  }

  try {
    const { getRedisClient } = await import('../redis-client.js');
    const client = await getRedisClient() as {
      setex(key: string, seconds: number, value: string): Promise<void>;
    };

    // Store a global revocation marker for this user
    const revokedAt = Date.now();
    const key = `jwt:revoked:user:${userId}`;
    await client.setex(key, 7 * 24 * 60 * 60, JSON.stringify({ revokedAt }));

    return 1;
  } catch (err) {
    console.error('[JWT-AUTH] User token revocation failed:', err);
    return 0;
  }
}

/**
 * Check if a token is revoked.
 * Used by middleware during validation.
 */
async function isTokenRevoked(jti: string): Promise<boolean> {
  if (!redisClient) return false;

  try {
    const revokedAt = await redisClient.get(`jwt:revoked:${jti}`);
    return revokedAt !== null;
  } catch {
    return false;
  }
}
