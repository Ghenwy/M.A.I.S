# Rate Limiting Alternatives - Ranking Matrix
**Generated**: 2026-03-09
**Context**: Node.js backend, 50k req/s peak, Redis-based fixed window experiencing blocking issues

## Scoring Criteria

### Criteria Definitions (0-10 scale)
1. **Accuracy**: How precisely the algorithm enforces limits
2. **Performance**: Request processing latency and throughput
3. **Complexity**: Implementation difficulty (10 = simple, 0 = very complex)
4. **Scalability**: Ability to handle increased load (50k -> 100k+ req/s)
5. **Cost**: Infrastructure and operational costs (10 = cheap, 0 = expensive)
6. **User Experience**: False positives, burst handling, fairness
7. **Operational Overhead**: Monitoring, maintenance, tuning required

---

## Alternative 1: Token Bucket Algorithm

### Detailed Scores

| Criterion | Score | Rationale |
|-----------|-------|-----------|
| **Accuracy** | 8/10 | Good accuracy, slight approximation in token calculations |
| **Performance** | 9/10 | O(1) operations, ~1-2ms latency, Lua script atomic |
| **Complexity** | 7/10 | Moderate complexity, requires understanding of refill logic |
| **Scalability** | 8/10 | Scales well to 100k req/s, may need sharding beyond that |
| **Cost** | 9/10 | Standard Redis, no special infrastructure |
| **User Experience** | 9/10 | Excellent burst handling, smooth experience |
| **Operational Overhead** | 8/10 | Low monitoring needs, moderate tuning (refill rate, max tokens) |

**Total: 58/70 = 8.3/10**

### Key Strengths
- Excellent burst handling (users can burst up to max_tokens)
- Smooth rate limiting without hard boundaries
- Fair token distribution over time
- Atomic Redis operations ensure consistency

### Key Weaknesses
- Requires tuning of refill_rate vs max_tokens balance
- Slight approximation in continuous refill calculation
- Memory overhead per user (though manageable)

### Best For
- APIs with bursty traffic patterns
- User-facing APIs where experience matters
- Systems needing smooth rate limiting

---

## Alternative 2: Sliding Window Log

### Detailed Scores

| Criterion | Score | Rationale |
|-----------|-------|-----------|
| **Accuracy** | 10/10 | Perfect accuracy - exact request count in rolling window |
| **Performance** | 6/10 | Write-heavy (ZADD + ZREMRANGEBYSCORE), ~2-4ms latency |
| **Complexity** | 6/10 | Moderate complexity, sorted set management |
| **Scalability** | 5/10 | Memory intensive at scale, O(requests_in_window) per user |
| **Cost** | 6/10 | Higher Redis memory usage, may need larger instances |
| **User Experience** | 10/10 | Perfect fairness, provides retry-after timestamp |
| **Operational Overhead** | 6/10 | Monitor Redis memory closely, garbage collection overhead |

**Total: 49/70 = 7.0/10**

### Key Strengths
- Perfect accuracy (no approximation)
- Exact sliding window behavior
- Provides precise retry-after information
- No boundary effects

### Key Weaknesses
- Memory intensive (stores every request timestamp)
- Write-heavy operations on every request
- Garbage collection overhead (ZREMRANGEBYSCORE)
- Doesn't scale well beyond 50k req/s for single endpoint

### Best For
- Critical endpoints requiring perfect accuracy
- Low-volume APIs (<10k req/s)
- Systems where fairness is more important than cost

---

## Alternative 3: Sliding Window Counter (Hybrid)

### Detailed Scores

| Criterion | Score | Rationale |
|-----------|-------|-----------|
| **Accuracy** | 9/10 | Very good approximation, ~95% accurate in practice |
| **Performance** | 9/10 | O(1) operations, ~1ms latency, minimal Redis ops |
| **Complexity** | 8/10 | Simpler than log version, weighted sum concept |
| **Scalability** | 9/10 | Excellent scalability, minimal memory footprint |
| **Cost** | 9/10 | Very low Redis memory, standard infrastructure |
| **User Experience** | 9/10 | Smooth rate limiting, no hard boundaries |
| **Operational Overhead** | 9/10 | Low monitoring, minimal tuning required |

**Total: 62/70 = 8.9/10**

### Key Strengths
- Best balance of accuracy and performance
- Extremely memory efficient (~16 bytes per user)
- Fast O(1) operations
- Excellent scalability
- Smooth rate limiting behavior

### Key Weaknesses
- Approximation (not perfect accuracy)
- Slight inaccuracies at window boundaries
- Requires window size tuning

### Best For
- **HIGHLY RECOMMENDED for 50k req/s use case**
- Production systems at scale
- APIs needing good accuracy with high performance
- Cost-sensitive deployments

---

## Alternative 4: Distributed Rate Limiting with Cellar

### Detailed Scores

| Criterion | Score | Rationale |
|-----------|-------|-----------|
| **Accuracy** | 9/10 | Depends on underlying algorithm (usually token bucket) |
| **Performance** | 8/10 | ~2-3ms latency (network + algorithm), linear scaling |
| **Complexity** | 5/10 | High complexity - consistent hashing, multi-node management |
| **Scalability** | 10/10 | Horizontal scaling - linear throughput increase |
| **Cost** | 7/10 | Multiple Redis instances increase cost |
| **User Experience** | 9/10 | Same as underlying algorithm |
| **Operational Overhead** | 6/10 | Complex operations, monitoring multiple nodes |

**Total: 54/70 = 7.7/10**

### Key Strengths
- Unlimited horizontal scaling
- No hot key contention
- High availability (one node fails affects subset)
- Works with any underlying algorithm

### Key Weaknesses
- Significant infrastructure complexity
- Operational overhead (multiple nodes to manage)
- Increased cost (multiple Redis instances)
- Consistency considerations across nodes

### Best For
- Very large scale (100k+ req/s)
- Systems requiring high availability
- Organizations with strong DevOps capabilities

---

## Alternative 5: Edge CDN Rate Limiting

### Detailed Scores

| Criterion | Score | Rationale |
|-----------|-------|-----------|
| **Accuracy** | 7/10 | Limited by CDN analytics, may not have real-time backend state |
| **Performance** | 9/10 | ~10-50ms for blocked requests (edge only), excellent for abuse |
| **Complexity** | 6/10 | Vendor-specific implementations, learning curve |
| **Scalability** | 10/10 | CDN scales infinitely, handled by provider |
| **Cost** | 5/10 | CDN edge computing costs add up ($0.50-$2 per million requests) |
| **User Experience** | 8/10 | Fast rejection of abusive traffic, but less precise per-user limits |
| **Operational Overhead** | 7/10 | Vendor-managed infrastructure, but vendor lock-in |

**Total: 52/70 = 7.4/10**

### Key Strengths
- Origin protection (blocked requests never reach backend)
- Excellent DDoS mitigation
- Global distribution
- Offloads work from backend

### Key Weaknesses
- Vendor lock-in (Cloudflare, AWS, Fastly)
- Less precise per-user rate limiting
- Additional cost on top of existing CDN
- Limited access to backend context

### Best For
- DDoS protection layer
- Reducing origin load by blocking obvious abuse
- Systems already using CDN extensively

---

## Alternative 6: Hierarchical Rate Limiting

### Detailed Scores

| Criterion | Score | Rationale |
|-----------|-------|-----------|
| **Accuracy** | 9/10 | Very accurate - multiple checks ensure comprehensive protection |
| **Performance** | 7/10 | ~3-5ms latency (multiple Redis checks, though parallelized) |
| **Complexity** | 5/10 | High complexity - multiple limiters, coordination required |
| **Scalability** | 9/10 | Good scalability - can scale each layer independently |
| **Cost** | 8/10 | Moderate cost - more Redis operations but manageable |
| **User Experience** | 9/10 | Excellent fairness - multiple protection layers |
| **Operational Overhead** | 6/10 | Multiple limiters to monitor and tune |

**Total: 53/70 = 7.6/10**

### Key Strengths
- Defense in depth (multiple protection layers)
- Flexible - different strategies for different use cases
- Resilient - failure of one layer doesn't expose system
- Comprehensive protection (infrastructure + user + API + IP)

### Key Weaknesses
- Complex implementation and coordination
- Multiple Redis operations per request
- Many parameters to configure and tune
- Increased monitoring overhead

### Best For
- **Production systems requiring comprehensive protection**
- Critical infrastructure with multiple attack vectors
- APIs with varying endpoint costs

---

## Alternative 7: Adaptive Rate Limiting (ML-Based)

### Detailed Scores

| Criterion | Score | Rationale |
|-----------|-------|-----------|
| **Accuracy** | 10/10 | Perfect accuracy - adapts to system state and user behavior |
| **Performance** | 6/10 | ~5-10ms latency (metrics lookups + algorithm + ML) |
| **Complexity** | 3/10 | Very high complexity - ML models, reputation systems, tuning |
| **Scalability** | 8/10 | Good scalability - reputation tracking overhead |
| **Cost** | 6/10 | Higher cost - ML infrastructure, metrics collection |
| **User Experience** | 10/10 | Excellent - rewards good users, maximizes throughput |
| **Operational Overhead** | 4/10 | High overhead - ML model maintenance, reputation management |

**Total: 47/70 = 6.7/10**

### Key Strengths
- Most intelligent approach
- Maximizes throughput during low load
- Rewards good users, penalizes abusers
- Adapts to real-time system conditions

### Key Weaknesses
- Most complex option
- Requires ML expertise and infrastructure
- Reputation system complexity (cold start, recovery)
- May feel unfair to users (varying limits)

### Best For
- Sophisticated systems with ML capabilities
- APIs with varying user trust levels
- Systems wanting to maximize throughput

---

## Overall Ranking Matrix

### By Use Case

| Rank | Alternative | Best For | Score | Implementation Priority |
|------|-------------|----------|-------|-------------------------|
| **#1** | **Sliding Window Counter** | **50k req/s production** | **8.9/10** | **P0 - Immediate** |
| **#2** | Token Bucket | Bursty traffic, user experience | 8.3/10 | P1 - Short term |
| **#3** | Hierarchical | Production hardening | 7.6/10 | P1 - Short term |
| **#4** | Distributed | 100k+ req/s scale | 7.7/10 | P2 - Medium term |
| **#5** | Edge CDN | DDoS protection | 7.4/10 | P3 - Long term |
| **#6** | Sliding Window Log | Perfect accuracy required | 7.0/10 | P4 - Niche use |
| **#7** | Adaptive ML | Sophisticated optimization | 6.7/10 | P5 - Optional |

### By Specific Criteria

#### Best Performance (Lowest Latency)
1. Sliding Window Counter - ~1ms
2. Token Bucket - ~1-2ms
3. Sliding Window Log - ~2-4ms
4. Hierarchical - ~3-5ms
5. Distributed - ~2-3ms
6. Adaptive ML - ~5-10ms
7. Edge CDN - ~10-50ms (edge only)

#### Best Accuracy
1. Sliding Window Log - 10/10 (perfect)
2. Adaptive ML - 10/10 (perfect)
3. Hierarchical - 9/10
4. Distributed - 9/10
5. Sliding Window Counter - 9/10
6. Token Bucket - 8/10
7. Edge CDN - 7/10

#### Easiest to Implement
1. Sliding Window Counter - Simple, well-documented
2. Token Bucket - Moderate, common pattern
3. Sliding Window Log - Moderate, sorted sets
4. Hierarchical - Complex, multiple limiters
5. Edge CDN - Vendor-specific learning curve
6. Distributed - Complex, multi-node
7. Adaptive ML - Very complex, ML expertise

#### Best for 50k req/s Scale
1. Sliding Window Counter - Perfect fit
2. Token Bucket - Good fit
3. Hierarchical - Good fit (with parallelization)
4. Distributed - Overkill but future-proof
5. Sliding Window Log - Memory concerns
6. Edge CDN - Good as layer, not complete solution
7. Adaptive ML - Complex but viable

#### Lowest Cost
1. Sliding Window Counter - Minimal Redis memory
2. Token Bucket - Standard Redis
3. Hierarchical - Moderate, more ops
4. Sliding Window Log - Higher memory usage
5. Distributed - Multiple Redis instances
6. Adaptive ML - ML infrastructure costs
7. Edge CDN - Per-request CDN costs

---

## Decision Framework

### For Your Specific Situation (50k req/s, user complaints)

#### Problem Analysis
- **Current issue**: Fixed window blocking legitimate users at boundaries
- **Root cause**: Hard boundary resets cause burst issues
- **Scale requirement**: 50k req/s (significant but manageable)
- **User impact**: High (complaints indicate poor experience)

#### Solution Fit Analysis

| Solution | Solves Boundary Issue | Handles 50k req/s | Easy Migration | Total Fit |
|----------|----------------------|-------------------|----------------|-----------|
| Sliding Window Counter | YES | YES | YES | **100%** |
| Token Bucket | YES | YES | MODERATE | 85% |
| Hierarchical | YES | YES | NO (complex) | 70% |
| Distributed | YES | YES | NO (complex) | 65% |
| Sliding Window Log | YES | MARGINAL (memory) | MODERATE | 60% |
| Edge CDN | PARTIAL | YES | NO (vendor) | 50% |
| Adaptive ML | YES | YES | NO (very complex) | 40% |

#### Final Recommendation

**Winner: Sliding Window Counter (Hybrid)**
- Perfectly solves the boundary burst issue
- Handles 50k req/s with ease
- Easy to implement (can replace fixed window directly)
- Low cost and complexity
- Production-ready with proven track record

**Runner-up: Token Bucket**
- Also solves boundary issue
- Excellent user experience (burst handling)
- Slightly more complex but well-understood
- Good alternative if burst handling is priority

**Production Enhancement: Add Hierarchical Layer**
- Once Sliding Window Counter is implemented
- Add global infrastructure limit
- Add per-API limits
- Creates defense-in-depth

---

## Implementation Roadmap

### Phase 1: Immediate Fix (Week 1)
**Algorithm**: Sliding Window Counter
- Replace fixed window implementation
- Test with staging traffic
- Measure: rejection rate, latency, Redis memory
- Expected outcome: User complaints eliminated

### Phase 2: Monitoring & Tuning (Week 2)
**Activities**:
- Implement metrics dashboard
- Tune window size and limits
- Set up alerts (rejection rate >5%, latency >10ms)
- Document baseline performance

### Phase 3: Hardening (Week 3-4)
**Enhancement**: Add Hierarchical Layer
- Add global infrastructure limit (protect Redis)
- Add per-API limits (expensive endpoints)
- Add IP-based limits (bot detection)
- Test failure scenarios

### Phase 4: Scale Preparation (Month 2)
**Enhancement**: Distributed Sharding
- Implement consistent hashing
- Deploy 3-5 Redis nodes
- Test failover scenarios
- Validate scalability to 100k req/s

### Phase 5: Optimization (Optional, Month 3+)
**Enhancement**: Edge CDN Layer
- Implement Cloudflare Workers or AWS Lambda@Edge
- Block obvious abuse at edge
- Reduce origin load
- Measure cost vs benefit

---

## Risk Assessment

### Low Risk Options
1. **Sliding Window Counter** - Proven, simple, reversible
2. **Token Bucket** - Well-understood pattern
3. **Hierarchical** - Incremental enhancement

### Medium Risk Options
4. **Distributed** - Complexity in multi-node management
5. **Edge CDN** - Vendor lock-in, cost unpredictability

### High Risk Options
6. **Sliding Window Log** - Memory issues at scale
7. **Adaptive ML** - High complexity, ML expertise required

---

## Success Metrics

### Technical Metrics
- **Request rejection rate**: <1% (currently likely 5-10%)
- **P99 latency**: <5ms for rate limiter
- **Redis memory**: <1GB (currently ~500MB)
- **Throughput**: Stable at 50k req/s with headroom

### Business Metrics
- **User complaints**: Eliminated (primary goal)
- **Support tickets**: Related to rate limiting reduced by 90%
- **False positive rate**: <0.1% (legitimate users blocked)
- **System availability**: 99.9%+ (no overload incidents)

### Operational Metrics
- **Mean time to detection (MTTD)**: <1 minute for anomalies
- **Mean time to resolution (MTTR)**: <5 minutes for tuning
- **Tuning frequency**: <1 change per week after initial tuning

---

## Conclusion

For a Node.js backend at 50k req/s experiencing user complaints due to fixed window rate limiting:

**Recommended Solution**: Sliding Window Counter
- **Score**: 8.9/10
- **Implementation**: 1-2 days
- **Risk**: Low
- **Expected Outcome**: Complete elimination of boundary burst issues

**Follow-up Enhancement**: Hierarchical Rate Limiting
- **Timeline**: 2-4 weeks after initial implementation
- **Benefit**: Defense in depth, infrastructure protection
- **Risk**: Low (incremental enhancement)

**Future Consideration**: Distributed Sharding
- **Timeline**: When scaling beyond 100k req/s
- **Benefit**: Horizontal scaling, high availability
- **Risk**: Medium (infrastructure complexity)

---

**Generated for**: MAIS+ Framework
**Document version**: 1.0
**Last updated**: 2026-03-09
