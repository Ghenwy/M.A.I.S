---
description: Backend rules for external calls (timeout + retry + circuit breaker), database (parameterized queries, pooling, pagination), service boundaries, async/concurrency, structured logging (JSON), health checks, and config validation
---
# Backend Rules -- MAIS+ v10.3.2

## External Calls
- ALL outbound calls (HTTP, gRPC, queue publish): set explicit timeout (connect + read).
- Retry with exponential backoff and jitter. Max retries: 3.
- Circuit breaker for downstream dependencies with sustained error rate.

## Database
- ALL queries: parameterized statements or ORM safe methods. No string interpolation.
- Use connection pooling. Validate pool config at startup.
- Set query timeout. No unbounded result sets without pagination.

## Service Boundaries
- Each service/module: single responsibility. No cross-domain direct coupling.
- Expose capabilities via explicit contracts (interfaces, schemas, OpenAPI).
- Version APIs: /v1/, /v2/. Never break existing contract without deprecation cycle.

## Async and Concurrency
- No orphaned async tasks: every task tracked and awaited or explicitly cancelled.
- Structured concurrency: use async context managers or task groups.
- No global shared mutable state across concurrent requests.

## Logging
- JSON structured logging. Required fields: timestamp_utc, level, correlation_id, message.
- No PII (emails, passwords, tokens) in log lines.
- Log at system boundaries: inbound request, outbound call result, error.

## Health and Lifecycle
- Health check endpoint (/health or /ready): required for all services.
- Graceful shutdown: drain in-flight requests, close connections cleanly.
- Config validated at startup: fail fast with clear error if required env var missing.

## Configuration
- All config from environment variables or secrets manager.
- No hardcoded URLs, ports, or credentials in source code.
- Document all required env vars in README or settings.template.json.

---
*MAIS+ Framework v10.3.2 | Backend Rules | Verified: 2026-03-05*