/**
 * Unit tests for JWT authentication middleware.
 *
 * Coverage:
 *   - Happy path: valid token → req.user attached, next() called
 *   - Missing header → 401 with MISSING_TOKEN code
 *   - Invalid signature → 401 with INVALID_TOKEN code
 *   - Expired token → 401 with INVALID_TOKEN code
 *   - Malformed token → 401 with INVALID_TOKEN code
 *   - Environment config → JWT_SECRET required
 *
 * MAIS+ Testing: no snapshots on business logic, field-specific assertions.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as crypto from 'node:crypto';
import type { ServerResponse } from 'node:http';
import { createJwtAuthMiddleware, JwtPayload, isAuthenticatedRequest } from '../jwt-auth';

interface MockRequest {
  headers: Record<string, string>;
  id?: string;
  user?: JwtPayload;
  correlationId?: string;
}

interface MockResponse {
  statusCode: number;
  jsonData: unknown;
  status(code: number): MockResponse;
  json(data: unknown): MockResponse;
  writeHead(code: number, headers: Record<string, string>): MockResponse;
  end(data?: string): MockResponse;
}

/**
 * Helper: create valid JWT token for testing.
 * Signs with HMAC-SHA256 (same as production).
 */
function createValidToken(
  payload: Record<string, unknown>,
  secret: string,
  overrideAlgo = 'HS256'
): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    iat: now,
    exp: now + 3600, // 1 hour expiry
    ...payload,
  };

  const headerB64 = Buffer.from(JSON.stringify({ alg: overrideAlgo, typ: 'JWT' })).toString('base64url');
  const payloadB64 = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');

  const message = `${headerB64}.${payloadB64}`;
  const signature = crypto.createHmac('sha256', secret).update(message).digest('base64url');

  return `${message}.${signature}`;
}

/**
 * Helper: create expired token.
 */
function createExpiredToken(payload: Record<string, unknown>, secret: string): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    iat: now - 7200, // 2 hours ago
    exp: now - 3600, // 1 hour ago (expired)
    ...payload,
  };

  const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payloadB64 = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');

  const message = `${headerB64}.${payloadB64}`;
  const signature = crypto.createHmac('sha256', secret).update(message).digest('base64url');

  return `${message}.${signature}`;
}

describe('JWT Auth Middleware (BACK-04)', () => {
  const JWT_SECRET = 'test-secret-key-at-least-32-characters-long-for-safety-12345';
  let middleware: ReturnType<typeof createJwtAuthMiddleware>;
  let mockReq: MockRequest;
  let mockRes: MockResponse;
  let nextCalled: boolean;

  beforeEach(() => {
    process.env.JWT_SECRET = JWT_SECRET;
    middleware = createJwtAuthMiddleware();
    nextCalled = false;

    mockReq = {
      headers: {},
      id: 'test-correlation-id',
    };

    mockRes = {
      statusCode: 200,
      jsonData: null,
      status(this: MockResponse, code: number) {
        this.statusCode = code;
        return this;
      },
      json(this: MockResponse, data: unknown) {
        this.jsonData = data;
        return this;
      },
      writeHead(this: MockResponse, code: number, headers: Record<string, string>) {
        this.statusCode = code;
        return this;
      },
      end(this: MockResponse, data?: string) {
        if (data) {
          this.jsonData = JSON.parse(data);
        }
        return this;
      },
    } as MockResponse;
  });

  afterEach(() => {
    delete process.env.JWT_SECRET;
  });

  // --- Happy Path ---

  it('should attach user payload to req.user on valid token', () => {
    const payload = { sub: 'user-123', role: 'admin' };
    const token = createValidToken(payload, JWT_SECRET);

    (mockReq as any).headers = { authorization: `Bearer ${token}` };
    const next = () => {
      nextCalled = true;
    };

    middleware(mockReq, mockRes, next);

    expect(nextCalled).toBe(true);
    expect((mockReq as any).user).toBeDefined();
    expect((mockReq as any).user.sub).toBe('user-123');
    expect((mockReq as any).user.role).toBe('admin');
  });

  it('should call next() on valid token', () => {
    const payload = { sub: 'user-456', email: 'test@example.com' };
    const token = createValidToken(payload, JWT_SECRET);

    (mockReq as any).headers = { authorization: `Bearer ${token}` };
    const next = () => {
      nextCalled = true;
    };

    middleware(mockReq, mockRes, next);

    expect(nextCalled).toBe(true);
  });

  it('should include iat and exp in user payload', () => {
    const payload = { sub: 'user-789' };
    const token = createValidToken(payload, JWT_SECRET);

    (mockReq as any).headers = { authorization: `Bearer ${token}` };
    const next = () => {
      nextCalled = true;
    };

    middleware(mockReq, mockRes, next);

    const user = (mockReq as any).user;
    expect(typeof user.iat).toBe('number');
    expect(typeof user.exp).toBe('number');
    expect(user.exp).toBeGreaterThan(user.iat);
  });

  // --- Missing Header ---

  it('should return 401 MISSING_TOKEN when Authorization header absent', () => {
    (mockReq as any).headers = {};
    const next = () => {
      nextCalled = true;
    };

    middleware(mockReq, mockRes, next);

    expect(nextCalled).toBe(false);
    expect((mockRes as any).statusCode).toBe(401);
    expect((mockRes as any).jsonData.ok).toBe(false);
    expect((mockRes as any).jsonData.code).toBe('MISSING_TOKEN');
  });

  it('should return 401 MISSING_TOKEN when Authorization header empty', () => {
    (mockReq as any).headers = { authorization: '' };
    const next = () => {
      nextCalled = true;
    };

    middleware(mockReq, mockRes, next);

    expect(nextCalled).toBe(false);
    expect((mockRes as any).statusCode).toBe(401);
    expect((mockRes as any).jsonData.code).toBe('MISSING_TOKEN');
  });

  it('should return 401 MISSING_TOKEN for malformed Bearer (no space)', () => {
    (mockReq as any).headers = { authorization: 'BearerINVALID' };
    const next = () => {
      nextCalled = true;
    };

    middleware(mockReq, mockRes, next);

    expect(nextCalled).toBe(false);
    expect((mockRes as any).statusCode).toBe(401);
    expect((mockRes as any).jsonData.code).toBe('MISSING_TOKEN');
  });

  it('should return 401 MISSING_TOKEN when token part empty', () => {
    (mockReq as any).headers = { authorization: 'Bearer ' };
    const next = () => {
      nextCalled = true;
    };

    middleware(mockReq, mockRes, next);

    expect(nextCalled).toBe(false);
    expect((mockRes as any).statusCode).toBe(401);
    expect((mockRes as any).jsonData.code).toBe('MISSING_TOKEN');
  });

  // --- Invalid Signature ---

  it('should return 401 INVALID_TOKEN on signature mismatch', () => {
    const payload = { sub: 'user-123' };
    const token = createValidToken(payload, JWT_SECRET);
    const [header, payload_b64, sig] = token.split('.');
    const wrongToken = `${header}.${payload_b64}.WRONG_SIGNATURE`;

    (mockReq as any).headers = { authorization: `Bearer ${wrongToken}` };
    const next = () => {
      nextCalled = true;
    };

    middleware(mockReq, mockRes, next);

    expect(nextCalled).toBe(false);
    expect((mockRes as any).statusCode).toBe(401);
    expect((mockRes as any).jsonData.code).toBe('INVALID_TOKEN');
  });

  // --- Expired Token ---

  it('should return 401 INVALID_TOKEN on expired token', () => {
    const payload = { sub: 'user-123' };
    const token = createExpiredToken(payload, JWT_SECRET);

    (mockReq as any).headers = { authorization: `Bearer ${token}` };
    const next = () => {
      nextCalled = true;
    };

    middleware(mockReq, mockRes, next);

    expect(nextCalled).toBe(false);
    expect((mockRes as any).statusCode).toBe(401);
    expect((mockRes as any).jsonData.code).toBe('INVALID_TOKEN');
  });

  // --- Malformed Token ---

  it('should return 401 INVALID_TOKEN on malformed token (missing parts)', () => {
    (mockReq as any).headers = { authorization: 'Bearer header.payload' };
    const next = () => {
      nextCalled = true;
    };

    middleware(mockReq, mockRes, next);

    expect(nextCalled).toBe(false);
    expect((mockRes as any).statusCode).toBe(401);
    expect((mockRes as any).jsonData.code).toBe('INVALID_TOKEN');
  });

  it('should return 401 INVALID_TOKEN on malformed payload JSON', () => {
    const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const badPayloadB64 = Buffer.from('not valid json').toString('base64url');

    const message = `${headerB64}.${badPayloadB64}`;
    const signature = crypto.createHmac('sha256', JWT_SECRET).update(message).digest('base64url');
    const token = `${message}.${signature}`;

    (mockReq as any).headers = { authorization: `Bearer ${token}` };
    const next = () => {
      nextCalled = true;
    };

    middleware(mockReq, mockRes, next);

    expect(nextCalled).toBe(false);
    expect((mockRes as any).statusCode).toBe(401);
    expect((mockRes as any).jsonData.code).toBe('INVALID_TOKEN');
  });

  // --- Config Validation ---

  it('should throw error if JWT_SECRET not set', () => {
    delete process.env.JWT_SECRET;

    expect(() => {
      createJwtAuthMiddleware();
    }).toThrow('JWT_SECRET environment variable not set');
  });

  it('should throw error if JWT_SECRET too short', () => {
    process.env.JWT_SECRET = 'short-secret';

    expect(() => {
      createJwtAuthMiddleware();
    }).toThrow('JWT_SECRET too short');
  });

  // --- Type Guards ---

  it('should validate authenticated request with isAuthenticatedRequest', () => {
    const payload = { sub: 'user-123' };
    const token = createValidToken(payload, JWT_SECRET);

    (mockReq as any).headers = { authorization: `Bearer ${token}` };
    const next = () => {
      nextCalled = true;
    };

    middleware(mockReq, mockRes, next);

    const isAuth = isAuthenticatedRequest(mockReq as any);
    expect(isAuth).toBe(true);
  });

  it('should return false for request without user in isAuthenticatedRequest', () => {
    const req = { headers: {} } as any;
    const isAuth = isAuthenticatedRequest(req);
    expect(!isAuth).toBe(true);
  });

  // --- Edge Cases ---

  it('should handle extra whitespace in Bearer header', () => {
    const payload = { sub: 'user-123' };
    const token = createValidToken(payload, JWT_SECRET);

    (mockReq as any).headers = { authorization: `Bearer  ${token}  ` };
    const next = () => {
      nextCalled = true;
    };

    middleware(mockReq, mockRes, next);

    // Expects token to be trimmed internally
    expect(nextCalled).toBe(true);
    expect((mockReq as any).user).toBeDefined();
  });

  it('should preserve correlation ID on error', () => {
    (mockReq as any).headers = {};
    (mockReq as any).id = 'custom-correlation-123';
    const next = () => {
      nextCalled = true;
    };

    middleware(mockReq, mockRes, next);

    // Verify correlation ID preserved in req
    expect((mockReq as any).correlationId).toBe('custom-correlation-123');
  });
});
