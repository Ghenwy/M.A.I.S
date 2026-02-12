# Backend Mastery - References

Condensed reference guide for senior backend engineering (2025 standards).

## Technology Decision Matrix

### Language Selection

| Need | Choose | Rationale |
|-------|---------|-----------|
| Rapid dev, real-time | Node.js + NestJS | npm ecosystem, WebSockets |
| Data/ML integration | Python + FastAPI | PyTorch, pandas |
| High concurrency | Go + Gin/Fiber | Goroutines, low latency |
| Max performance | Rust + Axum | Memory safety, zero-cost abstractions |
| Full-stack TypeScript | Node.js + NestJS | Type safety across stack |

### Framework Selection - Node.js

| Framework | Use Case | Trade-off |
|-----------|----------|----------|
| NestJS | Enterprise apps | More boilerplate, excellent modularity |
| Express | Simple APIs | Minimal, flexibility requires discipline |
| Fastify | Performance | Smaller ecosystem than Express |

### Database Selection

| Use Case | Database | Why |
|-----------|----------|-------|
| ACID needed | PostgreSQL | Strong consistency, JSONB |
| Flexible schema | MongoDB | Document-oriented, horizontal scaling |
| Cache/sessions | Redis | Sub-millisecond latency |
| Analytics | ClickHouse | Columnar, compression |

## Architecture Patterns - Quick Reference

### CQRS (Command Query Responsibility Segregation)

```
Write Side (Commands):    Read Side (Queries):
CreateOrder                      GetOrderById
UpdateOrder                      GetUserOrders
DeleteOrder                      SearchOrders
         ↓ (Events)        ↑
┌─────────┐              ┌─────────┐
│  Write   │ → Events →  │  Read    │
│  DB      │              │  DB      │
│(Postgres)│              │(MongoDB)│
└─────────┘              └─────────┘
```

**When:** Different read/write patterns, complex queries, read-heavy

### Saga Pattern (Distributed Transactions)

**Choreography:** OrderService → InventoryService → ShippingService
**Orchestration:** SagaOrchestrator coordinates all services

**Compensation:** If any step fails, execute compensating transaction

### Circuit Breaker (Opossum)

```
States: CLOSED → HALF_OPEN → OPEN → HALF_OPEN → CLOSED
Config: timeout=3000ms, errorThreshold=50%, resetTimeout=30000ms
Fallback: Return cached response or default value
```

## API Design Quick Reference

### RESTful Conventions

```
GET    /api/v1/users              # List
GET    /api/v1/users/:id          # Get single
POST   /api/v1/users              # Create
PUT    /api/v1/users/:id          # Full update
PATCH  /api/v1/users/:id          # Partial update
DELETE /api/v1/users/:id          # Delete
```

### Status Codes

| Code | Meaning |
|-------|---------|
| 200 | Success GET/PUT/PATCH |
| 201 | Created (POST) |
| 204 | No Content (DELETE) |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 422 | Validation Error |
| 429 | Rate Limit |
| 500 | Internal Error |

## Security 2025 - Critical Controls

### OWASP Top 10 (2025) Mitigation

1. **Supply Chain** - npm audit, Dependabot, lock files
2. **Mishandling Errors** - Generic errors, no stack traces in production
3. **Broken Access Control** - RBAC, deny-by-default
4. **Cryptographic** - Argon2id, TLS 1.3, AES-256 at rest
5. **Injection** - Parameterized queries, input validation
6. **Insecure Design** - Threat modeling, defense in depth
7. **Misconfiguration** - Security headers, disable directory listing
8. **Vulnerable Components** - SCA, regular updates
9. **Authentication** - MFA for admin, rate limiting (10/15min)
10. **SSRF** - Validate URLs, allow-list for remote resources

### Authentication Decision Matrix

| Use Case | Method | Notes |
|-----------|----------|-------|
| Web SPA | OAuth 2.1 Authorization Code + PKCE | PKCE prevents interception |
| Mobile | OAuth 2.1 Authorization Code + PKCE | Native apps support PKCE |
| Server-to-Server | Client credentials + mTLS | Mutual TLS |
| Public API | API keys with scopes | Hash stored keys, rate limits |
| High Security | WebAuthn/FIDO2 | Phishing-resistant, passwordless |

## Performance Optimization Checklist

### Database (PostgreSQL)

- [ ] Index frequently queried columns (30% I/O reduction)
- [ ] Use connection pooling (5-10x improvement)
- [ ] Avoid N+1 queries (use JOINs or DataLoader)
- [ ] EXPLAIN ANALYZE slow queries
- [ ] Partition large tables
- [ ] Use READ COMMITTED isolation for high concurrency

### Caching (Redis)

- [ ] Cache frequently accessed data (user profiles, config)
- [ ] Set appropriate TTL (balance freshness vs performance)
- [ ] Invalidate cache on write (cache-aside pattern)
- [ ] Use cache keys with pattern: `resource:id:attribute`
- [ ] Monitor hit rates (target >80%)

### Application Performance

- [ ] Profile before optimizing
- [ ] Use compression (gzip, brotli)
- [ ] CDN for static assets (50%+ latency reduction)
- [ ] HTTP/2 multiplexing
- [ ] Connection keep-alive

## DevOps Deployment Checklist

### Strategy

- [ ] Blue-Green: Zero downtime, instant rollback
- [ ] Canary: Gradual rollout (1% → 5% → 25% → 100%)
- [ ] Feature Flags: Decouple deployment from release

### Kubernetes

- [ ] Liveness/Readiness probes configured
- [ ] Resource limits (requests, limits) defined
- [ ] Horizontal Pod Autoscaler enabled
- [ ] ConfigMaps/Secrets for configuration
- [ ] Rolling update strategy configured

## Debugging Scientific Method

1. **Observe** - Gather symptoms and data
2. **Hypothesize** - Form theories about cause
3. **Test** - Verify or disprove theories
4. **Iterate** - Refine understanding
5. **Fix** - Apply solution
6. **Verify** - Confirm fix works

## Testing Pyramid (70-20-10)

```
       /E2E\          10%
     /------------\
  70% - Unit Tests (Fast, cheap, isolate bugs)
     /------------\
    /Integr.\      20% - Integration Tests (Component interaction)
     /------------\
     /   Unit     70% - Unit Tests (Mock dependencies, fixtures)
```

### Framework Matrix

| Language | Frameworks | Testing |
|----------|-------------|---------|
| Node.js | Vitest, Jest, SuperTest | Nock, nock |
| Python | Pytest, Unittest | pytest-mock, factory_boy |
| Go | testing, testify | gomock |

---

**Resources:** See SKILL.md for full capabilities
