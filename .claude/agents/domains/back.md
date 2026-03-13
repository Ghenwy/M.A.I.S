# Domain Pack: Backend — MAIS+ v2.1

## Stack Core
Node.js 20+ / Python 3.11+ / Java 21 | Express / FastAPI / Spring Boot 3 | PostgreSQL / MongoDB | Redis

## API Design
- REST: versioning /v1/, /v2/ — no breaking changes without deprecation cycle
- JSON API: Content-Type: application/json, semantic status codes (200/201/400/401/403/404/409/500)
- OpenAPI 3.1 spec as contract — generated, not handwritten
- Rate limiting: 429 Too Many Requests with Retry-After header
- Pagination: cursor-based for large datasets, limit/offset for small lists

## Database Patterns
- Safe ORM: Prisma / TypeORM / SQLAlchemy — parameterized queries MANDATORY
- Connection pooling: min 2, max 10, validate at startup
- Query timeout: 30s default, configurable via env var
- Migrations: sequential, reversible, never destructive in production directly
- Indexes: verify EXPLAIN ANALYZE before indexing

## External Calls
- Explicit timeout: connect 5s + read 30s (configurable via env)
- Retry with exponential backoff: base 100ms, max 3 retries, jitter ±10%
- Circuit breaker: 5 failures in 60s -> open, 30s cooldown -> half-open
- No ssl_verify=False: always verify certificates

## Error Handling
- Typed/custom error classes per domain: AppError, ValidationError, NotFoundError
- No silent catch: catch(e){} forbidden — always log + re-raise or map
- Structured logging JSON: {timestamp_utc, level, correlation_id, message}
- No PII in logs: emails, passwords, tokens always redacted

## Health and Lifecycle
- /health endpoint: { status: "ok", version, uptime } — latency <50ms
- /ready endpoint: verify DB + critical deps
- Graceful shutdown: drain in-flight (30s timeout), close pool, emit signal
- Config validation at startup: fail fast if required env var is missing

## Security Gates
- Parameterized queries: MANDATORY (AP-BACK-001 critical)
- No hardcoded credentials (AP-BACK-003 critical)
- Input validation: zod / pydantic / joi at system boundaries
- JWT: HS256/RS256, exp mandatory, refresh token rotation

## Message Queue Patterns
- BullMQ (Node.js): Redis-backed, reliable jobs, rate limiting, concurrency control
- RabbitMQ: AMQP 0-9-1, exchanges (direct/topic/fanout), dead-letter queues mandatory
- Kafka: event streaming, partitioned topics, consumer groups, at-least-once semantics
- All queues: explicit retry policy, DLQ for failed messages, idempotent consumers
- Message schema: versioned (v1/v2), backward-compatible, JSON Schema validation

## Distributed Transaction Patterns
- SAGA pattern: orchestration (central coordinator) or choreography (event-driven)
- Transactional outbox: write event + data in same DB transaction, relay async
- Compensating transactions: define rollback action for each SAGA step
- No distributed locks unless absolutely required (prefer optimistic concurrency)

## API Lifecycle and Versioning
- Deprecation cycle: announce -> deprecation header (Sunset: date) -> 6-month window -> remove
- API versioning: URL path (/v1/) preferred, Accept header for content negotiation
- Breaking change: requires new version, migration guide, consumer notification
- Zero-downtime migration: expand-contract pattern (add new -> migrate consumers -> remove old)

## Connection Pool Governance
- Pool size: min 2, max 10 (configurable via DB_POOL_MIN / DB_POOL_MAX env vars)
- Idle timeout: 10s. Max lifetime: 30min. Eviction on validation failure
- Startup: validate pool connectivity. Fail fast if DB unreachable
- Monitoring: log pool exhaustion events, track wait times

---
*MAIS+ Framework v2.1 | Domain Pack: Backend*
