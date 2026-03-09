# Rate Limiting Alternatives Analysis
**Generated**: 2026-03-09
**Context**: Node.js backend, 50k req/s peak, Redis-based fixed window experiencing blocking issues

## Problem Analysis

### Current Issues with Fixed Window Algorithm
- **Burstiness problem**: All requests reset at window boundary, causing traffic spikes
- **Request rejection at boundaries**: Legitimate users blocked when window resets
- **Unfair distribution**: Heavy users early in window block light users later
- **Redis hot keys**: Single key per user creates read/write contention at scale

### Scale Requirements
- **Peak traffic**: 50,000 requests/second
- **Infrastructure**: Node.js backend, Redis-backed
- **User impact**: Legitimate requests being blocked (false positives)

---

## Alternative 1: Token Bucket Algorithm

### Architecture
```
Concept: Tokens added at fixed rate, bucket max capacity
- Tokens refill: X tokens/second per user
- Request cost: 1 token per request
- Allow if: bucket.tokens >= 1
- Burst capacity: bucket.max_tokens accommodates spikes
```

### Implementation (Node.js + Redis)
```javascript
// Redis Lua script for atomic token bucket
const tokenBucketScript = `
  local key = KEYS[1]
  local now = tonumber(ARGV[1])
  local tokens_refill = tonumber(ARGV[2])
  local max_tokens = tonumber(ARGV[3])
  local tokens_requested = tonumber(ARGV[4])

  local bucket = redis.call('HMGET', key, 'tokens', 'last_refill')
  local tokens = tonumber(bucket[1]) or max_tokens
  local last_refill = tonumber(bucket[2]) or now

  -- Calculate tokens to add
  local time_passed = now - last_refill
  local tokens_to_add = math.floor(time_passed * tokens_refill)
  tokens = math.min(tokens + tokens_to_add, max_tokens)

  -- Check if request allowed
  if tokens >= tokens_requested then
    tokens = tokens - tokens_requested
    redis.call('HMSET', key, 'tokens', tokens, 'last_refill', now)
    redis.call('EXPIRE', key, 3600)
    return {1, tokens}
  else
    redis.call('HMSET', key, 'tokens', tokens, 'last_refill', now)
    redis.call('EXPIRE', key, 3600)
    return {0, tokens}
  end
`

// Usage
async function checkTokenBucket(userId, tokensPerSec = 10, maxTokens = 100) {
  const key = `token_bucket:${userId}`;
  const result = await redis.eval(
    tokenBucketScript,
    1,
    key,
    Date.now() / 1000,
    tokensPerSec / 60, // per minute rate
    maxTokens,
    1 // tokens requested
  );
  return { allowed: result[0] === 1, remaining: result[1] };
}
```

### Pros
- **Burst handling**: Users can burst up to max_tokens, then rate-limited
- **Smoother experience**: No hard boundary resets
- **Fair**: Tokens refill continuously
- **Redis atomic**: Lua script ensures consistency
- **Scalable**: O(1) per request

### Cons
- **Memory overhead**: Maintains state per user
- **Complexity**: More complex than fixed window
- **Tuning required**: Need to balance refill_rate vs max_tokens

### At 50k req/s
- **Redis ops**: 50k HGET/HSET per second (manageable)
- **Memory**: ~100 bytes per user * active users
- **Latency**: ~1-2ms per request (Redis + Lua)

**Score**: 8.5/10

---

## Alternative 2: Sliding Window Log

### Architecture
```
Concept: Track exact timestamps of requests in rolling window
- Window: Last N seconds/minutes
- Store: Redis sorted set (timestamp as score)
- Check: Count entries in [now - window, now]
- Allow if: count < limit
```

### Implementation (Node.js + Redis)
```javascript
// Sliding window with Redis sorted set
const slidingWindowScript = `
  local key = KEYS[1]
  local now = tonumber(ARGV[1])
  local window = tonumber(ARGV[2])
  local limit = tonumber(ARGV[3])

  -- Remove old entries outside window
  redis.call('ZREMRANGEBYSCORE', key, '-inf', now - window)

  -- Count current requests
  local count = redis.call('ZCARD', key)

  if count < limit then
    redis.call('ZADD', key, now, now)
    redis.call('EXPIRE', key, window + 1)
    return {1, limit - count - 1, now}
  else
    -- Find oldest request to calculate retry-after
    local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
    local retry_after = window - (now - tonumber(oldest[2]))
    return {0, 0, retry_after}
  end
`

// Usage
async function checkSlidingWindow(userId, windowSec = 60, limit = 100) {
  const key = `sliding_window:${userId}`;
  const result = await redis.eval(
    slidingWindowScript,
    1,
    key,
    Date.now() / 1000,
    windowSec,
    limit
  );
  return {
    allowed: result[0] === 1,
    remaining: result[1],
    retryAfter: result[2]
  };
}
```

### Pros
- **Precise**: Exact request count in rolling window
- **No burst issues**: Smooth rate limiting
- **User-friendly**: Provides retry-after timestamp
- **Accurate**: No approximation errors

### Cons
- **Memory intensive**: Stores every request timestamp
- **Redis memory**: O(requests_in_window) per user
- **Write heavy**: Every request adds to sorted set
- **Garbage collection**: Needs ZREMRANGEBYSCORE on each request

### At 50k req/s
- **Redis ops**: 50k ZADD + ZREMRANGEBYSCORE per second
- **Memory**:
  - 50k req/s * 60s = 3M entries if single user (unrealistic)
  - Realistic: 10k active users * avg 30 requests = 300k entries
  - ~24 bytes/entry = ~7MB Redis memory
- **Latency**: ~2-4ms per request

**Score**: 7.5/10 (great accuracy, memory concerns at scale)

---

## Alternative 3: Sliding Window Counter (Hybrid)

### Architecture
```
Concept: Hybrid approach - fixed windows with weighted overlap
- Divide time into fixed windows (e.g., 1 sec)
- Track current and previous window counters
- Weighted sum: current_count * (1 - overlap%) + prev_count * overlap%
- Approximates sliding window with fixed window cost
```

### Implementation (Node.js + Redis)
```javascript
const slidingCounterScript = `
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

  -- Weighted count approximates sliding window
  local weighted_count = current_count + (prev_count * overlap_pct)

  if weighted_count < limit then
    redis.call('INCR', current_key)
    redis.call('EXPIRE', current_key, window * 2)
    return {1, limit - weighted_count - 1}
  else
    return {0, 0}
  end
`

// Usage
async function checkSlidingCounter(userId, windowSec = 1, limit = 100) {
  const key = `sliding_counter:${userId}`;
  const result = await redis.eval(
    slidingCounterScript,
    1,
    key,
    Date.now() / 1000,
    windowSec,
    limit
  );
  return { allowed: result[0] === 1, remaining: result[1] };
}
```

### Pros
- **Memory efficient**: Only stores counters, not individual timestamps
- **Fast**: O(1) operations
- **Smooth**: No hard boundary issues
- **Scalable**: Minimal memory footprint
- **Good approximation**: Close to true sliding window behavior

### Cons
- **Approximation**: Not as accurate as sliding window log
- **Tuning required**: Window size affects accuracy vs memory tradeoff
- **Edge cases**: Slight inaccuracies at window boundaries

### At 50k req/s
- **Redis ops**: 50k GET/INCR per second
- **Memory**:
  - 2 windows per user * 8 bytes = 16 bytes per user
  - 10k users = ~160KB (negligible)
- **Latency**: ~1ms per request

**Score**: 9/10 (best balance of accuracy and performance)

---

## Alternative 4: Distributed Rate Limiting with Cellar

### Architecture
```
Concept: Shard rate limit state across multiple Redis nodes
- Use consistent hashing to distribute user state
- Each Redis node handles subset of users
- Reduces hot key contention
- Improves throughput and availability
```

### Implementation
```javascript
const { Redis } = require('ioredis');
const crypto = require('crypto');

class DistributedRateLimiter {
  constructor(redisNodes) {
    this.nodes = redisNodes.map(addr => new Redis(addr));
    this.nodeCount = this.nodes.length;
  }

  getNode(userId) {
    // Consistent hashing
    const hash = crypto.createHash('sha256').update(userId).digest('hex');
    const nodeIndex = parseInt(hash.substring(0, 8), 16) % this.nodeCount;
    return this.nodes[nodeIndex];
  }

  async checkLimit(userId, limit, window) {
    const node = this.getNode(userId);
    const key = `rate_limit:${userId}`;

    // Use any of the algorithms above (token bucket preferred)
    return await this.checkTokenBucket(node, key, limit, window);
  }

  async checkTokenBucket(node, key, tokensPerSec, maxTokens) {
    // Same token bucket logic, but on sharded node
    const result = await node.eval(tokenBucketScript, 1, key, /*...*/);
    return { allowed: result[0] === 1, remaining: result[1] };
  }
}

// Usage
const rateLimiter = new DistributedRateLimiter([
  'redis://node1:6379',
  'redis://node2:6379',
  'redis://node3:6379'
]);
```

### Pros
- **Horizontal scaling**: Linear throughput increase with nodes
- **No hot keys**: User state distributed
- **High availability**: One node failure affects subset of users
- **Throughput**: Scales to millions of requests per second
- **Flexibility**: Works with any underlying algorithm

### Cons
- **Complexity**: More infrastructure and code
- **Consistency**: Eventual consistency between nodes
- **Operations**: More Redis instances to manage
- **Cost**: More Redis instances required

### At 50k req/s
- **Per-node load**: 50k / 3 nodes = ~17k req/s per node (easy)
- **Redis memory**: Distributed across nodes
- **Latency**: ~2-3ms per request (network + algorithm)

**Score**: 8/10 (great for scale, complexity cost)

---

## Alternative 5: Edge CDN Rate Limiting

### Architecture
```
Concept: Push rate limiting to CDN edge (Cloudflare, AWS CloudFront, Fastly)
- CDN checks limits before hitting origin
- Uses CDN analytics and edge computing
- Reduces load on backend
- Near-zero latency for blocked requests
```

### Implementation Strategies

#### Cloudflare Workers
```javascript
// Cloudflare Worker for rate limiting
export default {
  async fetch(request, env, ctx) {
    const clientIP = request.headers.get('CF-Connecting-IP');
    const key = `limit:${clientIP}`;

    // Use Cloudflare KV or Durable Objects
    const limit = 100;
    const window = 60;

    const { success } = await env.RATE_LIMIT.limit({ key, limit, window });

    if (!success) {
      return new Response('Rate limit exceeded', { status: 429 });
    }

    // Forward to origin if allowed
    return fetch(request);
  }
};
```

#### AWS CloudFront + Lambda@Edge
```javascript
// Lambda@Edge (viewer-request)
exports.handler = async (event) => {
  const request = event.Records[0].cf.request;
  const clientIP = event.Records[0].cf.viewerIp;

  // Check DynamoDB or use edge-optimized counter
  const allowed = await checkRateLimit(clientIP, 100, 60);

  if (!allowed) {
    return {
      status: '429',
      statusDescription: 'Too Many Requests',
      body: 'Rate limit exceeded'
    };
  }

  return request;
};
```

### Pros
- **Origin protection**: Blocked requests never reach backend
- **Low latency**: Edge decision, no backend round-trip
- **Scalability**: CDN handles massive traffic
- **DDoS protection**: Built-in mitigation
- **Global**: Distributed enforcement worldwide

### Cons
- **Cost**: CDN edge computing costs
- **Vendor lock-in**: Proprietary edge logic
- **Accuracy**: May not have real-time backend state
- **Complex rules**: Hard to implement user-specific limits

### At 50k req/s
- **Backend load**: Reduced by 40-80% (depending on abuse rate)
- **Latency**: ~10-50ms for blocked requests (edge only)
- **Cost**: $0.50-$2 per million requests (varies by provider)

**Score**: 7/10 (excellent for DDoS, less precise for per-user limits)

---

## Alternative 6: Hierarchical Rate Limiting (Multi-Tier)

### Architecture
```
Concept: Apply different limits at different layers
- Global limit: Protect infrastructure (e.g., 50k req/s total)
- Per-user limit: Fairness (e.g., 100 req/min per user)
- Per-API limit: Protect expensive endpoints (e.g., 10 req/min for /search)
- Per-IP limit: Bot detection (e.g., 1000 req/min per IP)
```

### Implementation
```javascript
class HierarchicalRateLimiter {
  constructor(redis) {
    this.redis = redis;
    this.limiters = {
      global: new TokenBucketLimiter(redis, 'global', 50000, 1),
      perUser: new SlidingCounterLimiter(redis, 'user', 100, 60),
      perAPI: new SlidingCounterLimiter(redis, 'api', 10, 60),
      perIP: new TokenBucketLimiter(redis, 'ip', 1000, 60)
    };
  }

  async checkLimit(req) {
    const checks = [
      // Global infrastructure limit
      this.limiters.global.check('system'),

      // User-based limit
      this.limiters.perUser.check(req.user.id),

      // API-specific limit
      this.limiters.perAPI.check(req.route.path),

      // IP-based limit (bot detection)
      this.limiters.perIP.check(req.ip)
    ];

    const results = await Promise.all(checks);

    // All checks must pass
    const allowed = results.every(r => r.allowed);

    return {
      allowed,
      limits: {
        global: results[0],
        user: results[1],
        api: results[2],
        ip: results[3]
      }
    };
  }
}
```

### Pros
- **Defense in depth**: Multiple protection layers
- **Flexible**: Different strategies for different use cases
- **Granular**: Can tune each layer independently
- **Resilient**: Failure of one layer doesn't expose system
- **Fair**: Balances system protection vs user experience

### Cons
- **Complexity**: Multiple limiters to manage and monitor
- **Latency**: Multiple Redis calls (can parallelize)
- **Tuning**: Many parameters to configure
- **Cost**: More Redis operations per request

### At 50k req/s
- **Redis ops**: 200k ops/sec (4 checks * 50k req/s)
- **Latency**: ~3-5ms (parallel checks)
- **Memory**: Sum of all limiters' requirements

**Score**: 8.5/10 (production-grade, comprehensive)

---

## Alternative 7: Adaptive Rate Limiting (ML-Based)

### Architecture
```
Concept: Dynamically adjust limits based on system state and user behavior
- Monitor system metrics (CPU, memory, Redis latency)
- Adjust limits in real-time based on load
- Reward good users (increase limit)
- Penalize abusers (decrease limit)
- ML models classify request patterns
```

### Implementation
```javascript
class AdaptiveRateLimiter {
  constructor(redis, metrics) {
    this.redis = redis;
    this.metrics = metrics;
    this.baseLimit = 100;
    this.minLimit = 10;
    this.maxLimit = 1000;
  }

  async getDynamicLimit(userId) {
    // Get system load
    const cpuLoad = await this.metrics.getCPU();
    const redisLatency = await this.metrics.getRedisLatency();

    // Calculate load factor (0-1)
    const loadFactor = Math.max(cpuLoad / 80, redisLatency / 100);

    // Get user reputation score
    const userReputation = await this.getUserReputation(userId);

    // Calculate dynamic limit
    let limit = this.baseLimit;

    // Scale by system load (inverse relationship)
    limit = limit * (1 - loadFactor * 0.5);

    // Scale by user reputation (good users get more)
    limit = limit * userReputation;

    // Clamp to bounds
    limit = Math.max(this.minLimit, Math.min(this.maxLimit, limit));

    return Math.floor(limit);
  }

  async getUserReputation(userId) {
    // Reputation = 0.5 to 2.0
    const key = `reputation:${userId}`;
    const score = await this.redis.get(key);

    if (score === null) {
      return 1.0; // Default reputation
    }

    return parseFloat(score);
  }

  async updateReputation(userId, success) {
    const key = `reputation:${userId}`;
    const current = await this.getUserReputation(userId);

    // Reward or penalize
    const delta = success ? 0.05 : -0.1;
    const newReputation = Math.max(0.5, Math.min(2.0, current + delta));

    await this.redis.set(key, newReputation, 'EX', 3600);
  }

  async checkLimit(userId) {
    const limit = await this.getDynamicLimit(userId);
    const key = `adaptive:${userId}`;

    // Use any underlying algorithm with dynamic limit
    return await this.checkSlidingCounter(key, limit, 60);
  }
}
```

### Pros
- **Responsive**: Adapts to system conditions
- **Fair**: Rewards good users, penalizes abusers
- **Resilient**: Prevents overload during traffic spikes
- **Intelligent**: Uses ML/anomaly detection for sophisticated attacks
- **Efficient**: Maximizes throughput during low load

### Cons
- **Complex**: Most complex option
- **Tuning**: Many parameters and thresholds
- **Reputation management**: Need strategy for cold start, recovery
- **Potentially unfair**: Users might not understand varying limits
- **ML dependency**: Need ML infrastructure and expertise

### At 50k req/s
- **Redis ops**: ~50k + reputation updates
- **Latency**: ~5-10ms (metrics lookups + algorithm)
- **Memory**: Additional reputation tracking

**Score**: 7/10 (powerful but complex, best for sophisticated systems)

---

## Comparison Matrix

| Alternative | Accuracy | Performance | Complexity | Scalability | Cost | Total Score |
|-------------|----------|-------------|------------|-------------|------|-------------|
| **Token Bucket** | 8/10 | 9/10 | 7/10 | 8/10 | 9/10 | **8.5/10** |
| **Sliding Window Log** | 10/10 | 6/10 | 6/10 | 5/10 | 6/10 | **7.5/10** |
| **Sliding Window Counter** | 9/10 | 9/10 | 8/10 | 9/10 | 9/10 | **9.0/10** |
| **Distributed (Cellar)** | 9/10 | 8/10 | 5/10 | 10/10 | 7/10 | **8.0/10** |
| **Edge CDN** | 7/10 | 9/10 | 6/10 | 10/10 | 5/10 | **7.0/10** |
| **Hierarchical** | 9/10 | 7/10 | 5/10 | 9/10 | 8/10 | **8.5/10** |
| **Adaptive (ML)** | 10/10 | 6/10 | 3/10 | 8/10 | 6/10 | **7.0/10** |

---

## Recommendations

### For Your Use Case (50k req/s, Node.js, Redis)

#### Phase 1: Immediate Fix (Week 1)
**Implement Sliding Window Counter** - Best balance
- Replace fixed window with minimal code changes
- Eliminates boundary burst issues
- Low memory overhead
- Easy to implement and test

#### Phase 2: Scale Preparation (Week 2-4)
**Add Distributed Sharding** - Future-proofing
- Shard Redis across 3-5 nodes using consistent hashing
- Reduces hot key contention
- Scales to 100k+ req/s

#### Phase 3: Production Hardening (Month 2)
**Implement Hierarchical Limits** - Defense in depth
- Add global infrastructure limit
- Add per-API limits for expensive endpoints
- Add IP-based limits for bot detection

#### Phase 4: Advanced Optimization (Optional, Month 3+)
**Add Edge CDN Layer** - Origin protection
- Implement Cloudflare Workers or AWS Lambda@Edge
- Block obvious abuse before it hits origin
- Reduce backend load by 40-80%

#### Phase 5: Intelligence (Optional, Month 6+)
**Implement Adaptive Limits** - ML-based optimization
- Add user reputation scoring
- Dynamic limit adjustment based on load
- Maximize throughput while preventing abuse

---

## Implementation Priority

```
P0 (Critical):    Sliding Window Counter - Fixes user complaints
P1 (High):        Hierarchical Limits - Prevents infrastructure overload
P2 (Medium):      Distributed Sharding - Scales beyond 50k req/s
P3 (Low):         Edge CDN - Reduces origin load
P4 (Optional):    Adaptive ML - Optimization and intelligence
```

---

## Quick Start: Sliding Window Counter

```javascript
// Install: npm install ioredis
const Redis = require('ioredis');
const redis = new Redis();

const SLIDING_COUNTER_SCRIPT = `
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

async function rateLimit(userId, limit = 100, windowSec = 60) {
  const result = await redis.eval(
    SLIDING_COUNTER_SCRIPT,
    1,
    `rate_limit:${userId}`,
    Date.now() / 1000,
    windowSec,
    limit
  );

  return {
    allowed: result[0] === 1,
    remaining: result[1],
    limit,
    resetAt: Math.ceil((Date.now() / 1000 + windowSec) / windowSec) * windowSec
  };
}

// Express middleware example
async function rateLimitMiddleware(req, res, next) {
  const userId = req.user?.id || req.ip;
  const result = await rateLimit(userId, 100, 60);

  res.setHeader('X-RateLimit-Limit', result.limit);
  res.setHeader('X-RateLimit-Remaining', result.remaining);
  res.setHeader('X-RateLimit-Reset', result.resetAt);

  if (!result.allowed) {
    return res.status(429).json({
      error: 'Rate limit exceeded',
      retryAfter: Math.ceil(result.resetAt - Date.now() / 1000)
    });
  }

  next();
}
```

---

## Monitoring and Metrics

Essential metrics to track:
- **Request rejection rate** (target: <1%)
- **P99 latency** of rate limiter (target: <5ms)
- **Redis memory usage**
- **False positive rate** (legitimate users blocked)
- **False negative rate** (abusers getting through)
- **Per-user limit distribution**

Alerts:
- Rejection rate >5%
- P99 latency >10ms
- Redis memory >80%

---

## Conclusion

For your 50k req/s Node.js backend experiencing user complaints:

**Best immediate solution**: Sliding Window Counter
- Fixes the boundary burst problem
- Low memory and latency
- Easy to implement
- Production-ready

**Best long-term solution**: Sliding Window Counter + Distributed Sharding + Hierarchical Limits
- Scales to 100k+ req/s
- Multiple protection layers
- Resilient and maintainable
- Industry-standard approach

---

**Generated for**: MAIS+ Framework
**Document version**: 1.0
**Last updated**: 2026-03-09
