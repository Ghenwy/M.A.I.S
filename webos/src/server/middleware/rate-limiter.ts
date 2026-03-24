/**
 * Rate Limiting Middleware
 *
 * MAIS+ Backend Pattern: Sliding window rate limiter with Redis backing.
 * Enforces 100 requests per 15 minutes per IP address.
 * Returns 429 with Retry-After header when limit exceeded.
 *
 * Features:
 * - Redis INCR/EXPIRE for distributed deployments
 * - Graceful fallback to in-memory if Redis unavailable
 * - Circuit breaker for Redis connection failures
 * - Per-endpoint configuration support
 *
 * @version 3.0.0
 */

import type { IncomingMessage, ServerResponse } from 'http';
import { getCorrelationId } from './correlation';
import type { RedisClient } from '../redis-client.js';

/**
 * Rate limit configuration.
 */
interface RateLimitConfig {
  maxRequests: number; // Max requests per window
  windowMs: number; // Time window in milliseconds
  endpoint?: string; // Optional endpoint identifier for per-endpoint limits
}

/**
 * Request record for sliding window tracking (fallback).
 */
interface RequestRecord {
  timestamp: number;
}

/**
 * Circuit breaker state for Redis connection.
 */
enum CircuitState {
  CLOSED = 'closed', // Normal operation
  OPEN = 'open', // Redis failing, using fallback
  HALF_OPEN = 'half_open' // Testing recovery
}

/**
 * Circuit breaker configuration.
 */
interface CircuitBreakerConfig {
  failureThreshold: number; // Failures before opening
  resetTimeoutMs: number; // Time before half-open
  halfOpenMaxCalls: number; // Max calls in half-open state
}

/**
 * Redis-backed rate limit store with circuit breaker.
 * Falls back to in-memory Map when Redis unavailable.
 */
class RateLimitStore {
  private fallbackStore: Map<string, RequestRecord[]> = new Map();
  private redisClient: RedisClient | null = null;
  private redisMode: 'sync' | 'async' = 'sync'; // sync = fallback only, async = Redis enabled

  // Circuit breaker state
  private circuitState: CircuitState = CircuitState.CLOSED;
  private failureCount: number = 0;
  private lastFailureTime: number = 0;
  private halfOpenCallCount: number = 0;

  // Circuit breaker config (MAIS+ backend pattern)
  private readonly circuitConfig: CircuitBreakerConfig = {
    failureThreshold: 5,
    resetTimeoutMs: 30000, // 30 seconds
    halfOpenMaxCalls: 3
  };

  constructor(redisClient: RedisClient | null, useRedis: boolean) {
    this.redisClient = redisClient;
    this.redisMode = useRedis && redisClient !== null ? 'async' : 'sync';
  }

  /**
   * Check if circuit is open (Redis should be bypassed).
   */
  private isCircuitOpen(): boolean {
    if (this.circuitState === CircuitState.OPEN) {
      const now = Date.now();
      if (now - this.lastFailureTime > this.circuitConfig.resetTimeoutMs) {
        this.circuitState = CircuitState.HALF_OPEN;
        this.halfOpenCallCount = 0;
        return false;
      }
      return true;
    }
    return false;
  }

  /**
   * Record Redis failure and update circuit breaker.
   */
  private recordFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.failureCount >= this.circuitConfig.failureThreshold) {
      this.circuitState = CircuitState.OPEN;
      console.error(JSON.stringify({
        timestamp_utc: new Date().toISOString(),
        level: 'warn',
        message: 'Rate limiter circuit breaker opened - using fallback',
        failureCount: this.failureCount
      }));
    }
  }

  /**
   * Record Redis success and update circuit breaker.
   */
  private recordSuccess(): void {
    this.failureCount = 0;

    if (this.circuitState === CircuitState.HALF_OPEN) {
      this.halfOpenCallCount++;
      if (this.halfOpenCallCount >= this.circuitConfig.halfOpenMaxCalls) {
        this.circuitState = CircuitState.CLOSED;
        console.error(JSON.stringify({
          timestamp_utc: new Date().toISOString(),
          level: 'info',
          message: 'Rate limiter circuit breaker closed - Redis recovered'
        }));
      }
    }
  }

  /**
   * Record request using Redis INCR with sliding window.
   * Returns current count or -1 if Redis fails (fallback triggers).
   */
  private async recordRedis(key: string, windowSec: number): Promise<number> {
    if (!this.redisClient || this.redisMode === 'sync') {
      return -1; // Signal to use fallback
    }

    if (this.isCircuitOpen()) {
      return -1; // Circuit open - use fallback
    }

    try {
      const result = await this.redisClient.incr(key);

      // Set TTL on first request (new key)
      if (result.isNew) {
        await this.redisClient.setex(key, windowSec, '1');
      }

      this.recordSuccess();
      return result.current;
    } catch (err) {
      const error = err as Error;
      console.error(JSON.stringify({
        timestamp_utc: new Date().toISOString(),
        level: 'warn',
        message: 'Redis rate limit failed, using fallback',
        error: error.message
      }));
      this.recordFailure();
      return -1;
    }
  }

  /**
   * Record a request and return current count in window.
   * Sync version: uses in-memory only (for tests/dev).
   */
  recordRequestSync(key: string, now: number, windowMs: number): number {
    // Always use in-memory for sync mode
    return this.recordInMemory(key, now, windowMs);
  }

  /**
   * Record a request and return current count in window.
   * Async version: tries Redis first, falls back to in-memory if unavailable.
   */
  async recordRequest(key: string, now: number, windowMs: number): Promise<number> {
    const windowSec = Math.ceil(windowMs / 1000);

    // Try Redis if enabled and available
    if (this.redisMode === 'async') {
      const redisCount = await this.recordRedis(key, windowSec);
      if (redisCount >= 0) {
        return redisCount;
      }
      // Fall through to in-memory
    }

    // Fallback: in-memory sliding window
    return this.recordInMemory(key, now, windowMs);
  }

  /**
   * In-memory sliding window implementation (fallback).
   */
  private recordInMemory(key: string, now: number, windowMs: number): number {
    const records = this.fallbackStore.get(key) ?? [];
    this.fallbackStore.set(key, records);

    // Remove expired entries
    const cutoff = now - windowMs;
    const validRecords = records.filter(r => r.timestamp > cutoff);
    this.fallbackStore.set(key, validRecords);

    // Add new request
    validRecords.push({ timestamp: now });

    return validRecords.length;
  }

  /**
   * Get TTL in milliseconds for oldest valid entry.
   * For Redis, returns approximated remaining TTL.
   */
  async getTtlMs(key: string, now: number, windowMs: number): Promise<number> {
    if (this.redisMode === 'async' && this.redisClient && !this.isCircuitOpen()) {
      try {
        const ttl = await this.redisClient.get(key);
        if (ttl) {
          return parseInt(ttl, 10) * 1000;
        }
      } catch {
        // Fall through to in-memory
      }
    }

    // Fallback to in-memory TTL
    return this.getTtlMsSync(key, now, windowMs);
  }

  /**
   * Sync version of getTtlMs (in-memory only).
   */
  getTtlMsSync(key: string, now: number, windowMs: number): number {
    const records = this.fallbackStore.get(key) || [];
    if (records.length === 0) return 0;

    const oldestRecord = records[0];
    if (!oldestRecord) return 0;
    const oldest = oldestRecord.timestamp;
    const ttl = oldest + windowMs - now;
    return Math.max(0, ttl);
  }

  /**
   * Clear all records for testing.
   */
  clear(): void {
    this.fallbackStore.clear();
  }

  /**
   * Get count for a key (for testing).
   */
  getCount(key: string): number {
    return this.fallbackStore.get(key)?.length || 0;
  }

  /**
   * Get current circuit breaker state (for testing/monitoring).
   */
  getCircuitState(): CircuitState {
    return this.circuitState;
  }
}

/**
 * Lazy initialization: store created on first middleware call.
 */
let store: RateLimitStore | null = null;

/**
 * Lazy store initialization.
 * Reads USE_REDIS_RATE_LIMIT env var (default false for dev).
 * Attempts to load Redis client if enabled.
 */
async function getStore(): Promise<RateLimitStore> {
  if (store) {
    return store;
  }

  const useRedis = process.env.USE_REDIS_RATE_LIMIT === 'true';
  let redisClient: RedisClient | null = null;

  if (useRedis) {
    try {
      // Dynamic import to avoid hard dependency
      const redisModule = await import('../redis-client.js');
      // Try to get existing singleton or create new
      redisClient = redisModule.getRedisClient ? await redisModule.getRedisClient() : null;
    } catch (err) {
      const error = err as Error;
      console.error(JSON.stringify({
        timestamp_utc: new Date().toISOString(),
        level: 'warn',
        message: 'Redis client unavailable for rate limiting, using fallback',
        error: error.message
      }));
    }
  }

  store = new RateLimitStore(redisClient, useRedis);
  return store;
}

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
 * - Sync mode (USE_REDIS_RATE_LIMIT=false or undefined): in-memory only
 * - Async mode (USE_REDIS_RATE_LIMIT=true): Redis with fallback
 */
export function rateLimitMiddleware(config?: Partial<RateLimitConfig>) {
  const finalConfig: RateLimitConfig = { ...DEFAULT_CONFIG, ...config };

  // Determine mode at middleware creation time
  const useRedis = process.env.USE_REDIS_RATE_LIMIT === 'true';

  return (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void
  ): void => {
    // Sync path: in-memory only (default for dev/tests)
    if (!useRedis) {
      handleSync(finalConfig, req, res, next);
      return;
    }

    // Async path: Redis with fallback
    handleAsync(finalConfig, req, res, next).catch(() => {
      // Fail open on unexpected errors
      next();
    });
  };
}

/**
 * Synchronous rate limit handling (in-memory only).
 * Used when USE_REDIS_RATE_LIMIT=false or in tests.
 */
function handleSync(
  config: RateLimitConfig,
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void
): void {
  try {
    const now = Date.now();
    const clientIp = getClientIp(req);
    const correlationId = getCorrelationId(req);

    // Build key with optional endpoint identifier for per-endpoint limits
    const endpointSuffix = config.endpoint ? `:${config.endpoint}` : '';
    const key = `rate-limit:${clientIp}${endpointSuffix}`;

    // Get or create store (sync - no Redis)
    let currentStore = store;
    if (!currentStore) {
      currentStore = new RateLimitStore(null, false);
      store = currentStore;
    }

    // Record request and get current count (sync)
    const current = currentStore.recordRequestSync(key, now, config.windowMs);

    // Check if limit exceeded
    if (current > config.maxRequests) {
      const ttlMs = currentStore.getTtlMsSync(key, now, config.windowMs);
      const retryAfter = Math.ceil(ttlMs / 1000);

      // Set Retry-After header (RFC 7231)
      res.setHeader('Retry-After', Math.max(1, retryAfter).toString());
      res.setHeader('X-RateLimit-Limit', config.maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('X-RateLimit-Reset', (now + config.windowMs).toString());

      res.writeHead(429, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: `Rate limit exceeded: ${config.maxRequests} requests per ${config.windowMs / 1000}s`,
            correlationId,
            retryAfter: Math.max(1, retryAfter)
          }
        })
      );

      // Log rate limit hit (structured logging: AP-BACK standard)
      console.error(JSON.stringify({
        timestamp_utc: new Date(now).toISOString(),
        correlation_id: correlationId,
        level: 'warn',
        message: 'Rate limit exceeded',
        clientIp,
        current,
        maxRequests: config.maxRequests,
        backend: 'fallback'
      }));

      return;
    }

    // Request allowed: set response headers with limit info
    res.setHeader('X-RateLimit-Limit', config.maxRequests.toString());
    res.setHeader(
      'X-RateLimit-Remaining',
      Math.max(0, config.maxRequests - current).toString()
    );
    res.setHeader('X-RateLimit-Reset', (now + config.windowMs).toString());

    next();
  } catch (err) {
    // Fail open: log error but allow request
    const error = err as Error;
    const correlationId = getCorrelationId(req);

    console.error(JSON.stringify({
      timestamp_utc: new Date().toISOString(),
      correlation_id: correlationId,
      level: 'error',
      message: 'Rate limiter middleware error',
      error: error.message
    }));

    // Allow request to proceed (fail open for reliability)
    next();
  }
}

/**
 * Async rate limit handling (Redis with fallback).
 * Used when USE_REDIS_RATE_LIMIT=true.
 */
async function handleAsync(
  config: RateLimitConfig,
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void
): Promise<void> {
  try {
    const now = Date.now();
    const clientIp = getClientIp(req);
    const correlationId = getCorrelationId(req);

    // Build key with optional endpoint identifier for per-endpoint limits
    const endpointSuffix = config.endpoint ? `:${config.endpoint}` : '';
    const key = `rate-limit:${clientIp}${endpointSuffix}`;

    // Get store (lazy init with Redis if enabled)
    const currentStore = await getStore();

    // Record request and get current count (async)
    const current = await currentStore.recordRequest(key, now, config.windowMs);

    // Check if limit exceeded
    if (current > config.maxRequests) {
      const ttlMs = await currentStore.getTtlMs(key, now, config.windowMs);
      const retryAfter = Math.ceil(ttlMs / 1000);

      // Set Retry-After header (RFC 7231)
      res.setHeader('Retry-After', Math.max(1, retryAfter).toString());
      res.setHeader('X-RateLimit-Limit', config.maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('X-RateLimit-Reset', (now + config.windowMs).toString());

      res.writeHead(429, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: `Rate limit exceeded: ${config.maxRequests} requests per ${config.windowMs / 1000}s`,
            correlationId,
            retryAfter: Math.max(1, retryAfter)
          }
        })
      );

      // Log rate limit hit (structured logging: AP-BACK standard)
      console.error(JSON.stringify({
        timestamp_utc: new Date(now).toISOString(),
        correlation_id: correlationId,
        level: 'warn',
        message: 'Rate limit exceeded',
        clientIp,
        current,
        maxRequests: config.maxRequests,
        backend: currentStore.getCircuitState() === CircuitState.CLOSED ? 'redis' : 'fallback'
      }));

      return;
    }

    // Request allowed: set response headers with limit info
    res.setHeader('X-RateLimit-Limit', config.maxRequests.toString());
    res.setHeader(
      'X-RateLimit-Remaining',
      Math.max(0, config.maxRequests - current).toString()
    );
    res.setHeader('X-RateLimit-Reset', (now + config.windowMs).toString());

    next();
  } catch (err) {
    // Fail open: log error but allow request
    const error = err as Error;
    const correlationId = getCorrelationId(req);

    console.error(JSON.stringify({
      timestamp_utc: new Date().toISOString(),
      correlation_id: correlationId,
      level: 'error',
      message: 'Rate limiter middleware error',
      error: error.message
    }));

    // Allow request to proceed (fail open for reliability)
    next();
  }
}

/**
 * Export store for testing.
 */
export { RateLimitStore };
export { CircuitState };

/**
 * Export configuration type for type-safe usage.
 */
export type { RateLimitConfig };

/**
 * Reset store (for testing).
 */
export function resetStore(): void {
  store = null;
}
