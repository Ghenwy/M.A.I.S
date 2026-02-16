---
name: mais-backend-mastery
description: "Backend mastery skill for senior engineers architecting scalable systems. Use when designing APIs, implementing security, optimizing databases, or leading backend teams. Typical cases: microservices architecture, event-driven design, OAuth 2.1 + JWT, PostgreSQL optimization, Redis caching, CI/CD pipelines. Use by invoking skill with architecture context. Capabilities include CQRS, Saga, circuit breakers, rate limiting, distributed tracing, and 2025 security standards with MAIS+ quality."
---

# MAIS+ Backend Mastery v2.1

> Senior backend engineering with production-ready patterns and MAIS+ quality.
> **IA-first, evidence-driven, security-first, scalable-by-design.**

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain`: `enterprise` for corporate backends, `startup` for rapid development.
2. Apply MAIS+ security standards: OWASP Top 10 2025 compliance required.
3. Use MAIS+ observability: distributed tracing, structured logging, metrics.
4. Performance target: < 100ms p95 latency, > 99.9% uptime.
5. Apply MAIS+ color coding for status:
   - `mais-green`: Healthy, optimal
   - `mais-lime`: Degraded, needs attention
   - `mais-navy`: Critical, immediate action

---

## IA-First Contract

**Inputs**:
- `architecture_type`: monolith | microservices | serverless | hybrid
- `scale_target`: users/second, data volume, availability requirement
- `stack_preference`: Node.js | Python | Go | Java | Rust
- `compliance_requirements`: SOC2 | HIPAA | GDPR | PCI-DSS | none

**Constraints**:
- OWASP Top 10 2025 compliance mandatory
- No single point of failure
- Horizontal scaling capability
- Audit logging for sensitive operations
- Secrets in environment variables only

**Outputs**:
- Architecture decision record (ADR)
- API design specification
- Security implementation guide
- Performance optimization plan
- Deployment strategy

**Quality Gates**:
- p95 latency < 100ms
- Availability >= 99.9%
- Security scan passes
- All secrets externalized
- Rollback path validated

**Error Codes**:
| Code | Description | Action |
|------|-------------|--------|
| `BACK-ARCH-NO-DECISION` | Architecture not decided | Run decision matrix |
| `BACK-SEC-OWASP-FAIL` | OWASP violation | Address immediately |
| `BACK-PERF-SLOW-QUERY` | Query > 100ms | Add index or optimize |
| `BACK-N+1-DETECTED` | N+1 query pattern | Use JOIN or batch |
| `BACK-NO-ROLLBACK` | Missing rollback path | Create rollback strategy |
| `BACK-SECRET-HARDCODED` | Secret in code | Move to env var |

---

## Workflow (F0-F4)

### F0: Architecture Decision

**Objective**: Choose optimal architecture for requirements.

**Decision Matrix**:
| Factor | Monolito | Microservicios | Serverless |
|--------|----------|----------------|------------|
| Team Size | < 10 devs | > 20 devs | Variable |
| Complexity | Baja | Alta | Media |
| Time to Market | Rápido | Lento | Medio |
| Scalability | Vertical | Horizontal | Auto |
| Ops Overhead | Bajo | Alto | Cero |
| Cost (Low Traffic) | Bajo | Alto | Bajo |
| Cost (High Traffic) | Medio | Medio | Alto |

**Recommendation Engine**:
```
IF team < 10 AND domain_unclear THEN monolito
IF team > 20 AND bounded_contexts_clear THEN microservicios
IF traffic_variable AND team_small THEN serverless
IF compliance_strict THEN monolito_or_private_cloud
```

---

### F1: API Design

**Objective**: Design consistent, performant APIs.

**API Style Selection**:
| Style | Use When | Performance | Complexity |
|-------|----------|-------------|------------|
| REST | Public APIs, CRUD | Moderate | Low |
| GraphQL | Flexible data needs | Moderate | Medium |
| gRPC | Internal services | 7-10x REST | High |

**REST Best Practices**:
```
Resource Naming:
- Use nouns, not verbs: /users, /orders
- Use plurals: /users/{id}
- Nest for relationships: /users/{id}/orders

HTTP Methods:
- GET: Read (idempotent)
- POST: Create
- PUT: Replace entire resource
- PATCH: Partial update
- DELETE: Remove

Status Codes:
- 200: Success
- 201: Created
- 204: No Content (DELETE success)
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 409: Conflict
- 422: Validation Error
- 429: Rate Limited
- 500: Server Error
```

---

### F2: Security Implementation

**Objective**: Implement 2025 security standards.

**OAuth 2.1 + JWT Flow**:
```
1. Authorization Code Flow with PKCE
   ┌─────────┐                  ┌─────────┐
   │  Client │───auth request──▶│   Auth  │
   │         │◀──code + PKCE────│  Server │
   │         │───token request──▶│         │
   │         │◀──access token────│         │
   └─────────┘                  └─────────┘

2. Token Configuration
   - Access Token: 15 min expiry, RS256
   - Refresh Token: 7 days, rotation on use
   - ID Token: User info, 1 hour

3. Validation Checklist
   - [ ] Verify signature
   - [ ] Check expiry
   - [ ] Validate issuer
   - [ ] Check audience
   - [ ] Verify claims
```

**Password Security 2025**:
```python
# Argon2id (replaces bcrypt)
from argon2 import PasswordHasher

ph = PasswordHasher(
    time_cost=3,        # Iterations
    memory_cost=65536,  # 64 MB
    parallelism=4,      # Threads
    hash_len=32,
    salt_len=16
)

# Hash
hashed = ph.hash(password)

# Verify
try:
    ph.verify(hashed, password)
except VerifyMismatchError:
    # Invalid password
```

**OWASP Top 10 2025 Mitigation**:
| Vulnerability | Mitigation |
|---------------|------------|
| Broken Access Control | RBAC + deny-by-default |
| Cryptographic Failures | TLS 1.3, Argon2id, AES-256-GCM |
| Injection | Parameterized queries, ORM |
| Insecure Design | Threat modeling, security review |
| Security Misconfiguration | Hardened defaults, IaC |
| Vulnerable Components | Dependency scanning, SCA |
| Auth Failures | MFA, rate limiting, session management |
| Data Integrity | Input validation, signed payloads |
| Logging Failures | Structured logging, alerting |
| SSRF | Allowlist, network segmentation |

---

### F3: Performance Optimization

**Objective**: Achieve < 100ms p95 latency.

**Database Optimization**:
```sql
-- Indexing Strategy
-- B-tree: Equality and range queries
CREATE INDEX idx_users_email ON users(email);

-- GIN: Full-text search, arrays
CREATE INDEX idx_posts_content ON posts USING gin(to_tsvector('english', content));

-- Partial: Filter common queries
CREATE INDEX idx_active_users ON users(email) WHERE active = true;

-- Covering: Include columns to avoid table lookup
CREATE INDEX idx_orders_user_date ON orders(user_id, created_at) INCLUDE (total);
```

**Connection Pooling**:
```yaml
# HikariCP Configuration
maximumPoolSize: 20
minimumIdle: 5
idleTimeout: 300000
connectionTimeout: 20000
maxLifetime: 1200000
leakDetectionThreshold: 60000
```

**Caching Strategy**:
```
Cache-Aside Pattern:
┌─────────┐     miss     ┌─────────┐
│  Client │─────────────▶│   API   │
└─────────┘              └────┬────┘
                              │
     ┌────────────────────────┼────────────────────────┐
     │                        │                        │
     ▼                        ▼                        ▼
┌─────────┐              ┌─────────┐              ┌─────────┐
│  Redis  │◀──set/get────│  Cache  │◀──query─────│Database │
│ Cluster │              │ Layer   │              │         │
└─────────┘              └─────────┘              └─────────┘

Cache Rules:
- Cache reads, invalidate on writes
- TTL based on data freshness needs
- Cache warmup on startup
- Fallback on cache failure
```

**N+1 Prevention**:
```typescript
// BAD: N+1 queries
const users = await getUsers();
for (const user of users) {
  user.orders = await getOrders(user.id); // N queries!
}

// GOOD: Batch loading
const users = await getUsers();
const userIds = users.map(u => u.id);
const orders = await getOrdersByUserIds(userIds); // 1 query
const ordersByUser = groupBy(orders, 'userId');
users.forEach(u => u.orders = ordersByUser[u.id] || []);
```

---

### F4: Reliability Engineering

**Objective**: Achieve > 99.9% availability.

**Circuit Breaker Pattern**:
```javascript
const breaker = new CircuitBreaker(externalService, {
  timeout: 3000,
  errorThresholdPercentage: 50,
  resetTimeout: 30000
});

breaker.fallback(() => cachedResponse);

try {
  const result = await breaker.fire();
} catch (err) {
  // Circuit is open, fallback used
}
```

**Saga Pattern (Distributed Transactions)**:
```
Choreography Saga:
Order Service → OrderCreated
   ├── Inventory Service → ReserveStock → StockReserved
   ├── Payment Service → ProcessPayment → PaymentProcessed
   └── Shipping Service → CreateShipment → ShipmentCreated

Compensation (on failure):
   ← ReleaseStock
   ← RefundPayment
   ← CancelShipment
```

**Rate Limiting**:
```javascript
// Token Bucket Algorithm
class RateLimiter {
  constructor(rate, capacity) {
    this.rate = rate;        // Tokens per second
    this.capacity = capacity;
    this.tokens = capacity;
    this.lastRefill = Date.now();
  }

  consume(tokens = 1) {
    this.refill();
    if (this.tokens >= tokens) {
      this.tokens -= tokens;
      return true;
    }
    return false;
  }

  refill() {
    const now = Date.now();
    const elapsed = (now - this.lastRefill) / 1000;
    this.tokens = Math.min(
      this.capacity,
      this.tokens + elapsed * this.rate
    );
    this.lastRefill = now;
  }
}
```

---

## CAPACIDADES v2.0

### 0. Endpoint Inventory (MAIS+ Contract Discovery)

```javascript
// Auto-discover all API endpoints from code/spec
const fs = require('fs');
const path = require('path');

function discoverEndpoints(projectRoot) {
  const endpoints = [];

  // 1. From Express/Fastify routes
  const routeFiles = glob.sync('**/*route*.{js,ts}', { cwd: projectRoot });
  for (const file of routeFiles) {
    const content = fs.readFileSync(path.join(projectRoot, file), 'utf8');
    // Match: app.get('/path'), router.post('/path'), etc.
    const matches = content.matchAll(/(?:app|router)\.(get|post|put|patch|delete)\(['"`]([^'"`]+)['"`]/g);
    for (const m of matches) {
      endpoints.push({ method: m[1].toUpperCase(), path: m[2], source: file, type: 'route' });
    }
  }

  // 2. From OpenAPI spec
  const specFile = glob.sync('**/openapi*.{yaml,json}', { cwd: projectRoot })[0];
  if (specFile) {
    const spec = YAML.load(path.join(projectRoot, specFile));
    for (const [pathStr, methods] of Object.entries(spec.paths || {})) {
      for (const [method, config] of Object.entries(methods)) {
        endpoints.push({
          method: method.toUpperCase(),
          path: pathStr,
          source: specFile,
          type: 'spec',
          tags: config.tags,
          deprecated: config.deprecated || false
        });
      }
    }
  }

  // 3. From Next.js API routes
  const nextApiFiles = glob.sync('**/pages/api/**/*.{js,ts}', { cwd: projectRoot });
  for (const file of nextApiFiles) {
    const apiPath = file.replace('pages/api', '').replace(/\.(js|ts)$/, '').replace(/\[([^\]]+)\]/g, ':$1');
    endpoints.push({ method: 'ANY', path: `/api${apiPath}`, source: file, type: 'nextjs' });
  }

  return {
    total: endpoints.length,
    byMethod: groupBy(endpoints, 'method'),
    bySource: groupBy(endpoints, 'source'),
    deprecated: endpoints.filter(e => e.deprecated),
    endpoints
  };
}

// Output: { total: 45, byMethod: { GET: 28, POST: 12, ... }, deprecated: [...] }
```

### 1. Architecture Patterns

| Pattern | Use Case | Trade-off |
|---------|----------|-----------|
| CQRS | Read-heavy, write-heavy | Complexity, eventual consistency |
| Event Sourcing | Audit trail, replay | Storage, complexity |
| Saga | Distributed transactions | Coordination overhead |
| Circuit Breaker | External dependencies | Added latency |
| Outbox | Reliable messaging | Storage, polling |

---

### 2. Database Selection

| DB | Best For | Avoid |
|----|----------|-------|
| PostgreSQL | ACID, relations, complex queries | High write volume |
| MongoDB | Flexible schema, hierarchical | Complex relations |
| Redis | Cache, sessions, pub/sub | Persistent data |
| Elasticsearch | Search, analytics | Primary data store |
| Cassandra | High write, time-series | Complex queries |

---

### 3. Deployment Strategies

| Strategy | Downtime | Risk | Rollback |
|----------|----------|------|----------|
| Blue-Green | Zero | Low | Instant |
| Canary | Zero | Medium | Fast |
| Rolling | Minimal | Medium | Moderate |
| Feature Flags | Zero | Low | Instant |

---

## MUST DO

- Apply OWASP Top 10 2025 mitigations
- Use parameterized queries (no SQL concatenation)
- Implement rate limiting on public endpoints
- Use connection pooling (5-10x improvement)
- Cache frequently accessed data
- Log structured, correlated requests
- Implement health checks and readiness probes
- Use circuit breakers for external calls

## MUST NOT DO

- Skip input validation
- Store secrets in code
- Use synchronous calls for external services
- Ignore N+1 queries
- Skip error handling
- Use deprecated cryptographic algorithms
- Hardcode configuration values
- Skip database indexing

---

## MAIS+ Integration

```python
# MAIS+Executor - F3 (qa_global)
if backend_review:
    result = run_skill("mais-backend-mastery", target=codebase)
    if result.security_violations:
        qa_global.status = "FAILED"
        qa_global.failed_steps.append({
            "gate": "BACKEND-SECURITY",
            "errors": result.owasp_violations,
            "severity": "CRITICAL"
        })
```

---

*mais-backend-mastery v2.1 - MAIS+ Framework*
*Production-Ready Backend with 2025 Security Standards*
