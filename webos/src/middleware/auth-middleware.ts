import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { JwtPayload, VerifyOptions } from 'jsonwebtoken';

/**
 * JWT payload interface extending standard JwtPayload.
 * Extend with application-specific fields (userId, roles, etc.).
 */
export interface AuthPayload extends JwtPayload {
  userId: string;
  email?: string;
  roles?: string[];
}

/**
 * Augment Express Request type with user property.
 * MUST be declared globally for TypeScript strict mode.
 */
declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

/**
 * Error response interface for consistent API responses.
 */
interface ErrorResponse {
  ok: false;
  code: string;
  message?: string;
  timestamp?: string;
}

function isAuthPayload(decoded: unknown): decoded is AuthPayload {
  return (
    typeof decoded === 'object' &&
    decoded !== null &&
    'userId' in decoded &&
    typeof (decoded as { userId?: unknown }).userId === 'string'
  );
}

/**
 * Validate and decode JWT token from Authorization header.
 *
 * SECURITY (OWASP Top 10 2025):
 * - RS256/HS256 signature verification (no unsigned tokens)
 * - Expiry check (iat, exp, nbf claims)
 * - No token in error responses (prevent leakage)
 *
 * PERFORMANCE:
 * - Inline validation (no async DB lookups)
 * - Early return on error (fail-fast)
 * - No N+1 queries
 *
 * @param req Express request with Authorization header
 * @param res Express response
 * @param next Express next middleware function
 * @returns void (calls next() on success or res.status() on error)
 *
 * @throws Never (catches internally and responds with 401)
 *
 * Example:
 *   const app = express();
 *   app.use('/api', authMiddleware);
 *   app.get('/api/profile', (req, res) => {
 *     console.log(req.user?.userId);
 *   });
 */
export function authMiddleware(
  req: Request,
  res: Response<ErrorResponse>,
  next: NextFunction
): void {
  // 1. Extract Authorization header (case-insensitive key)
  const authHeader = req.get('Authorization');

  if (!authHeader) {
    res.status(401).json({
      ok: false,
      code: 'MISSING_TOKEN',
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // 2. Parse Bearer scheme: "Bearer <token>"
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    res.status(401).json({
      ok: false,
      code: 'INVALID_TOKEN',
      timestamp: new Date().toISOString(),
    });
    return;
  }

  const token = parts[1];

  // 3. Validate JWT_SECRET is set (fail-fast at startup, checked by app.ts)
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    // This should never happen if config is validated at startup
    // but we log it for debugging
    console.error('[AUTH] JWT_SECRET not configured');
    res.status(500).json({
      ok: false,
      code: 'SERVER_ERROR',
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // 4. Verify and decode token
  // - algorithm must match signing (typically HS256 or RS256)
  // - expiry checked by jwt.verify (claims: exp, iat, nbf)
  const verifyOptions: VerifyOptions = {
    algorithms: ['HS256', 'RS256'], // Restrict to secure algorithms
  };

  try {
    const decoded = jwt.verify(token, secret, verifyOptions);

    // 5. Validate payload structure (paranoid: trust but verify)
    if (!isAuthPayload(decoded)) {
      res.status(401).json({
        ok: false,
        code: 'INVALID_TOKEN',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    // 6. Attach to request and call next middleware
    req.user = decoded as AuthPayload;
    next();
  } catch (err) {
    // jwt.verify throws on:
    // - Invalid signature
    // - Expired token (err.name === 'TokenExpiredError')
    // - Malformed token
    // - Algorithm mismatch

    const error = err as Error;

    // Log for debugging (structured, no token value)
    console.error('[AUTH] Token verification failed:', {
      code: error.name,
      message: error.message,
      timestamp: new Date().toISOString(),
    });

    // Return 401 (never expose reason publicly for security)
    res.status(401).json({
      ok: false,
      code: 'INVALID_TOKEN',
      timestamp: new Date().toISOString(),
    });
  }
}

/**
 * Optional: Require specific roles after authentication.
 * Compose with authMiddleware for role-based access control.
 *
 * @param allowedRoles List of roles permitted for endpoint
 * @returns Express middleware
 *
 * Example:
 *   app.delete('/api/users/:id',
 *     authMiddleware,
 *     requireRoles('admin'),
 *     deleteUserHandler
 *   );
 */
export function requireRoles(...allowedRoles: string[]) {
  return (req: Request, res: Response<ErrorResponse>, next: NextFunction): void => {
    // Must be called after authMiddleware
    if (!req.user) {
      res.status(401).json({
        ok: false,
        code: 'MISSING_TOKEN',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    // Check if user has any of the allowed roles
    const userRoles = req.user.roles || [];
    const hasRole = allowedRoles.some((role) => userRoles.includes(role));

    if (!hasRole) {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    next();
  };
}
