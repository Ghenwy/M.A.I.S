/**
 * Rate Limiting Middleware
 *
 * MAIS+ Backend Pattern: Sliding window rate limiter (in-memory, single-process).
 * Enforces 100 requests per 15 minutes per IP address.
 * Returns 429 with Retry-After header when limit exceeded.
 *
 * @version 2.0.0
 */

import type { IncomingMessage, ServerResponse } from 'http';
import { getCorrelationId } from './correlation';

/**
 * Rate limit configuration.
 */
interface RateLimitConfig {
  maxRequests: number; // Max requests per window
  windowMs: number; // Time window in milliseconds
}

/**
 * Request record for sliding window tracking.
 */
interface RequestRecord {
  timestamp: number;
}

/**
 * In-memory store for sliding window rate limiter.
 */
class RateLimitStore {
  private store: Map<string, RequestRecord[]> = new Map();

  /**
   * Record a request and return current count in window.
   * Removes expired entries before returning count.
   */
  recordRequest(key: string, now: number, windowMs: number): number {
    // Get or create list for this key
    if (!this.store.has(key)) {
      this.store.set(key, []);
    }
    const records = this.store.get(key)!;

    // Remove expired entries
    const cutoff = now - windowMs;
    const validRecords = records.filter(r => r.timestamp > cutoff);
    this.store.set(key, validRecords);

    // Add new request
    validRecords.push({ timestamp: now });

    return validRecords.length;
  }

  /**
   * Get TTL in milliseconds for oldest valid entry.
   * Returns 0 if store is empty.
   */
  getTtlMs(key: string, now: number, windowMs: number): number {
    const records = this.store.get(key) || [];
    if (records.length === 0) return 0;

    const oldest = records[0]!.timestamp;
    const ttl = oldest + windowMs - now;
    return Math.max(0, ttl);
  }

  /**
   * Clear all records for testing.
   */
  clear(): void {
    this.store.clear();
  }

  /**
   * Get count for a key (for testing).
   */
  getCount(key: string): number {
    return this.store.get(key)?.length || 0;
  }
}

/**
 * Shared store instance (single process).
 */
const store = new RateLimitStore();

/**
 * Default rate limit configuration.
 */
const DEFAULT_CONFIG: RateLimitConfig = {
  maxRequests: 100,
  windowMs: 15 * 60 * 1000 // 15 minutes
};

/**
 * Extract client IP from request.
 * Respects X-Forwarded-For header for proxy/load balancer scenarios.
 */
function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'] as string;
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

/**
 * Rate limiting middleware using sliding window algorithm.
 *
 * Sliding window: Track request timestamps in window for each IP.
 * Algorithm:
 * 1. Get current timestamp
 * 2. Remove expired entries from window (older than windowMs)
 * 3. Add current request timestamp
 * 4. If count > maxRequests, reject with 429
 * 5. Otherwise allow and return remaining count
 *
 * Returns middleware function compatible with Express/Connect style servers.
 */
export function rateLimitMiddleware(config?: Partial<RateLimitConfig>) {
  const finalConfig: RateLimitConfig = { ...DEFAULT_CONFIG, ...config };

  return (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void
  ): void => {
    try {
      const now = Date.now();
      const clientIp = getClientIp(req);
      const correlationId = getCorrelationId(req);
      const key = `rate-limit:${clientIp}`;

      // Record request and get current count
      const current = store.recordRequest(key, now, finalConfig.windowMs);

      // Check if limit exceeded
      if (current > finalConfig.maxRequests) {
        const ttlMs = store.getTtlMs(key, now, finalConfig.windowMs);
        const retryAfter = Math.ceil(ttlMs / 1000);

        // Set Retry-After header (RFC 7231)
        res.setHeader('Retry-After', Math.max(1, retryAfter).toString());
        res.setHeader('X-RateLimit-Limit', finalConfig.maxRequests.toString());
        res.setHeader('X-RateLimit-Remaining', '0');
        res.setHeader('X-RateLimit-Reset', (now + finalConfig.windowMs).toString());

        res.writeHead(429, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            error: {
              code: 'RATE_LIMIT_EXCEEDED',
              message: `Rate limit exceeded: ${finalConfig.maxRequests} requests per ${finalConfig.windowMs / 1000}s`,
              correlationId,
              retryAfter: Math.max(1, retryAfter)
            }
          })
        );

        // Log rate limit hit (structured logging: AP-BACK standard)
        console.error({
          timestamp_utc: new Date(now).toISOString(),
          correlation_id: correlationId,
          level: 'warn',
          message: 'Rate limit exceeded',
          clientIp,
          current,
          maxRequests: finalConfig.maxRequests
        });

        return;
      }

      // Request allowed: set response headers with limit info
      res.setHeader('X-RateLimit-Limit', finalConfig.maxRequests.toString());
      res.setHeader(
        'X-RateLimit-Remaining',
        Math.max(0, finalConfig.maxRequests - current).toString()
      );
      res.setHeader('X-RateLimit-Reset', (now + finalConfig.windowMs).toString());

      next();
    } catch (err) {
      // Fail open: log error but allow request
      const error = err as Error;
      const correlationId = getCorrelationId(req);

      console.error({
        timestamp_utc: new Date().toISOString(),
        correlation_id: correlationId,
        level: 'error',
        message: 'Rate limiter middleware error',
        error: error.message
      });

      // Allow request to proceed (fail open for reliability)
      next();
    }
  };
}

/**
 * Export store for testing.
 */
export { RateLimitStore };
export { store };

/**
 * Export configuration type for type-safe usage.
 */
export type { RateLimitConfig };
