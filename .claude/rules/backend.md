---
description: Backend rules for external calls, persistence, module boundaries, async/concurrency, observability, lifecycle, and config validation across services, libraries, and scripts
paths:
  - "**/{api,backend,server}/**"
  - "**/*.{py,go,java,sql}"
  - ".claude/core/scripts/**/*.js"
  - ".claude/core/software/**/*.js"
  - "agent-lab/*.js"
  - "maisrag/src/**/*.ts"
---
# Backend Rules -- MAIS+

## External Calls
- ALL outbound calls (HTTP, gRPC, queue publish): set explicit timeout (connect + read).
- Retry with exponential backoff and jitter only for idempotent or explicitly safe operations. Max retries: 3.
- Circuit breaker or explicit fail-fast boundary for downstream dependencies with sustained error rate.

## Persistence
- ALL queries: parameterized statements or ORM safe methods. No string interpolation.
- Use connection pooling only when connections are persistent or shared. Validate pool config at startup.
- Set query timeout. No unbounded result sets without pagination or bounded iteration.

## Module and Boundary Contracts
- Each service, library, or script module: single responsibility. No cross-domain direct coupling.
- Expose capabilities via explicit contracts (interfaces, schemas, typed CLI args, OpenAPI when public).
- Version public APIs. Never break an existing contract without a deprecation path.

## Async and Concurrency
- No orphaned async tasks: every task tracked and awaited or explicitly cancelled.
- Structured concurrency: use async context managers or task groups.
- No global shared mutable state across concurrent requests or parallel jobs.

## Observability
- Structured logging by default. Required fields: timestamp_utc, level, message. Add correlation_id when request/job scoped.
- No PII (emails, passwords, tokens) in log lines.
- Log at system boundaries: entrypoint, outbound call result, error.

## Health and Lifecycle
- Health check endpoint (/health or /ready): required for long-running services.
- Graceful shutdown: required for long-running processes. Drain in-flight work and close connections cleanly.
- Config validated at startup: fail fast with clear error if required env var missing.

## Configuration
- All config from environment variables or secrets manager.
- No hardcoded URLs, ports, or credentials in source code.
- Libraries/scripts: validate args + config before side effects and return explicit errors or exit codes.
- Document all required env vars in README or settings.template.json.

---
*MAIS+ Framework | Backend Rules | Verified: 2026-12-14*
