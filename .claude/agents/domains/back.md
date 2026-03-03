# Domain Pack: Backend — MAIS+ v2.1

## Stack Core
Node.js 20+ / Python 3.11+ / Java 21 | Express / FastAPI / Spring Boot 3 | PostgreSQL / MongoDB | Redis

## API Design
- REST: versioning /v1/, /v2/ — no breaking changes sin deprecation cycle
- JSON API: Content-Type: application/json, status codes semanticos (200/201/400/401/403/404/409/500)
- OpenAPI 3.1 spec como contrato — generado, no escrito a mano
- Rate limiting: 429 Too Many Requests con Retry-After header
- Pagination: cursor-based para datasets grandes, limit/offset para listas pequeñas

## Database Patterns
- ORM seguro: Prisma / TypeORM / SQLAlchemy — parameterized queries OBLIGATORIO
- Connection pooling: min 2, max 10, validate at startup
- Query timeout: 30s default, configurable via env var
- Migrations: sequenciales, reversibles, nunca destructivas en produccion directa
- Indices: verificar EXPLAIN ANALYZE antes de indexar

## External Calls
- Timeout explicito: connect 5s + read 30s (configurable via env)
- Retry con exponential backoff: base 100ms, max 3 retries, jitter ±10%
- Circuit breaker: 5 failures en 60s -> open, 30s cooldown -> half-open
- No ssl_verify=False: siempre verificar certificados

## Error Handling
- Typed/custom error classes por dominio: AppError, ValidationError, NotFoundError
- No silent catch: catch(e){} prohibido — siempre log + re-raise o mapeo
- Structured logging JSON: {timestamp_utc, level, correlation_id, message}
- No PII en logs: emails, passwords, tokens siempre redactados

## Health and Lifecycle
- /health endpoint: { status: "ok", version, uptime } — latencia <50ms
- /ready endpoint: verifica DB + deps criticas
- Graceful shutdown: drain in-flight (30s timeout), close pool, emit signal
- Config validation at startup: fail fast si env var requerida falta

## Security Gates
- Parameterized queries: OBLIGATORIO (AP-BACK-001 critical)
- No hardcoded credentials (AP-BACK-003 critical)
- Input validation: zod / pydantic / joi en system boundaries
- JWT: HS256/RS256, exp obligatorio, refresh token rotation

---
*MAIS+ Framework v2.1 | Domain Pack: Backend*
