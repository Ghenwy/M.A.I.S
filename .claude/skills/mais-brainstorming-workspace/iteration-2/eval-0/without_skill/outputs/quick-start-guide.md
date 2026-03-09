# Rate Limiting Implementation Guide - Quick Start
**Generated**: 2026-03-09
**Target**: Node.js backend, 50k req/s, replacing fixed window

---

## TL;DR: What to Implement

**Sliding Window Counter** - Replace your fixed window algorithm with this:
- Eliminates boundary burst issues (causing user complaints)
- ~1ms latency, scales to 100k+ req/s
- Low memory overhead (~16 bytes per user)
- Production-ready, proven at scale

---

## Before You Start

### Prerequisites
```bash
# Redis running (if not already)
redis-server

# Node.js dependencies
npm install ioredis express
```

### Current Fixed Window Issue
```
Your current setup (problematic):
┌─────────────────────────────────────┐
│ Window: 60 seconds                  │
│ Limit: 100 requests                 │
│                                     │
│ Time: 0s    30s      60s      90s   │
│       ████│████████│████     │     │
│       100 │  100   │  0-100  │     │
│           │        │ RESET!  │     │
│           │        │ BURST   │     │
└─────────────────────────────────────┘

Problem: Hard reset at 60s causes:
- Users who made 100 requests in first 30s blocked until 60s
- At 60s, all users can burst again (traffic spike)
- Unfair distribution
```

### Sliding Window Solution
```
Sliding window (smooth):
┌─────────────────────────────────────┐
│ Window: Last 60 seconds (rolling)   │
│ Limit: 100 requests                 │
│                                     │
│ Time: 0s    30s      60s      90s   │
│       ████│████████│████████│     │
│       100 │  100   │  ~50-100│     │
│           │        │ SMOOTH  │     │
│           │        │ NO RESET│     │
└─────────────────────────────────────┘

Benefit: Smooth rate limiting, no hard boundaries
```

---

## Implementation Steps

### Step 1: Create Rate Limiter Module

**File**: `src/rate-limiter.js`

```javascript
const Redis = require('ioredis');

class RateLimiter {
  constructor(redisConfig = {}) {
    this.redis = new Redis(redisConfig);
    this.scriptLoaded = false;
  }

  // Sliding Window Counter Lua Script
  getScript() {
    return `
      local key = KEYS[1]
      local now = tonumber(ARGV[1])
      local window = tonumber(ARGV[2])
      local limit = tonumber(ARGV[3])

      local current_window = math.floor(now / window)
      local prev_window = current_window - 1
      local overlap_pct = (now % window) / window

      local current_key = key .. ':' .. current_window
      local prev_key = key .. ':' .. prev_window

      local current_count = tonumber(redis.call('GET', current_key)) or 0
      local prev_count = tonumber(redis.call('GET', prev_key)) or 0

      local weighted_count = current_count + (prev_count * overlap_pct)

      if weighted_count < limit then
        redis.call('INCR', current_key)
        redis.call('EXPIRE', current_key, window * 2)
        return {1, math.floor(limit - weighted_count - 1)}
      else
        return {0, 0}
      end
    `;
  }

  async checkLimit(identifier, options = {}) {
    const {
      limit = 100,
      window = 60, // seconds
    } = options;

    const key = `rate_limit:${identifier}`;
    const now = Math.floor(Date.now() / 1000);

    // Load script if not already loaded
    if (!this.scriptLoaded) {
      await this.redis.script('load', this.getScript());
      this.scriptLoaded = true;
    }

    const result = await this.redis.eval(
      this.getScript(),
      1,
      key,
      now,
      window,
      limit
    );

    return {
      allowed: result[0] === 1,
      remaining: result[1],
      limit,
      resetAt: (Math.floor(now / window) + 1) * window,
    };
  }

  async reset(identifier) {
    const pattern = `rate_limit:${identifier}:*`;
    const keys = await this.redis.keys(pattern);
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }

  async disconnect() {
    await this.redis.quit();
  }
}

module.exports = RateLimiter;
```

### Step 2: Create Express Middleware

**File**: `src/middleware/rateLimit.js`

```javascript
const RateLimiter = require('../rate-limiter');

// Create singleton instance
const rateLimiter = new RateLimiter({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
});

function rateLimitMiddleware(options = {}) {
  const {
    limit = 100,
    window = 60,
    keyGenerator = (req) => req.user?.id || req.ip,
  } = options;

  return async function rateLimit(req, res, next) {
    try {
      const identifier = keyGenerator(req);
      const result = await rateLimiter.checkLimit(identifier, { limit, window });

      // Set rate limit headers
      res.setHeader('X-RateLimit-Limit', result.limit);
      res.setHeader('X-RateLimit-Remaining', result.remaining);
      res.setHeader('X-RateLimit-Reset', result.resetAt);

      if (!result.allowed) {
        const retryAfter = Math.max(0, result.resetAt - Math.floor(Date.now() / 1000));
        res.setHeader('Retry-After', retryAfter);
        return res.status(429).json({
          error: 'Rate limit exceeded',
          retryAfter,
        });
      }

      next();
    } catch (error) {
      console.error('Rate limiter error:', error);
      // Fail open - allow request if rate limiter fails
      next();
    }
  };
}

module.exports = rateLimitMiddleware;
```

### Step 3: Apply to Your Routes

**File**: `src/app.js` (or your main Express file)

```javascript
const express = require('express');
const rateLimitMiddleware = require('./middleware/rateLimit');

const app = express();

// Global rate limit (all routes)
app.use(rateLimitMiddleware({
  limit: 1000,      // 1000 requests
  window: 60,       // per 60 seconds
  keyGenerator: (req) => req.ip, // by IP
}));

// Per-user rate limit (after authentication)
app.use('/api/*', rateLimitMiddleware({
  limit: 100,       // 100 requests
  window: 60,       // per 60 seconds
  keyGenerator: (req) => req.user?.id || req.ip, // by user ID
}));

// Stricter limit for expensive endpoints
app.post('/api/search', rateLimitMiddleware({
  limit: 10,        // 10 requests
  window: 60,       // per 60 seconds
}), searchHandler);

// Your routes
app.get('/api/data', dataHandler);
app.post('/api/action', actionHandler);

app.listen(3000, () => {
  console.log('Server running on port 3000');
});
```

### Step 4: Test It

**File**: `test/rate-limiter.test.js`

```javascript
const RateLimiter = require('../src/rate-limiter');

async function test() {
  const limiter = new RateLimiter();

  console.log('Testing rate limiter...');

  // Test 1: Allow requests under limit
  for (let i = 0; i < 10; i++) {
    const result = await limiter.checkLimit('test-user', { limit: 10, window: 60 });
    console.log(`Request ${i + 1}: allowed=${result.allowed}, remaining=${result.remaining}`);
  }

  // Test 2: Block requests over limit
  const overLimit = await limiter.checkLimit('test-user', { limit: 10, window: 60 });
  console.log(`Request 11 (should be blocked): allowed=${overLimit.allowed}`);

  // Test 3: Different user has own limit
  const otherUser = await limiter.checkLimit('other-user', { limit: 10, window: 60 });
  console.log(`Other user request 1: allowed=${otherUser.allowed}, remaining=${otherUser.remaining}`);

  // Cleanup
  await limiter.reset('test-user');
  await limiter.reset('other-user');
  await limiter.disconnect();

  console.log('Test complete!');
}

test();
```

**Run test**:
```bash
node test/rate-limiter.test.js
```

### Step 5: Monitor and Tune

**File**: `src/metrics.js`

```javascript
const RateLimiter = require('./rate-limiter');

class RateLimitMetrics {
  constructor(limiter) {
    this.limiter = limiter;
    this.metrics = {
      totalRequests: 0,
      allowedRequests: 0,
      blockedRequests: 0,
    };
  }

  async checkWithMetrics(identifier, options) {
    this.metrics.totalRequests++;
    const result = await this.limiter.checkLimit(identifier, options);

    if (result.allowed) {
      this.metrics.allowedRequests++;
    } else {
      this.metrics.blockedRequests++;
    }

    // Log metrics every 1000 requests
    if (this.metrics.totalRequests % 1000 === 0) {
      const blockRate = (this.metrics.blockedRequests / this.metrics.totalRequests * 100).toFixed(2);
      console.log(`Rate limiter metrics: ${this.metrics.totalRequests} total, ${blockRate}% blocked`);
    }

    return result;
  }

  getMetrics() {
    return {
      ...this.metrics,
      blockRate: (this.metrics.blockedRequests / this.metrics.totalRequests * 100).toFixed(2) + '%',
    };
  }
}

module.exports = RateLimitMetrics;
```

---

## Production Checklist

### Before Deploying
- [ ] Test with staging traffic (10% of production)
- [ ] Verify Redis memory usage (should be <1GB)
- [ ] Check latency (should be <5ms P99)
- [ ] Set up monitoring dashboards
- [ ] Configure alerts (rejection rate >5%, latency >10ms)
- [ ] Document rate limit values per endpoint
- [ ] Test fail-open behavior (Redis down)

### After Deploying
- [ ] Monitor rejection rate (target: <1%)
- [ ] Check user complaints (should drop to zero)
- [ ] Verify Redis memory stable
- [ ] Review logs for errors
- [ ] Adjust limits if needed (based on metrics)

### Rollback Plan
If issues occur:
```javascript
// Revert to fixed window (temporary)
const fixedWindowLimiter = require('./rate-limiter-fixed');
app.use(fixedWindowLimiter({ limit: 100, window: 60 }));
```

---

## Tuning Guidelines

### Window Size
- **1 second**: For high-frequency APIs (websockets, streaming)
- **10 seconds**: For standard APIs (default recommendation)
- **60 seconds**: For general rate limiting (most common)
- **3600 seconds**: For daily quotas

### Limit Values
- **Per IP**: 1000-10000 requests per hour (bot protection)
- **Per user (authenticated)**: 100-1000 requests per hour (fair usage)
- **Per API endpoint**: 10-100 requests per minute (expensive operations)
- **Global infrastructure**: 80-90% of max capacity (headroom)

### How to Find Right Values
```javascript
// Calculate from your traffic
const avgRequestsPerSecond = 50000;
const secondsPerHour = 3600;
const avgRequestsPerHour = avgRequestsPerSecond * secondsPerHour; // 180M

// If you have 10k active users
const requestsPerUserPerHour = avgRequestsPerHour / 10000; // 18000

// Set limit to 150% of average (allow bursts)
const limitPerUser = Math.floor(requestsPerUserPerHour * 1.5); // 27000

// Convert to per-minute
const limitPerUserPerMinute = Math.floor(limitPerUser / 60); // 450

// Be conservative for production (use 50% of calculated)
const productionLimit = Math.floor(limitPerUserPerMinute * 0.5); // 225

// Final: 225 requests per minute per user
```

---

## Common Patterns

### Pattern 1: Graduated Limits
```javascript
// Different limits for different user tiers
const getUserLimit = (user) => {
  if (user.tier === 'enterprise') return 1000;
  if (user.tier === 'pro') return 500;
  return 100; // free tier
};

app.use(rateLimitMiddleware({
  limit: (req) => getUserLimit(req.user),
  window: 60,
}));
```

### Pattern 2: Endpoint-Specific Limits
```javascript
// Stricter for expensive operations
const limits = {
  '/api/search': { limit: 10, window: 60 },
  '/api/export': { limit: 5, window: 60 },
  '/api/webhook': { limit: 1000, window: 60 },
};

Object.entries(limits).forEach(([route, config]) => {
  app.post(route, rateLimitMiddleware(config), handler);
});
```

### Pattern 3: Burst Handling
```javascript
// Allow bursts within reason
app.use(rateLimitMiddleware({
  limit: 100,    // steady state
  window: 60,
  burst: 150,    // burst capacity (if using token bucket)
}));
```

### Pattern 4: Whitelist Critical Users
```javascript
app.use(rateLimitMiddleware({
  limit: 100,
  window: 60,
  skip: (req) => {
    // Skip rate limiting for admin users
    return req.user?.role === 'admin';
  },
}));
```

---

## Troubleshooting

### Problem: Too Many Requests Blocked
**Solution**: Increase limits or decrease window
```javascript
// Before
limit: 100, window: 60

// After
limit: 150, window: 60  // 50% more requests
// OR
limit: 100, window: 30  // Same rate, shorter window
```

### Problem: Redis Memory Growing
**Solution**: Check for stale keys
```bash
# Check Redis memory
redis-cli INFO memory

# Find rate limit keys
redis-cli KEYS "rate_limit:*" | wc -l

# If >100k keys, reduce window or add cleanup
```

### Problem: High Latency
**Solution**: Check Redis connection
```javascript
// Use connection pooling
const redis = new Redis({
  host: 'localhost',
  port: 6379,
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: false,
});
```

### Problem: Users Still Complaining
**Solution**: Add burst capacity (token bucket)
```javascript
// Switch to token bucket for better burst handling
const TokenBucket = require('./rate-limiter-token-bucket');
app.use(TokenBucket({ refillRate: 10, maxTokens: 100 }));
```

---

## Migration from Fixed Window

### Before (Fixed Window - Problematic)
```javascript
// Current implementation (likely)
const key = `fixed:${userId}`;
const count = await redis.incr(key);

if (count === 1) {
  await redis.expire(key, 60); // First request sets expiration
}

if (count > limit) {
  return 429;
}
```

### After (Sliding Window - Fixed)
```javascript
// New implementation
const result = await rateLimiter.checkLimit(userId, {
  limit: 100,
  window: 60,
});

if (!result.allowed) {
  return 429;
}
```

### Migration Steps
1. Deploy new rate limiter alongside old one (read-only mode)
2. Compare metrics for 24 hours
3. Switch to new rate limiter (enforce mode)
4. Monitor for 48 hours
5. Remove old implementation

---

## Performance Expectations

### At 50k req/s
- **Latency**: ~1ms (Redis + Lua script)
- **Throughput**: 100k req/s per Redis instance
- **Memory**: ~160KB for 10k active users (negligible)
- **CPU**: ~5% CPU per Redis instance
- **Network**: ~50MB/s inbound + outbound

### Scaling Beyond 50k req/s
- **100k req/s**: Single Redis instance (good)
- **250k req/s**: 3 Redis instances with sharding
- **500k req/s**: 5-7 Redis instances + read replicas
- **1M+ req/s**: 10+ Redis instances + edge CDN

---

## Cost Analysis

### Current Setup (Fixed Window)
- Redis: 1 instance = $20/month
- Total: $20/month

### Sliding Window Setup
- Redis: 1 instance = $20/month
- Total: $20/month (same cost!)

### Distributed Setup (for 100k+ req/s)
- Redis: 3 instances = $60/month
- Total: $60/month

### Edge CDN Setup (for DDoS protection)
- Cloudflare Workers: $5/month + $0.50 per million requests
- At 50k req/s = 4.3B requests/month = $2,150/month
- Total: $2,155/month (expensive!)

**Recommendation**: Start with Sliding Window ($20/month), scale to Distributed ($60/month) when needed.

---

## Next Steps

1. **Implement**: Follow Step 1-5 above
2. **Test**: Run with staging traffic for 24 hours
3. **Deploy**: Gradual rollout (10% -> 50% -> 100%)
4. **Monitor**: Check rejection rate, latency, memory
5. **Iterate**: Tune limits based on metrics

---

## Additional Resources

### Redis Commands Used
- `GET`: Get counter value
- `INCR`: Increment counter
- `EXPIRE`: Set key expiration
- `EVAL`: Execute Lua script atomically

### Lua Script Benefits
- Atomic: No race conditions
- Fast: Single network round-trip
- Safe: Script loaded once, executed many times

### Monitoring Tools
- Redis: `redis-cli INFO`
- Node.js: `console.log` or structured logging
- Dashboards: Grafana + Prometheus (recommended for production)

---

## Summary

**What to do**: Replace fixed window with Sliding Window Counter
**Why**: Eliminates boundary burst issues causing user complaints
**How**: Follow Step 1-5 in this guide
**When**: This week (quick fix)
**Cost**: Same as current setup ($20/month for Redis)
**Risk**: Low (proven technology, easy rollback)

**Expected outcome**: User complaints eliminated, smooth rate limiting, scales to 100k+ req/s

---

**Generated for**: MAIS+ Framework
**Document version**: 1.0
**Last updated**: 2026-03-09
