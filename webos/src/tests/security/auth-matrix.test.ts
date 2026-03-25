/**
 * F8 Auth Matrix — Authorization boundary verification
 *
 * Tests JWT middleware enforcement for WebOS API route groups.
 * Documents the intended endpoint × role × expected HTTP status matrix.
 *
 * ARCHITECTURE NOTE (C-01):
 * JWT auth middleware exists (jwt-auth.ts) but is NOT yet wired to the
 * main router (vite-fs-plugin.ts). These tests validate the middleware
 * in isolation and document the INTENDED authorization posture.
 * C-01 remediation will wire the middleware to enforced route groups.
 *
 * Route classification:
 *   PUBLIC      — no auth required (system health, CSRF bootstrap)
 *   PROTECTED   — requires valid Bearer JWT
 *
 * BDD/AAA pattern throughout.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'node:http';

// ─── Test helpers ──────────────────────────────────────────────────────────────

interface MockRequest extends Partial<IncomingMessage> {
  headers: Record<string, string>;
  method?: string;
  url?: string;
  id?: string;
}

interface MockResponse {
  statusCode: number;
  body: unknown;
  status: (code: number) => MockResponse;
  json: (data: unknown) => MockResponse;
  end: (data?: string) => void;
  setHeader: (name: string, value: string) => void;
  getHeader: (name: string) => string | undefined;
  _headers: Record<string, string>;
}

function makeReq(overrides: Partial<MockRequest> = {}): MockRequest {
  return {
    headers: {},
    method: 'GET',
    url: '/api/test',
    ...overrides,
  };
}

function makeRes(): MockResponse {
  const res: MockResponse = {
    statusCode: 200,
    body: null,
    _headers: {},
    status(code) { res.statusCode = code; return res; },
    json(data) { res.body = data; return res; },
    end(data) { if (data) res.body = data; },
    setHeader(name, value) { res._headers[name.toLowerCase()] = value; },
    getHeader(name) { return res._headers[name.toLowerCase()]; },
  };
  return res;
}

// ─── Authorization matrix (documentation) ─────────────────────────────────────

/**
 * API Route Authorization Matrix
 *
 * Columns: endpoint | HTTP method | auth_required | expected_unauth | notes
 */
const AUTH_MATRIX = [
  // PUBLIC routes — no auth required
  { endpoint: '/api/csrf-token',            method: 'GET',  auth: false, unauth_status: 200, note: 'CSRF bootstrap — must be public' },
  { endpoint: '/api/system/health',         method: 'GET',  auth: false, unauth_status: 200, note: 'Health check — monitoring/k8s probe' },
  { endpoint: '/api/system/metrics',        method: 'GET',  auth: false, unauth_status: 200, note: 'Metrics — public dashboard' },

  // PROTECTED routes — require JWT (C-01: not yet wired)
  { endpoint: '/api/fs/list',               method: 'GET',  auth: true,  unauth_status: 401, note: 'Filesystem read — MUST require auth (C-02/C-03)' },
  { endpoint: '/api/fs/read',               method: 'GET',  auth: true,  unauth_status: 401, note: 'Filesystem read — MUST require auth' },
  { endpoint: '/api/fs/write',              method: 'POST', auth: true,  unauth_status: 401, note: 'Filesystem write — MUST require auth + CSRF' },
  { endpoint: '/api/fs/delete',             method: 'POST', auth: true,  unauth_status: 401, note: 'Filesystem delete — MUST require auth (C-04)' },
  { endpoint: '/api/shell/exec',            method: 'POST', auth: true,  unauth_status: 401, note: 'Shell exec — critical, MUST require auth' },
  { endpoint: '/api/shell/stream',          method: 'POST', auth: true,  unauth_status: 401, note: 'Shell stream SSE — critical, MUST require auth' },
  { endpoint: '/api/plan/list',             method: 'GET',  auth: true,  unauth_status: 401, note: 'Plan read — requires auth' },
  { endpoint: '/api/plan/status',           method: 'PATCH',auth: true,  unauth_status: 401, note: 'Plan mutation — requires auth' },
  { endpoint: '/api/plan/delete',           method: 'POST', auth: true,  unauth_status: 401, note: 'Plan delete — requires auth' },
  { endpoint: '/api/agent-studio/summary',  method: 'GET',  auth: true,  unauth_status: 401, note: 'Agent studio — requires auth' },
  { endpoint: '/api/users',                 method: 'POST', auth: true,  unauth_status: 401, note: 'User creation — requires auth' },
  { endpoint: '/api/zai/messages',          method: 'POST', auth: true,  unauth_status: 401, note: 'ZAI proxy — requires auth (H-07)' },
  { endpoint: '/api/session/intelligence',  method: 'GET',  auth: true,  unauth_status: 401, note: 'Session intel — requires auth' },
  { endpoint: '/api/system/mais-root',      method: 'GET',  auth: true,  unauth_status: 401, note: 'Server path — MUST NOT expose (C-08)' },
] as const;

// ─── JWT Secret setup ──────────────────────────────────────────────────────────

const TEST_SECRET = 'test-secret-for-unit-tests-minimum-32-chars-long';

function generateTestToken(payload: Record<string, unknown> = {}): string {
  // Build a minimal JWT manually for testing
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT', kid: '1' })).toString('base64url');
  const defaultPayload = {
    sub: 'test-user-001',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
    jti: 'test-jti-001',
    ...payload,
  };
  const body = Buffer.from(JSON.stringify(defaultPayload)).toString('base64url');

  const { createHmac } = require('crypto');
  const sig = createHmac('sha256', TEST_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');

  return `${header}.${body}.${sig}`;
}

// ─── Test suites ───────────────────────────────────────────────────────────────

describe('Auth Matrix — route classification', () => {
  it('should have exactly 3 public routes', () => {
    const publicRoutes = AUTH_MATRIX.filter(r => !r.auth);
    expect(publicRoutes).toHaveLength(3);
    expect(publicRoutes.map(r => r.endpoint)).toContain('/api/csrf-token');
    expect(publicRoutes.map(r => r.endpoint)).toContain('/api/system/health');
    expect(publicRoutes.map(r => r.endpoint)).toContain('/api/system/metrics');
  });

  it('should classify filesystem routes as protected', () => {
    const fsRoutes = AUTH_MATRIX.filter(r => r.endpoint.startsWith('/api/fs/'));
    expect(fsRoutes.every(r => r.auth)).toBe(true);
  });

  it('should classify shell routes as protected', () => {
    const shellRoutes = AUTH_MATRIX.filter(r => r.endpoint.startsWith('/api/shell/'));
    expect(shellRoutes.every(r => r.auth)).toBe(true);
  });

  it('should flag /api/system/mais-root as protected (C-08 — no server path exposure)', () => {
    const route = AUTH_MATRIX.find(r => r.endpoint === '/api/system/mais-root');
    expect(route).toBeDefined();
    expect(route?.auth).toBe(true);
  });
});

describe('JWT Middleware — missing Authorization header', () => {
  let middleware: Awaited<ReturnType<typeof import('../../server/middleware/jwt-auth').createJwtAuthMiddleware>>;

  beforeEach(async () => {
    process.env.JWT_SECRET = TEST_SECRET;
    const { createJwtAuthMiddleware } = await import('../../server/middleware/jwt-auth');
    middleware = createJwtAuthMiddleware();
  });

  afterEach(() => {
    delete process.env.JWT_SECRET;
    delete process.env.JWT_SECRET_SECONDARY;
    vi.resetModules();
  });

  it('should return 401 when Authorization header is absent', async () => {
    // Arrange
    const req = makeReq({ headers: {} });
    const res = makeRes();
    const next = vi.fn();

    // Act
    await middleware(req as unknown as IncomingMessage, res as unknown as ServerResponse, next);

    // Assert
    expect(res.statusCode).toBe(401);
    expect(res.body).toMatchObject({ ok: false, code: 'MISSING_TOKEN' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 when Authorization uses non-Bearer scheme', async () => {
    // Arrange
    const req = makeReq({ headers: { authorization: 'Basic dXNlcjpwYXNz' } });
    const res = makeRes();
    const next = vi.fn();

    // Act
    await middleware(req as unknown as IncomingMessage, res as unknown as ServerResponse, next);

    // Assert
    expect(res.statusCode).toBe(401);
    expect((res.body as Record<string, unknown>).ok).toBe(false);
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 for Bearer with empty token value', async () => {
    // Arrange
    const req = makeReq({ headers: { authorization: 'Bearer ' } });
    const res = makeRes();
    const next = vi.fn();

    // Act
    await middleware(req as unknown as IncomingMessage, res as unknown as ServerResponse, next);

    // Assert
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('JWT Middleware — invalid tokens', () => {
  let middleware: Awaited<ReturnType<typeof import('../../server/middleware/jwt-auth').createJwtAuthMiddleware>>;

  beforeEach(async () => {
    process.env.JWT_SECRET = TEST_SECRET;
    const { createJwtAuthMiddleware } = await import('../../server/middleware/jwt-auth');
    middleware = createJwtAuthMiddleware();
  });

  afterEach(() => {
    delete process.env.JWT_SECRET;
    vi.resetModules();
  });

  it('should return 401 for malformed JWT (not 3 parts)', async () => {
    // Arrange
    const req = makeReq({ headers: { authorization: 'Bearer not.a.valid.jwt.parts' } });
    const res = makeRes();
    const next = vi.fn();

    // Act
    await middleware(req as unknown as IncomingMessage, res as unknown as ServerResponse, next);

    // Assert
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 for token signed with wrong secret', async () => {
    // Arrange: token signed with different secret
    const wrongSecret = 'wrong-secret-for-testing-minimum-32-characters-long';
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT', kid: '1' })).toString('base64url');
    const body = Buffer.from(JSON.stringify({
      sub: 'attacker',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    })).toString('base64url');
    const { createHmac } = require('crypto');
    const sig = createHmac('sha256', wrongSecret).update(`${header}.${body}`).digest('base64url');
    const badToken = `${header}.${body}.${sig}`;

    const req = makeReq({ headers: { authorization: `Bearer ${badToken}` } });
    const res = makeRes();
    const next = vi.fn();

    // Act
    await middleware(req as unknown as IncomingMessage, res as unknown as ServerResponse, next);

    // Assert
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 for expired token', async () => {
    // Arrange: token with exp in the past
    const expiredToken = generateTestToken({
      iat: Math.floor(Date.now() / 1000) - 7200,
      exp: Math.floor(Date.now() / 1000) - 3600, // expired 1 hour ago
    });
    const req = makeReq({ headers: { authorization: `Bearer ${expiredToken}` } });
    const res = makeRes();
    const next = vi.fn();

    // Act
    await middleware(req as unknown as IncomingMessage, res as unknown as ServerResponse, next);

    // Assert
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('JWT Middleware — valid token', () => {
  let middleware: Awaited<ReturnType<typeof import('../../server/middleware/jwt-auth').createJwtAuthMiddleware>>;

  beforeEach(async () => {
    process.env.JWT_SECRET = TEST_SECRET;
    const { createJwtAuthMiddleware } = await import('../../server/middleware/jwt-auth');
    middleware = createJwtAuthMiddleware();
  });

  afterEach(() => {
    delete process.env.JWT_SECRET;
    vi.resetModules();
  });

  it('should call next() and attach user to request for valid JWT', async () => {
    // Arrange
    const token = generateTestToken({ sub: 'user-abc-123', email: 'test@example.com' });
    const req = makeReq({ headers: { authorization: `Bearer ${token}` } });
    const res = makeRes();
    const next = vi.fn();

    // Act
    await middleware(req as unknown as IncomingMessage, res as unknown as ServerResponse, next);

    // Assert
    expect(next).toHaveBeenCalledOnce();
    expect(res.statusCode).toBe(200); // not modified by middleware
    expect((req as unknown as { user?: { sub: string } }).user).toBeDefined();
    expect((req as unknown as { user?: { sub: string } }).user?.sub).toBe('user-abc-123');
  });
});

describe('JWT Middleware — key rotation (secondary secret)', () => {
  const SECONDARY_SECRET = 'secondary-secret-for-rotation-minimum-32-chars-long';

  afterEach(() => {
    delete process.env.JWT_SECRET;
    delete process.env.JWT_SECRET_SECONDARY;
    vi.resetModules();
  });

  it('should accept token signed with secondary secret during rotation', async () => {
    // Arrange: primary + secondary, token signed with secondary (kid=2)
    process.env.JWT_SECRET = TEST_SECRET;
    process.env.JWT_SECRET_SECONDARY = SECONDARY_SECRET;

    const { createJwtAuthMiddleware } = await import('../../server/middleware/jwt-auth');
    const middleware = createJwtAuthMiddleware();

    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT', kid: '2' })).toString('base64url');
    const body = Buffer.from(JSON.stringify({
      sub: 'user-rotation',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
      jti: 'jti-rotation-test',
    })).toString('base64url');
    const { createHmac } = require('crypto');
    const sig = createHmac('sha256', SECONDARY_SECRET).update(`${header}.${body}`).digest('base64url');
    const rotationToken = `${header}.${body}.${sig}`;

    const req = makeReq({ headers: { authorization: `Bearer ${rotationToken}` } });
    const res = makeRes();
    const next = vi.fn();

    // Act
    await middleware(req as unknown as IncomingMessage, res as unknown as ServerResponse, next);

    // Assert — secondary key accepted, rotation in progress
    expect(next).toHaveBeenCalledOnce();
  });
});

describe('JWT Middleware — fail-fast configuration', () => {
  afterEach(() => {
    delete process.env.JWT_SECRET;
    vi.resetModules();
  });

  it('should throw at initialization if JWT_SECRET is missing', async () => {
    // Arrange
    delete process.env.JWT_SECRET;
    const { createJwtAuthMiddleware } = await import('../../server/middleware/jwt-auth');

    // Act & Assert — fail fast (GEN-CONFIG-001)
    expect(() => createJwtAuthMiddleware()).toThrow(/JWT_SECRET/);
  });

  it('should throw at initialization if JWT_SECRET is too short', async () => {
    // Arrange
    process.env.JWT_SECRET = 'too-short'; // < 32 chars
    const { createJwtAuthMiddleware } = await import('../../server/middleware/jwt-auth');

    // Act & Assert
    expect(() => createJwtAuthMiddleware()).toThrow(/too short/i);
  });
});
