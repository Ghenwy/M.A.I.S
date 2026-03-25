/**
 * Example: Express app integration with authMiddleware.
 * This file demonstrates production setup patterns.
 *
 * OWASP Top 10 2025 Compliance:
 * - A01: Broken Access Control → authMiddleware + requireRoles
 * - A04: Insecure Design → validation in middleware, fail-fast
 * - A07: Identification & Authentication Failures → JWT signature + expiry verification
 * - A09: Security Logging & Monitoring → structured logging with correlation IDs
 */

import express from 'express';
import type { Express, NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { authMiddleware, requireRoles } from './auth-middleware';
import type { AuthPayload } from './auth-middleware';

/**
 * Initialize Express app with authentication middleware.
 * MUST validate required env vars at startup (fail-fast principle).
 */
function createApp(): Express {
  const app = express();

  // ============================================================================
  // 1. SECURITY HEADERS (OWASP Secure Headers)
  // ============================================================================
  app.use(helmet());

  // ============================================================================
  // 2. REQUEST LOGGING (Structured, correlation ID)
  // ============================================================================
  app.use((req: Request, _res: Response, next: NextFunction) => {
    const correlationId = req.get('x-correlation-id') || generateId();
    (req as Request & { id?: string }).id = correlationId;

    // MUST NOT log Authorization header or token value
    console.log({
      level: 'info',
      type: 'request_received',
      method: req.method,
      path: req.path,
      correlationId,
      timestamp: new Date().toISOString(),
    });

    next();
  });

  // ============================================================================
  // 3. BODY PARSER (with limits to prevent DOS)
  // ============================================================================
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  // ============================================================================
  // 4. PUBLIC ROUTES (no auth required)
  // ============================================================================

  app.post('/auth/login', (_req: Request, res: Response) => {
    // Implementation: validate credentials, issue JWT
    // SECURITY: password hashed with Argon2id, never stored plaintext
    res.json({ token: 'jwt-token-here' });
  });

  app.post('/auth/refresh', (_req: Request, res: Response) => {
    // Implementation: rotate refresh token, issue new access token
    res.json({ token: 'new-jwt-token-here' });
  });

  app.get('/health', (_req: Request, res: Response) => {
    // Liveness probe (no auth required)
    res.json({ status: 'healthy' });
  });

  // ============================================================================
  // 5. PROTECTED ROUTES (auth required)
  // ============================================================================

  // Apply authMiddleware to all /api routes
  app.use('/api', authMiddleware);

  app.get('/api/profile', (req: Request, res: Response) => {
    // User is now authenticated: req.user exists
    const user = req.user as AuthPayload;
    res.json({
      ok: true,
      profile: {
        userId: user.userId,
        email: user.email,
      },
    });
  });

  app.post('/api/profile', (req: Request, res: Response) => {
    const user = req.user as AuthPayload;
    res.json({
      ok: true,
      message: `Profile updated for user ${user.userId}`,
    });
  });

  // ============================================================================
  // 6. ADMIN ROUTES (auth + role-based access control)
  // ============================================================================

  app.delete('/api/admin/users/:id', requireRoles('admin'), (req: Request, res: Response) => {
    // Requires: authenticated + admin role
    const user = req.user as AuthPayload;
    const targetId = req.params.id;

    res.json({
      ok: true,
      message: `User ${targetId} deleted by admin ${user.userId}`,
    });
  });

  app.post('/api/admin/roles', requireRoles('admin', 'moderator'), (_req: Request, res: Response) => {
    // Requires: authenticated + (admin OR moderator)
    res.json({ ok: true, rolesAssigned: true });
  });

  // ============================================================================
  // 7. ERROR HANDLING (centralized, never expose tokens)
  // ============================================================================

  app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
    const requestWithId = req as Request & { id?: string };
    const appError = err as Error & { code?: string };
    const correlationId = requestWithId.id || 'unknown';

    console.error({
      level: 'error',
      type: 'unhandled_error',
      code: appError.code || 'INTERNAL_ERROR',
      message: appError.message,
      correlationId,
      timestamp: new Date().toISOString(),
      // SECURITY: never log stack trace, token, or sensitive data
    });

    res.status(500).json({
      ok: false,
      code: 'INTERNAL_ERROR',
      correlationId,
      timestamp: new Date().toISOString(),
    });
  });

  // 404 handler
  app.use((req: Request, res: Response) => {
    res.status(404).json({
      ok: false,
      code: 'NOT_FOUND',
      path: req.path,
      timestamp: new Date().toISOString(),
    });
  });

  return app;
}

/**
 * Validate required environment variables at startup.
 * FAIL FAST: throw if missing (AP-BACK-DB-005).
 */
function validateConfig(): void {
  const required = ['JWT_SECRET', 'NODE_ENV'];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(`Missing required env vars: ${missing.join(', ')}`);
  }

  // Additional validation
  if ((process.env.JWT_SECRET as string).length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters');
  }

  console.log('[CONFIG] All required environment variables validated');
}

/**
 * Generate correlation ID for request tracing.
 * SECURITY: does not reveal internal structure.
 */
function generateId(): string {
  return `req-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Start server with graceful shutdown.
 * OWASP Top 10 2025: proper lifecycle management.
 */
async function start(): Promise<void> {
  try {
    // Validate config first (fail-fast)
    validateConfig();

    const app = createApp();
    const port = parseInt(process.env.PORT || '3000', 10);

    const server = app.listen(port, () => {
      console.log(`[SERVER] Listening on port ${port}`);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('[SHUTDOWN] SIGTERM received, closing server...');
      server.close(() => {
        console.log('[SHUTDOWN] Server closed');
        process.exit(0);
      });
    });
  } catch (err) {
    console.error('[STARTUP] Failed to start server:', err);
    process.exit(1);
  }
}

// Only start if run directly (not imported)
if (require.main === module) {
  start();
}

export { createApp };
