---
name: mais-backend-mastery
description: "Backend mastery skill for senior engineers architecting scalable systems under MAIS+ standards. ALWAYS invoke when building or designing any backend component, API, authentication, caching, messaging, or reliability layer. ES key patterns: diseñar API, diseño de API, endpoint REST, GraphQL servidor, gRPC servicio, implementar autenticacion, autorizacion, JWT, OAuth 2.1, PKCE, refresh token, RBAC, rate limiting, throttling, circuit breaker, arquitectura backend, microservicios, monolito, serverless, CQRS, event sourcing, cola de mensajes, message queue, kafka, rabbitmq, webhook, websocket backend, base de datos lenta, consulta lenta, query lenta, optimizar consultas, indice base de datos, N+1, conexion pool, pool de conexiones, cache Redis, cachear datos, TTL, invalidar cache, migracion base de datos, schema change, ORM, Prisma, TypeORM, Drizzle, estrategia de despliegue, blue-green, canary deploy, graceful shutdown, health check, sonda de salud, structured logging, log estructurado, tracing distribuido, observabilidad, disponibilidad, latencia, rendimiento backend, escalabilidad, paginacion, cursor pagination, como diseño la API, que arquitectura usar, que base de datos usar, como escalo el backend, como implemento autenticacion, como prevengo N+1, como cacheo, como logueo correctamente, validar input, sanitizar input, middleware backend, endpoint lento, API lenta, backend lento, inyeccion SQL, query parametrizada, timeout backend, servicio externo, llamada externa, retry, backoff, observability, trazabilidad, correlacion, metricas, SLA, uptime, disponibilidad, microservicio lento, cola lenta, evento, saga, transaccion distribuida, compensacion. EN key patterns: design API, API design, build REST endpoint, GraphQL server, gRPC service, implement authentication, authorization, JWT auth, OAuth 2.1, PKCE flow, refresh token rotation, RBAC, rate limiting, throttling, circuit breaker, backend architecture, microservices, monolith, serverless, hybrid architecture, CQRS, event sourcing, message queue, kafka, rabbitmq, webhook handler, websocket server, slow database, slow query, optimize query, database index, N+1 queries, connection pool, Redis cache, cache invalidation, TTL strategy, database migration, schema change, ORM optimization, Prisma, TypeORM, Drizzle, blue-green deployment, canary deploy, graceful shutdown, health check endpoint, readiness probe, structured logging, distributed tracing, observability, availability SLA, p95 latency, backend performance, scalability, cursor pagination, offset pagination, input validation, sanitize input, backend middleware, slow endpoint, API bottleneck, SQL injection, parameterized query, external call timeout, retry with backoff, saga pattern, distributed transaction, compensation, metrics, correlation ID, trace ID, event-driven, outbox pattern, bulkhead. Examples: 'diseña una API REST con JWT y rate limiting para 10k RPS', 'como prevengo queries N+1 con Prisma', 'implementa circuit breaker para llamadas a servicios externos', 'que arquitectura uso para 50k usuarios concurrentes', 'optimiza estas queries PostgreSQL lentas', 'how do I implement CQRS for my order service', 'design rate limiting with token bucket for Express', 'set up structured logging with correlation IDs in Node.js', 'implement graceful shutdown for my Fastify server', 'which database for high write throughput'. Do NOT trigger for: frontend UI components, CSS/Tailwind, React/Svelte components (use mais-frontend-design-patterns), architecture-level ADR generation (use senior-architect), security audit scans (use mais-security-tools), git operations (use mais-git-sync), deployment-only config without backend code context."
---

# MAIS+ Backend Mastery v3.0

> Senior backend engineering: production-ready patterns, TypeScript strict, OWASP 2025, MAIS+ quality.

---

## IA-First Contract

**Inputs**:
- `architecture_type`: monolith | microservices | serverless | hybrid
- `scale_target`: RPS, data volume, SLA
- `stack`: Node.js+TypeScript | Python | Go | Java
- `compliance`: SOC2 | HIPAA | GDPR | PCI-DSS | none

**Outputs** (written to path):
- ADR: `.claude/Framework/DocContratos/Backend/adr-<feature>.md`
- API spec: `.claude/Framework/DocContratos/Backend/api-spec.yaml`
- Performance report: `.claude/Framework/DocContratos/Backend/perf-report.md`
- Security checklist: `.claude/Framework/DocContratos/Backend/security-checklist.md`

**Quality Gates**:
- TypeScript strict — no `any` in service or domain layer (`BACK-TS-ANY-USAGE`)
- p95 latency < 100 ms | availability >= 99.9%
- OWASP Top 10 2025 compliance (`BACK-SEC-VIOLATION`)
- All secrets in env vars (`BACK-SEC-HARDCODED`)
- Connection pool with timeout configured (`BACK-PERF-NO-POOL`)
- Rollback path validated (`BACK-REL-NO-ROLLBACK`)
- Structured logging at all system boundaries (`BACK-OBS-NO-LOGGING`)

**Error Codes**:
| Code | Cause | Action |
|------|-------|--------|
| `BACK-ARCH-NO-DECISION` | Architecture undecided | Run F0 decision matrix |
| `BACK-SEC-VIOLATION` | OWASP Top 10 breach | Apply F2 mitigations immediately |
| `BACK-SEC-HARDCODED` | Secret in source code | Move to env var / secrets manager |
| `BACK-SEC-NO-VALIDATION` | No input schema at boundary | Add zod/joi/yup validation |
| `BACK-PERF-SLOW-QUERY` | Query > 100 ms | EXPLAIN ANALYZE + index (F3) |
| `BACK-PERF-N+1` | N+1 query loop | Use JOIN, include, or batch load |
| `BACK-PERF-NO-INDEX` | Hot column without index | Run EXPLAIN ANALYZE, create index |
| `BACK-PERF-NO-POOL` | No connection pooling | Configure pool with min/max/timeout |
| `BACK-REL-NO-ROLLBACK` | Missing rollback path | Define compensation or blue-green |
| `BACK-REL-NO-CIRCUIT-BREAKER` | Sync call to flaky external service | Wrap with opossum circuit breaker |
| `BACK-REL-NO-TIMEOUT` | External call without timeout | Set connect + read timeout |
| `BACK-OBS-NO-LOGGING` | Missing structured log at boundary | Add traceId + level + timestamp |
| `BACK-TS-ANY-USAGE` | `any` in service or domain layer | Replace with explicit type or `unknown` |

---

## Workflow (F0 -> F5)

**F0** Choose architecture from decision matrix.
**F1** Design API surface (REST / GraphQL / gRPC).
**F2** Apply security layer (auth, input validation, rate limiting).
**F3** Optimise data layer (queries, indexes, caching, pool).
**F4** Add reliability (circuit breaker, saga, health checks, graceful shutdown).
**F5** Wire observability (structured logs, traceId, metrics).

---

### F0: Architecture Decision

| Factor | Monolith | Microservices | Serverless |
|--------|----------|---------------|------------|
| Team | < 10 devs | > 20 devs | Variable |
| Bounded contexts | Unclear | Clear | N/A |
| Scalability | Vertical | Horizontal | Auto |
| Ops overhead | Low | High | Zero |
| Compliance (HIPAA, PCI) | Good | Complex | Risky |
| Time to market | Fast | Slow | Medium |

```
team < 10  AND domain unclear       -> monolith first, extract later
team > 20  AND bounded contexts     -> microservices
traffic variable AND team small     -> serverless for leaf functions
compliance strict (HIPAA, PCI)      -> private cloud + monolith or modular monolith
hybrid                              -> monolith core + serverless for async spikes
```

---

### F1: API Design

**Style selection**:
| Style | Use when | Perf | Complexity |
|-------|----------|------|------------|
| REST | Public APIs, CRUD, mobile clients | Moderate | Low |
| GraphQL | Flexible queries, BFF pattern | Moderate | Medium |
| gRPC | Internal services, streaming, low latency | 7-10x REST | High |

**REST conventions**:
```
Nouns plural:  GET /users  POST /orders  PATCH /users/:id
Relations:     GET /users/:id/orders
Status codes:  201 Create | 204 Delete | 400 Validation | 401 Unauth | 403 Forbidden
               404 NotFound | 409 Conflict | 422 Schema | 429 RateLimited | 500 Error
Pagination:    cursor (stable under concurrent inserts) > offset (simple read-only)
Versioning:    /v1/ prefix -- never break a contract without a version bump
```

**Typed route handler (Node.js + TypeScript)**:
```typescript
import { z } from 'zod';

interface OrderResponse { orderId: string; status: 'pending' | 'confirmed' }

const CreateOrderBody = z.object({
  userId: z.string().uuid(),
  items:  z.array(z.object({ productId: z.string().uuid(), qty: z.number().int().positive() })),
});

app.post<Record<string, never>, OrderResponse>(
  '/v1/orders',
  async (req, res): Promise<void> => {
    const body  = CreateOrderBody.parse(req.body); // schema validation at boundary
    const order = await orderService.create(body);
    res.status(201).json(order);
  }
);
```

---

### F2: Security

**OAuth 2.1 + JWT (2025 standard)**:
```
Authorization Code + PKCE  (implicit flow is deprecated -- do not use)
Access token:  15 min | RS256 | validate sig + exp + iss + aud
Refresh token: 7 days | rotate on use | revoke on suspected breach
```

**JWT validation checklist**:
- [ ] Verify RS256/ES256 signature -- never accept `alg: none`
- [ ] Check `exp` (expiry) and `nbf` (not before)
- [ ] Validate `iss` (issuer) and `aud` (audience)
- [ ] Never store access token in localStorage -- use httpOnly cookie

**Password hashing (Node.js + Argon2id)**:
```typescript
import argon2 from 'argon2'; // npm install argon2

const hash  = await argon2.hash(password, {
  type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 4,
});
const valid = await argon2.verify(hash, candidate);
```

**Input validation at every system boundary** (`BACK-SEC-NO-VALIDATION`):
```typescript
import { z } from 'zod';

const CreateUserSchema = z.object({
  email:    z.string().email().max(254),
  password: z.string().min(12).max(128),
  role:     z.enum(['user', 'admin']),
});

// Never trust req.body directly -- parse throws ZodError on invalid input
const data = CreateUserSchema.parse(req.body);
```

**OWASP Top 10 2025**:
| Vulnerability | Mitigation |
|---------------|------------|
| Broken Access Control | RBAC + deny-by-default; verify ownership before action |
| Cryptographic Failures | TLS 1.3, Argon2id, AES-256-GCM |
| Injection | Parameterized queries / ORM -- never string-concat SQL |
| Insecure Design | Threat model at design phase |
| Security Misconfiguration | Hardened defaults; disable debug endpoints in prod |
| Vulnerable Components | `npm audit` / snyk in CI; no unpatched CRITICAL CVEs |
| Auth Failures | MFA + rate-limit login attempts + session rotation |
| Data Integrity | Input schema validation; signed payloads for webhooks |
| Logging Failures | Structured logs; alert on anomalies; never log PII |
| SSRF | Allowlist outbound domains; block cloud metadata endpoints |

---

### F3: Performance Optimization

**Connection pool (pg + TypeScript)**:
```typescript
import { Pool, PoolClient } from 'pg';

const pool = new Pool({
  max: 20, min: 5,
  idleTimeoutMillis:       30_000,
  connectionTimeoutMillis:  5_000,
  statement_timeout:       10_000, // per-query hard cap -- BACK-REL-NO-TIMEOUT
});

async function query<T>(sql: string, params: unknown[]): Promise<T[]> {
  const client: PoolClient = await pool.connect();
  try {
    const { rows } = await client.query<T>(sql, params); // parameterized -- no concat
    return rows;
  } finally {
    client.release(); // always release to avoid pool exhaustion
  }
}
```

**PostgreSQL indexing strategy**:
```sql
-- B-tree: equality + range (default, covers most cases)
CREATE INDEX idx_users_email ON users(email);

-- GIN: full-text search, JSONB, arrays
CREATE INDEX idx_posts_fts ON posts USING gin(to_tsvector('english', content));

-- Partial: selective queries on large tables
CREATE INDEX idx_active_sessions ON sessions(user_id) WHERE expires_at > NOW();

-- Covering: avoid heap lookup on hot read queries
CREATE INDEX idx_orders_user_date ON orders(user_id, created_at) INCLUDE (status, total);

-- Diagnose before and after any change
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20;
```

**N+1 prevention (TypeScript)**:
```typescript
interface User  { id: string; name: string }
interface Order { id: string; userId: string; total: number }

// BAD: 1 query for users + N queries for each user's orders
const users = await prisma.user.findMany();
for (const u of users) {
  (u as User & { orders: Order[] }).orders = await prisma.order.findMany({ where: { userId: u.id } });
}

// GOOD: Prisma include -- single JOIN query
const users = await prisma.user.findMany({ include: { orders: true } });

// GOOD: raw batch -- 1 parameterized query, any ORM
const orders = await query<Order>('SELECT * FROM orders WHERE user_id = ANY($1)', [userIds]);
```

**Cache-aside (Redis)**:
```typescript
async function getCachedUser(id: string): Promise<User> {
  const cached = await redis.get(`user:${id}`);
  if (cached !== null) return JSON.parse(cached) as User;

  const user = await db.getUser(id);
  await redis.setex(`user:${id}`, 300, JSON.stringify(user)); // TTL 5 min
  return user;
}
// Invalidate on write: await redis.del(`user:${id}`)
```

---

### F4: Reliability Engineering

**Circuit breaker (opossum)**:
```typescript
import CircuitBreaker from 'opossum'; // npm install opossum @types/opossum

const breaker = new CircuitBreaker(callExternalService, {
  timeout:                   3_000, // fail after 3s
  errorThresholdPercentage:  50,    // open after 50% failures
  resetTimeout:              30_000, // probe after 30s
  volumeThreshold:           5,     // min calls before tripping
});

breaker.fallback(() => cachedFallback);
breaker.on('open',     () => log({ level: 'warn', message: 'Circuit open',      service: 'payment' }));
breaker.on('halfOpen', () => log({ level: 'info', message: 'Circuit half-open', service: 'payment' }));
```

**Graceful shutdown (Node.js)**:
```typescript
const server = app.listen(PORT);

async function shutdown(signal: string): Promise<void> {
  log({ level: 'info', message: `${signal} -- shutting down` });
  server.close(async () => {
    await pool.end();    // drain DB pool
    await redis.quit();  // close cache connection
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000); // force exit if drain stalls
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));
```

**Saga pattern (distributed transactions)**:
```
Choreography (event-driven, no central coordinator):
  OrderCreated -> (Inventory) StockReserved -> (Payment) PaymentProcessed -> (Shipping) ShipmentCreated

Compensation on failure:
  PaymentFailed      -> (Inventory) StockReleased
  StockUnavailable   -> (Order) OrderCancelled + (Payment) RefundIssued

Use orchestration (explicit coordinator) when the flow is complex enough that
choreography makes causality hard to trace.
```

**Rate limiter (TypeScript token bucket)**:
```typescript
class RateLimiter {
  private tokens: number;
  private lastRefill: number;

  constructor(private readonly rate: number, private readonly capacity: number) {
    this.tokens = capacity;
    this.lastRefill = Date.now();
  }

  consume(count = 1): boolean {
    const elapsed   = (Date.now() - this.lastRefill) / 1000;
    this.tokens     = Math.min(this.capacity, this.tokens + elapsed * this.rate);
    this.lastRefill = Date.now();
    if (this.tokens >= count) { this.tokens -= count; return true; }
    return false;
  }
}
```

**Health check endpoint**:
```typescript
app.get('/health', async (_req, res) => {
  const db    = await pool.query('SELECT 1').then(() => 'ok').catch(() => 'fail');
  const cache = await redis.ping().then(() => 'ok').catch(() => 'fail');
  const ok    = db === 'ok' && cache === 'ok';
  res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'degraded', db, cache });
});
```

---

### F5: Observability

**Structured logging with traceId**:
```typescript
import { randomUUID } from 'crypto';
import type { Request, Response, NextFunction } from 'express';

type Level = 'debug' | 'info' | 'warn' | 'error';
interface LogEntry {
  timestamp: string;
  level:     Level;
  traceId:   string;
  service:   string;
  message:   string;
  [k: string]: unknown; // extra context fields
}

function log(entry: Omit<LogEntry, 'timestamp'>): void {
  const line: LogEntry = { timestamp: new Date().toISOString(), ...entry };
  process.stdout.write(JSON.stringify(line) + '\n'); // structured -- never log PII
}

// Middleware: propagate or generate traceId per request
function traceMiddleware(req: Request, res: Response, next: NextFunction): void {
  const traceId = (req.headers['x-trace-id'] as string | undefined) ?? randomUUID();
  (req as Request & { traceId: string }).traceId = traceId;
  res.setHeader('x-trace-id', traceId);
  next();
}
```

**Log at system boundaries only** (`BACK-OBS-NO-LOGGING`):
```typescript
// Entry boundary: incoming request
log({ level: 'info', traceId, service: 'orders', message: 'POST /orders received', userId });

// Exit boundary: external call result -- always log, never swallow
try {
  const result = await breaker.fire(payload);
  log({ level: 'info', traceId, service: 'payment', message: 'Payment OK', orderId });
  return result;
} catch (err) {
  log({ level: 'error', traceId, service: 'payment', message: 'Payment failed', error: (err as Error).message });
  throw err; // re-throw -- never silent catch
}
```

---

## Patterns Reference

| Pattern | Use case | Trade-off |
|---------|----------|-----------|
| CQRS | Read-heavy + write-heavy split | Eventual consistency |
| Event Sourcing | Full audit trail, replay | Storage + operational complexity |
| Outbox | Reliable event publish with DB atomicity | Extra table + polling overhead |
| Saga (Choreography) | Distributed transactions, loose coupling | Hard to trace causality |
| Saga (Orchestration) | Distributed transactions, explicit flow | Central coordinator is a bottleneck |
| Circuit Breaker | Isolate flaky external dependencies | Added latency, fallback complexity |
| Bulkhead | Isolate failure domains (thread pools) | Resource overhead |

**Database selection guide**:
| DB | Best for | Avoid when |
|----|----------|------------|
| PostgreSQL | ACID, relations, JSONB, complex queries | Extreme write volume (> 100k/s) |
| MongoDB | Flexible schema, hierarchical documents | Complex joins, strong consistency |
| Redis | Cache, sessions, pub/sub, leaderboards | Primary persistent store |
| Elasticsearch | Full-text search, log analytics | Source of truth for business data |
| Cassandra | Time-series, high sustained write throughput | Complex queries, ad-hoc reads |

---

## Edge Cases

- No `shell: true` in `child_process.spawn` -- command injection vector
- No unbounded queries -- always add `LIMIT` + cursor or offset pagination (`BACK-PERF-SLOW-QUERY`)
- No floating promises -- every async operation must be awaited or explicitly `.catch()`-ed
- TypeScript `any` in service or domain layer -- use `unknown` + type guard or explicit interface (`BACK-TS-ANY-USAGE`)
- Graceful shutdown required for every long-running Node.js service (drain SIGTERM)
- Config validated at startup -- fail fast if required env var is missing; never discover at runtime
- No PII in logs -- emails, passwords, tokens must be [REDACTED] before any log line
- All outbound HTTP calls must set connect + read timeout (`BACK-REL-NO-TIMEOUT`)
- Raw SQL fallback in Prisma / TypeORM must still use parameterized form (`$1`, `:param`)
- External calls in a loop -- always batch; never `await` inside `for` sequentially when parallel is possible

---

## Output Artifacts

```
.claude/Framework/DocContratos/Backend/
+-- adr-<feature>.md          # Architecture Decision Record
+-- api-spec.yaml             # OpenAPI 3.1 spec
+-- perf-report.md            # Query analysis + index recommendations
+-- security-checklist.md     # OWASP Top 10 compliance evidence
```

---

*mais-backend-mastery v3.0 - MAIS+ Framework*
*Production-Ready Backend | TypeScript strict | OWASP 2025 | Node.js patterns*
