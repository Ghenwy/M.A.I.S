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
 *
 * Framework-agnostic: works with Express, Vite middleware, or custom Node.js servers.
 */

import type { IncomingMessage, ServerResponse } from 'node:http';
import * as crypto from 'node:crypto';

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
 * Validate JWT_SECRET at startup (fail fast).
 * GEN-CONFIG-001: Config validated at startup; raise clear errors early.
 */
function validateJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error(
      'FATAL: JWT_SECRET environment variable not set. ' +
      'Required for authentication middleware. See .env.example or docs.'
    );
  }
  if (secret.length < 32) {
    throw new Error(
      'FATAL: JWT_SECRET too short (min 32 chars). ' +
      'Use a cryptographically secure secret (base64 or 64+ random chars).'
    );
  }
  return secret;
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
 * Verify JWT signature using HMAC-SHA256.
 * Parameterized: no direct string verification (crypto.timingSafeEqual on computed digest).
 *
 * Returns: { header, payload, signature_valid }
 */
function verifyJwtSignature(
  token: string,
  secret: string
): { header: Record<string, unknown>; payload: Record<string, unknown>; signature_valid: boolean } {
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

  // Verify signature using HMAC-SHA256
  const message = `${headerB64}.${payloadB64}`;
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(message)
    .digest();

  let signature_valid = false;
  try {
    signature_valid = crypto.timingSafeEqual(signatureBuf, expectedSignature);
  } catch {
    // Buffers different length → signature invalid
    signature_valid = false;
  }

  return { header, payload, signature_valid };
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
  const jwtSecret = validateJwtSecret();

  return (req: AuthenticatedRequest, res: MiddlewareResponse, next?: () => void): void => {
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

      // Step 3: Verify signature and decode payload (parameterized via crypto)
      let decoded;
      try {
        const { payload, signature_valid } = verifyJwtSignature(token, jwtSecret);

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

      // Step 4: Check expiry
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

      // Step 5: Attach user payload to request
      req.user = decoded;

      log({
        timestamp_utc: new Date().toISOString(),
        level: 'info',
        message: 'JWT validation successful',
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
 */
export interface JwtPayload {
  sub: string; // Subject (user ID)
  iat: number; // Issued at (epoch seconds)
  exp: number; // Expiration (epoch seconds)
  [key: string]: unknown; // Additional claims
}

/**
 * Type guard to safely extract user from request.
 */
export function isAuthenticatedRequest(req: AuthenticatedRequest): req is AuthenticatedRequest & { user: JwtPayload } {
  return req.user !== undefined && typeof req.user === 'object' && typeof req.user.sub === 'string';
}
