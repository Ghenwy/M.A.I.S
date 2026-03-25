/**
 * Rate Limiter Middleware Tests
 *
 * Tests cover:
 * - Happy path: requests allowed under limit
 * - Rate limit exceeded: 429 response with Retry-After
 * - Sliding window algorithm: expired entries removed, counters tracked per IP
 * - Correlation ID propagation
 * - Error handling and fail-open behavior
 *
 * In-memory implementation with no external dependencies.
 *
 * @version 3.0.0
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { IncomingMessage, ServerResponse } from 'http';
import { Socket } from 'net';
import { rateLimitMiddleware, resetStore } from '../middleware/rate-limiter';

type RateLimitRequest = IncomingMessage & {
  correlationId?: string;
};

type HeaderValue = string | string[];

interface MockResponse extends ServerResponse {
  end(chunk?: string | Buffer): this;
  getAllHeaders(): Record<string, HeaderValue>;
}

interface RateLimitErrorResponse {
  error: {
    correlationId?: string;
    code: string;
  };
}

// Force in-memory mode for all tests (no Redis dependency)
process.env.USE_REDIS_RATE_LIMIT = 'false';

/**
 * Helper to create mock IncomingMessage request.
 */
function createMockRequest(ip: string = '192.168.1.1'): RateLimitRequest {
  const socket = new Socket();
  const req = new IncomingMessage(socket);

  Object.defineProperty(req.socket, 'remoteAddress', {
    configurable: true,
    value: ip,
  });

  req.headers = {
    'x-correlation-id': `test-correlation-${Date.now()}`
  };
  req.method = 'GET';
  req.url = '/api/test';
  return req as RateLimitRequest;
}

/**
 * Helper to create mock ServerResponse.
 */
function createMockResponse(): MockResponse {
  const res = new ServerResponse(createMockRequest());
  res.statusCode = 200;

  // Mock setHeader, writeHead and end methods
  const headers: Map<string, string | string[]> = new Map();

  res.setHeader = function(name: string, value: string | string[]) {
    headers.set(name.toLowerCase(), value);
    return this;
  };

  res.getHeader = function(name: string) {
    return headers.get(name.toLowerCase());
  };

  res.writeHead = function(code: number, headersObj?: Record<string, HeaderValue>) {
    this.statusCode = code;
    if (headersObj) {
      Object.entries(headersObj).forEach(([key, value]) => {
        this.setHeader(key, value);
      });
    }
    return this;
  };

  res.end = function(chunk?: string | Buffer) {
    this.statusCode = res.statusCode || 200;
    return this;
  };

  return Object.assign(res, {
    getAllHeaders: () => Object.fromEntries(headers),
  }) as MockResponse;
}

/**
 * Test suite for rate limiter middleware.
 */
describe('Rate Limiter Middleware', () => {
  beforeEach(() => {
    resetStore();
  });

  afterEach(() => {
    resetStore();
  });

  describe('Happy Path: Requests Within Limit', () => {
    it('should allow first request and set rate limit headers', () => {
      const middleware = rateLimitMiddleware({
        maxRequests: 100,
        windowMs: 60000
      });

      const req = createMockRequest();
      const res = createMockResponse();
      const next = vi.fn();

      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(res.statusCode).not.toBe(429);
      expect(res.getHeader('x-ratelimit-limit')).toBe('100');
      expect(res.getHeader('x-ratelimit-remaining')).toBe('99');
      expect(res.getHeader('x-ratelimit-reset')).toBeDefined();
    });

    it('should allow multiple requests from same IP under limit', () => {
      const middleware = rateLimitMiddleware({
        maxRequests: 5,
        windowMs: 60000
      });

      const ip = '192.168.1.100';

      // Send 5 requests
      for (let i = 0; i < 5; i++) {
        const req = createMockRequest(ip);
        const res = createMockResponse();
        const next = vi.fn();

        middleware(req, res, next);

        expect(next).toHaveBeenCalled();
        expect(res.statusCode).not.toBe(429);
        expect(res.getHeader('x-ratelimit-remaining')).toBe(String(4 - i));
      }
    });

    it('should isolate limits per IP address', () => {
      const middleware = rateLimitMiddleware({
        maxRequests: 3,
        windowMs: 60000
      });

      // IP 1: Send 3 requests
      for (let i = 0; i < 3; i++) {
        const req = createMockRequest('192.168.1.1');
        const res = createMockResponse();
        const next = vi.fn();

        middleware(req, res, next);
        expect(next).toHaveBeenCalled();
      }

      // IP 2: Should still be under limit
      const req2 = createMockRequest('192.168.1.2');
      const res2 = createMockResponse();
      const next2 = vi.fn();

      middleware(req2, res2, next2);

      expect(next2).toHaveBeenCalled();
      expect(res2.statusCode).not.toBe(429);
      expect(res2.getHeader('x-ratelimit-remaining')).toBe('2');
    });

    it('should extract X-Forwarded-For header for proxy scenarios', () => {
      const middleware = rateLimitMiddleware({
        maxRequests: 2,
        windowMs: 60000
      });

      // First request with X-Forwarded-For
      const req1 = createMockRequest();
      req1.headers['x-forwarded-for'] = '203.0.113.1, 10.0.0.1';
      const res1 = createMockResponse();
      const next1 = vi.fn();

      middleware(req1, res1, next1);
      expect(next1).toHaveBeenCalled();

      // Second request same real IP
      const req2 = createMockRequest();
      req2.headers['x-forwarded-for'] = '203.0.113.1, 10.0.0.2';
      const res2 = createMockResponse();
      const next2 = vi.fn();

      middleware(req2, res2, next2);
      expect(next2).toHaveBeenCalled();

      // Both should use 203.0.113.1 as key, so remaining should be 0
      expect(res2.getHeader('x-ratelimit-remaining')).toBe('0');
    });
  });

  describe('Rate Limit Exceeded: 429 Response', () => {
    it('should reject request when limit exceeded and return 429', () => {
      const middleware = rateLimitMiddleware({
        maxRequests: 2,
        windowMs: 60000
      });

      const ip = '192.168.1.200';

      // Use up limit
      for (let i = 0; i < 2; i++) {
        const req = createMockRequest(ip);
        const res = createMockResponse();
        const next = vi.fn();
        middleware(req, res, next);
        expect(next).toHaveBeenCalled();
      }

      // Third request should be rejected
      const req3 = createMockRequest(ip);
      const res3 = createMockResponse();
      const next3 = vi.fn();

      middleware(req3, res3, next3);

      expect(next3).not.toHaveBeenCalled();
      expect(res3.statusCode).toBe(429);
      expect(res3.getHeader('content-type')).toBe('application/json');
    });

    it('should include Retry-After header in 429 response', () => {
      const windowMs = 60000;
      const middleware = rateLimitMiddleware({
        maxRequests: 1,
        windowMs
      });

      const ip = '192.168.1.201';

      // Use up limit
      const req1 = createMockRequest(ip);
      const res1 = createMockResponse();
      const next1 = vi.fn();
      middleware(req1, res1, next1);

      // Exceed limit
      const req2 = createMockRequest(ip);
      const res2 = createMockResponse();
      const next2 = vi.fn();

      middleware(req2, res2, next2);

      expect(res2.statusCode).toBe(429);
      const retryAfter = parseInt(res2.getHeader('retry-after') as string, 10);
      expect(retryAfter).toBeGreaterThan(0);
      expect(retryAfter).toBeLessThanOrEqual(Math.ceil(windowMs / 1000));
    });

    it('should include rate limit info headers in 429 response', () => {
      const middleware = rateLimitMiddleware({
        maxRequests: 2,
        windowMs: 60000
      });

      const ip = '192.168.1.202';

      // Use up limit
      for (let i = 0; i < 2; i++) {
        const req = createMockRequest(ip);
        const res = createMockResponse();
        const next = vi.fn();
        middleware(req, res, next);
      }

      // Exceed limit
      const req3 = createMockRequest(ip);
      const res3 = createMockResponse();
      const next3 = vi.fn();

      middleware(req3, res3, next3);

      expect(res3.getHeader('x-ratelimit-limit')).toBe('2');
      expect(res3.getHeader('x-ratelimit-remaining')).toBe('0');
      expect(res3.getHeader('x-ratelimit-reset')).toBeDefined();
    });

    it('should include correlation ID in 429 error response', () => {
      const middleware = rateLimitMiddleware({
        maxRequests: 1,
        windowMs: 60000
      });

      const ip = '192.168.1.203';
      const correlationId = 'test-correlation-123';

      // Use up limit
      const req1 = createMockRequest(ip);
      req1.headers['x-correlation-id'] = correlationId;
      req1.correlationId = correlationId;
      const res1 = createMockResponse();
      const next1 = vi.fn();
      middleware(req1, res1, next1);

      // Exceed limit and capture response body
      const req2 = createMockRequest(ip);
      req2.headers['x-correlation-id'] = correlationId;
      req2.correlationId = correlationId;
      const res2 = createMockResponse();
      const next2 = vi.fn();

      let responseBody = '';
      res2.end = function(chunk?: string | Buffer) {
        responseBody = typeof chunk === 'string' ? chunk : chunk ? chunk.toString() : '';
        this.statusCode = res2.statusCode || 200;
        return this;
      };

      middleware(req2, res2, next2);

      expect(res2.statusCode).toBe(429);
      const errorResponse = JSON.parse(responseBody) as RateLimitErrorResponse;
      expect(errorResponse.error.correlationId).toBe(correlationId);
      expect(errorResponse.error.code).toBe('RATE_LIMIT_EXCEEDED');
    });
  });

  describe('Sliding Window Algorithm', () => {
    it('should expire old requests from window', () => {
      // Arrange: use fake timers so window expiry is deterministic
      vi.useFakeTimers();

      const windowMs = 60000; // 1 minute window
      const middleware = rateLimitMiddleware({
        maxRequests: 1,
        windowMs
      });

      const ip = '192.168.1.302';

      // Act: first request — allowed
      const req1 = createMockRequest(ip);
      const res1 = createMockResponse();
      const next1 = vi.fn();
      middleware(req1, res1, next1);
      expect(next1).toHaveBeenCalled();

      // Act: second request immediately — should be rejected (within window)
      const req2 = createMockRequest(ip);
      const res2 = createMockResponse();
      const next2 = vi.fn();
      middleware(req2, res2, next2);
      expect(res2.statusCode).toBe(429);

      // Act: advance time past the full window so timestamps expire
      vi.advanceTimersByTime(windowMs + 1);

      // Act: third request after window expiry — sliding window should allow it
      const req3 = createMockRequest(ip);
      const res3 = createMockResponse();
      const next3 = vi.fn();
      middleware(req3, res3, next3);

      // Assert: expired window entries are pruned; new request passes
      expect(next3).toHaveBeenCalled();
      expect(res3.statusCode).not.toBe(429);

      vi.useRealTimers();
    });
  });

  describe('Performance and Edge Cases', () => {
    it('should execute synchronously — all 100 requests allowed under limit', () => {
      // Arrange
      const middleware = rateLimitMiddleware({
        maxRequests: 100,
        windowMs: 60000
      });
      const nextCalls: number[] = [];

      // Act — wall-clock timing assertions are AP-QA-005 flakiness source under CI load.
      // The real contract is: synchronous middleware allows all requests below the limit.
      for (let i = 0; i < 100; i++) {
        const req = createMockRequest();
        const res = createMockResponse();
        const next = vi.fn();
        middleware(req, res, next);
        if (next.mock.calls.length === 1) nextCalls.push(i);
      }

      // Assert: all 100 requests passed (synchronous contract, not wall-clock latency)
      expect(nextCalls.length).toBe(100);
    });

    it('should handle high request volume efficiently', () => {
      const middleware = rateLimitMiddleware({
        maxRequests: 1000,
        windowMs: 60000
      });

      const ip = '192.168.1.500';

      // Send many requests
      for (let i = 0; i < 500; i++) {
        const req = createMockRequest(ip);
        const res = createMockResponse();
        const next = vi.fn();
        middleware(req, res, next);
        expect(next).toHaveBeenCalled();
      }
    });
  });

  describe('Error Handling and Fail-Open Behavior', () => {
    it('should log structured errors with correlation ID', () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const middleware = rateLimitMiddleware({
        maxRequests: 1,
        windowMs: 60000
      });

      const ip = '192.168.1.600';
      const correlationId = 'test-corr-123';

      // Use up limit
      const req1 = createMockRequest(ip);
      req1.headers['x-correlation-id'] = correlationId;
      req1.correlationId = correlationId;
      const res1 = createMockResponse();
      const next1 = vi.fn();
      middleware(req1, res1, next1);

      // Exceed limit - should log
      consoleErrorSpy.mockClear();
      const req2 = createMockRequest(ip);
      req2.headers['x-correlation-id'] = correlationId;
      req2.correlationId = correlationId;
      const res2 = createMockResponse();
      const next2 = vi.fn();
      middleware(req2, res2, next2);

      expect(consoleErrorSpy).toHaveBeenCalled();

      // Verify structured logging — args are JSON strings since fix 5.5
      const calls = consoleErrorSpy.mock.calls;
      const errorLog = calls.find(call => {
        const arg = call[0];
        if (typeof arg !== 'string') return false;
        try {
          const parsed = JSON.parse(arg);
          return parsed.timestamp_utc && parsed.correlation_id && parsed.level && parsed.message;
        } catch {
          return false;
        }
      });

      expect(errorLog).toBeDefined();
      const errorEntry = errorLog?.[0];
      expect(typeof errorEntry).toBe('string');
      if (typeof errorEntry !== 'string') {
        throw new Error('Expected structured JSON log entry');
      }
      const parsed = JSON.parse(errorEntry) as {
        level?: string;
        correlation_id?: string;
      };
      expect(parsed.level).toBe('warn');
      expect(parsed.correlation_id).toBe(correlationId);

      consoleErrorSpy.mockRestore();
    });

    it('should handle request with missing correlation ID gracefully', () => {
      const middleware = rateLimitMiddleware({
        maxRequests: 100,
        windowMs: 60000
      });

      const req = createMockRequest();
      delete req.headers['x-correlation-id'];
      req.correlationId = undefined;
      const res = createMockResponse();
      const next = vi.fn();

      // Should not throw
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });
  });

  describe('Edge Cases and Boundary Conditions', () => {
    it('should handle remaining count as zero when exceeded', () => {
      const middleware = rateLimitMiddleware({
        maxRequests: 2,
        windowMs: 60000
      });

      const ip = '192.168.1.400';
      let allowedCount = 0;

      // Make 3 requests (1 over limit)
      for (let i = 0; i < 3; i++) {
        const req = createMockRequest(ip);
        const res = createMockResponse();
        const next = vi.fn();

        middleware(req, res, next);

        if (i < 2) {
          expect(next).toHaveBeenCalled();
          expect(res.statusCode).not.toBe(429);
          allowedCount++;
        } else {
          expect(next).not.toHaveBeenCalled();
          expect(res.statusCode).toBe(429);
          // Remaining should be 0, not negative
          expect(res.getHeader('x-ratelimit-remaining')).toBe('0');
        }
      }

      expect(allowedCount).toBe(2);
    });

    it('should initialize with default 15-minute window', () => {
      // Arrange: snapshot time BEFORE middleware call
      const beforeMs = Date.now();
      const middleware = rateLimitMiddleware({
        maxRequests: 100
        // windowMs not provided - should default to 15 minutes
      });

      const req = createMockRequest();
      const res = createMockResponse();
      const next = vi.fn();

      middleware(req, res, next);
      const afterMs = Date.now();

      // Assert: reset time is within the [before + window, after + window] range
      const resetTime = parseInt(res.getHeader('x-ratelimit-reset') as string, 10);
      const expectedWindow = 15 * 60 * 1000;
      // Lower bound: recorded before the call
      expect(resetTime).toBeGreaterThanOrEqual(beforeMs + expectedWindow);
      // Upper bound: recorded after the call
      expect(resetTime).toBeLessThanOrEqual(afterMs + expectedWindow);
    });

    it('should support zero-limit configuration (reject all)', () => {
      const middleware = rateLimitMiddleware({
        maxRequests: 0,
        windowMs: 60000
      });

      const req = createMockRequest();
      const res = createMockResponse();
      const next = vi.fn();

      middleware(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(res.statusCode).toBe(429);
    });
  });

  describe('Request Isolation', () => {
    it('should call next() only for allowed requests', () => {
      const middleware = rateLimitMiddleware({
        maxRequests: 100,
        windowMs: 60000
      });

      const req = createMockRequest();
      const res = createMockResponse();
      const next = vi.fn();

      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(next).toHaveBeenCalledTimes(1);
    });

    it('should not call next() when rate limited', () => {
      const middleware = rateLimitMiddleware({
        maxRequests: 0,
        windowMs: 60000
      });

      const req = createMockRequest();
      const res = createMockResponse();
      const next = vi.fn();

      middleware(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(res.statusCode).toBe(429);
    });
  });

  describe('Per-Endpoint Limits', () => {
    it('should support per-endpoint configuration', () => {
      const apiMiddleware = rateLimitMiddleware({
        maxRequests: 10,
        windowMs: 60000,
        endpoint: 'api'
      });

      const uploadMiddleware = rateLimitMiddleware({
        maxRequests: 2,
        windowMs: 60000,
        endpoint: 'upload'
      });

      const ip = '192.168.1.700';

      // Use API limit
      for (let i = 0; i < 10; i++) {
        const req = createMockRequest(ip);
        const res = createMockResponse();
        const next = vi.fn();
        apiMiddleware(req, res, next);
        expect(next).toHaveBeenCalled();
      }

      // Upload endpoint should still work (separate counter)
      for (let i = 0; i < 2; i++) {
        const req = createMockRequest(ip);
        const res = createMockResponse();
        const next = vi.fn();
        uploadMiddleware(req, res, next);
        expect(next).toHaveBeenCalled();
      }

      // Third upload should fail
      const req = createMockRequest(ip);
      const res = createMockResponse();
      const next = vi.fn();
      uploadMiddleware(req, res, next);
      expect(next).not.toHaveBeenCalled();
      expect(res.statusCode).toBe(429);
    });
  });
});
