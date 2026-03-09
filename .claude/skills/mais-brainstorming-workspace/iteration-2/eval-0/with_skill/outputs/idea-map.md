# Idea Map - API Rate Limiting Solutions
**Brainstorming Method**: SCAMPER
**Date**: 2026-03-09

---

## Mind Map Visualization

```mermaid
mindmap
  root((API Rate Limiting
  Solutions @ 50k req/s))
    1.Token Bucket Algorithm
      Score: 82.2/100
      Rank: WINNER
      Industry standard
      Burst tolerance
      Redis Lua script
      Risk: Script complexity
      Mitigation: Comprehensive testing
    2.Sliding Window Log
      Score: 74.4/100
      Rank: 2
      Precision tracking
      Redis ZSET
      True rolling window
      Risk: Memory usage
      Mitigation: TTL + monitoring
    3.Adaptive Rate Limiting
      Score: 72.8/100
      Rank: 3
      User tier based
      Behavioral scoring
      Reduced false positives
      Risk: Classification logic
      Mitigation: Transparency + audit
    4.Distributed Shard-Aware
      Score: 71.1/100
      Rank: 4
      Horizontal scaling
      Redis Cluster
      Geo-distribution
      Risk: Shard management
      Mitigation: Auto-sharding
    5.Hierarchical Rate Limiting
      Score: 70.0/100
      Rank: 5
      Burst + Sustained
      Two-tier buckets
      Flexible patterns
      Risk: Configuration complexity
      Mitigation: Admin UI
    6.Leaky Bucket Queue
      Score: 66.7/100
      Rank: 6
      Queue-based processing
      Smooth output rate
      Delay vs reject
      Risk: Queued latency
      Mitigation: Size limits
    7.Edge CDN Rate Limiting
      Score: 61.7/100
      Rank: 7
      Edge enforcement
      Reduced origin load
      DDoS protection
      Risk: Limited logic
      Mitigation: Hybrid approach

    classDef winner fill:#00C853,stroke:#1B5E20,color:#fff
    classDef high fill:#1E90FF,stroke:#0B0B45,color:#fff
    classDef medium fill:#FF9800,stroke:#E65100,color:#fff
    classDef low fill:#F44336,stroke:#B71C1C,color:#fff

    class 1.Token Bucket Algorithm winner
    class 2.Sliding Window Log,3.Adaptive Rate Limiting high
    class 4.Distributed Shard-Aware,5.Hierarchical Rate Limiting,6.Leaky Bucket Queue medium
    class 7.Edge CDN Rate Limiting low
```

---

## Idea Relationships

### Primary Recommendation: Token Bucket Algorithm
**Directly solves**: Fixed window's "reset cliff" problem
**Enables**: Burst tolerance while maintaining long-term rate
**Prerequisite for**: Hierarchical rate limiting (can add tiers later)

### Complementary Approaches

**Token Bucket + Adaptive Rate Limiting**:
- Token bucket provides base algorithm
- Adaptive adds user tier intelligence
- Combined score potential: 85-90/100

**Token Bucket + Distributed Shard-Aware**:
- Token bucket solves algorithm issue
- Shard-aware solves scalability issue
- Combined score potential: 80-85/100 (feasibility drops)

**Token Bucket + Edge CDN**:
- Token bucket at origin (smart limits)
- Edge CDN for simple per-IP limits (DDoS)
- Defense in depth strategy

### Evolution Path

```
Phase 1 (Now):     Token Bucket Algorithm (82.2/100)
                   ↓
Phase 2 (Q2):      + Adaptive Rate Limiting (72.8/100)
                   ↓
Phase 3 (Q3):      + Distributed Shard-Aware (71.1/100)
                   ↓
Phase 4 (Q4):      + Edge CDN Rate Limiting (61.7/100)
```

### Alternative Standalone Paths

**If token bucket not feasible**:
1. Sliding Window Log (74.4/100) - Most accurate, higher memory
2. Adaptive Rate Limiting (72.8/100) - Best UX, more complex

**If scalability is priority**:
1. Distributed Shard-Aware (71.1/100) - Best for >100k req/s
2. Edge CDN Rate Limiting (61.7/100) - Offload from origin

---

## SCAMPER Analysis Applied

| Letter | Idea Generated | Score | Notes |
|--------|----------------|-------|-------|
| **S**ubstitute | Token Bucket | 82.2 | Replace fixed window with token bucket |
| **C**ombine | Hierarchical | 70.0 | Burst + Sustained buckets combined |
| **A**dapt | Adaptive | 72.8 | Adapt limits to user tier and behavior |
| **M**odify | Sliding Window | 74.4 | Modify window to true sliding (not fixed) |
| **P**ut to other use | Leaky Bucket | 66.7 | Queue concept repurposed for rate limiting |
| **E**liminate | Edge CDN | 61.7 | Eliminate origin load by pushing to edge |
| **R**everse | Distributed | 71.1 | Reverse logic: scale out instead of scale up |

---

## Key Insights

### Problem Diagnosis
Fixed window rate limiting has fundamental flaw: all requests at window start succeed, then block until reset. This creates:
- Unfair user experience (timing matters more than rate)
- False positives for legitimate bursty traffic
- Inability to handle realistic usage patterns

### Solution Spectrum

**Accuracy vs Complexity Trade-off**:
```
High Accuracy     Medium Accuracy    Low Accuracy
Sliding Window    Token Bucket       Fixed Window
High Complexity   Medium Complexity  Low Complexity
```

**Scalability vs Control Trade-off**:
```
High Scale        Medium Scale       Low Scale
Edge CDN          Distributed        Single Redis
Low Control       Medium Control     High Control
```

**Flexibility vs Simplicity Trade-off**:
```
High Flexibility  Medium Flexibility  Low Flexibility
Adaptive          Hierarchical       Token Bucket
High Complexity   Medium Complexity  Low Complexity
```

### Decision Framework

**Choose Token Bucket if**:
- Need balanced solution (accuracy + simplicity)
- Industry standard is important
- Want proven, battle-tested approach
- Have Redis infrastructure in place

**Choose Sliding Window if**:
- Accuracy is critical
- Memory is not constrained
- Simple logic preferred over Lua scripts

**Choose Adaptive if**:
- User experience is top priority
- Have multiple user tiers
- Can handle classification complexity

**Choose Distributed if**:
- Scaling beyond 50k req/s
- Need horizontal scalability
- Have Redis Cluster expertise

**Choose Edge CDN if**:
- DDoS protection is critical
- Want to reduce origin load
- Have CDN in place

---

## Risk-Adjusted Rankings

| Rank | Idea | Score | Risk Level | Risk-Adjusted Score |
|------|------|-------|------------|---------------------|
| 1 | Token Bucket | 82.2 | Medium | 82.2 (recommended) |
| 2 | Sliding Window | 74.4 | Medium | 72.0 |
| 3 | Adaptive | 72.8 | High | 65.5 |
| 4 | Distributed | 71.1 | High | 64.0 |
| 5 | Hierarchical | 70.0 | Medium | 66.5 |
| 6 | Leaky Bucket | 66.7 | Medium | 63.4 |
| 7 | Edge CDN | 61.7 | Low | 58.6 |

**Risk Adjustment Formula**: Score * (1 - RiskFactor)
- Low Risk: Factor = 0.05
- Medium Risk: Factor = 0.10
- High Risk: Factor = 0.15

---

## Implementation Complexity Matrix

| Idea | Dev Time | Ops Complexity | Risk | Total Effort |
|------|----------|----------------|------|--------------|
| Token Bucket | 2-3 days | Medium | Medium | **Medium** |
| Sliding Window | 3-4 days | Low | Medium | **Medium** |
| Adaptive | 2-3 weeks | High | High | **High** |
| Distributed | 3-4 weeks | High | High | **Very High** |
| Hierarchical | 1-2 weeks | Medium | Medium | **Medium-High** |
| Leaky Bucket | 1-2 weeks | Medium | Medium | **Medium** |
| Edge CDN | 1-2 weeks | Low | Low | **Low-Medium** |

---

*Generated by MAIS+ Brainstorming v3.3*
*Method: SCAMPER | 7 Ideas | Winner: Token Bucket (82.2/100)*
