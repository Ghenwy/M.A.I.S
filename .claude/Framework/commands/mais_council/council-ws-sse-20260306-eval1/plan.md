# Implementation Plan — council-ws-sse-20260306-eval1
# Topic: SSE Notification System for MAIS+ Dashboard
# Agent: mais_cto (Phase 2 — Challenger Validation + Plan)
# Date: 2026-03-06

---

## Stress-Test of [DECISION]

Before committing to the plan, applying challenger validation:

**Q1: What fails first if this decision is wrong?**
If SSE is wrong and WebSocket was correct, the failure mode is: a future requirement emerges where the dashboard must SEND data back to the server on the same channel in real-time (e.g., user acknowledges an alert, the notification channel must also carry user input). This would require adding a REST endpoint OR migrating to WebSocket. Migration cost: one adapter rewrite, no domain logic change (hexagonal port design). Risk: LOW. Mitigation: REST endpoints for all user-initiated actions are already the pattern.

**Q2: Hidden dependencies between agent tasks?**
YES — critical sequencing constraint:
- Backend `NotificationEmitter` singleton MUST exist before Frontend `EventSource` can connect.
- Typed `NotificationEventType` enum MUST be defined before both Backend emitter AND Frontend handler.
- `Boot.ts` wiring (singleton NotificationService) MUST happen before any panel subscribes.
- Order: Types -> Backend emitter + ring buffer -> Server SSE endpoint -> Frontend NotificationService -> Panel subscriptions -> TopPanel polling removal.

**Q3: What must be sequenced vs safely parallelized?**
- **Must sequence**: Schema types FIRST (shared contract). Then backend+frontend can parallelize. Then integration test. Then TopPanel polling removal (last — do not remove polling until SSE is verified working).
- **Safe to parallelize**: Backend emitter implementation + Frontend NotificationService skeleton + QA test scaffolding (after schema defined).

---

## Decisiones Tecnicas

### DT-01: SSE as Primary Notification Transport

**Decision**: Implement Server-Sent Events (`text/event-stream`) for all server-to-client notifications.

**Rationale**: Three independent Masters converged. SSE is semantically correct for unidirectional push. `EventSource` API provides reconnect, event routing, and Last-Event-ID for free. Zero new npm dependencies.

**Rejected**: WebSocket (bidirectionality unused), Enhanced polling (preserves tech debt).

**Constraint**: Actions (rerun CI, create issue, acknowledge alert) continue via REST. SSE channel is read-only from client perspective.

### DT-02: Hexagonal Port Abstraction — INotificationTransport

**Decision**: Define `INotificationTransport` interface before implementation. Both SSE adapter and future adapters implement this port.

```typescript
// webos/src/services/notifications/INotificationTransport.ts
export interface INotificationTransport {
  connect(onEvent: (event: NotificationEvent) => void): void;
  disconnect(): void;
  getStatus(): 'connected' | 'connecting' | 'degraded' | 'disconnected';
}
```

**Rationale**: Decouples NotificationService from SSE specifics. Enables mocking in unit tests (no real HTTP). Enables future WebSocket adapter if bidirectionality is ever required.

**Constraint**: Domain layer never imports `EventSource` directly — always via the port.

### DT-03: Shared NotificationEventType Contract

**Decision**: Single TypeScript source of truth for event types, shared between server and client.

```typescript
// webos/src/shared/notifications/NotificationEventType.ts
export enum NotificationEventType {
  AGENT_STATUS     = 'agent:status',
  TASK_COMPLETE    = 'task:complete',
  TASK_ERROR       = 'task:error',
  HEALTH_CHECK     = 'health:check',
  TELEGRAM_MESSAGE = 'telegram:message',
  METRICS_UPDATE   = 'metrics:update',
  FRAMEWORK_ALERT  = 'framework:alert',
}

export interface NotificationEvent {
  id: string;           // monotonic string, for Last-Event-ID
  version: 1;
  type: NotificationEventType;
  payload: AgentStatusPayload | TaskPayload | HealthPayload | TelegramPayload | MetricsPayload | AlertPayload;
  timestamp: string;    // ISO 8601 UTC
  source: string;       // agentId | 'system' | 'telegram' | 'github'
}
```

**Rationale**: TypeScript compiler enforces at build time. No runtime schema drift. Both server emitter and client handler import same enum — mismatches caught before deploy.

### DT-04: Degradation Strategy — Two-Layer Resilience

**Decision**: Implement two-layer fallback, not zero-fallback optimism.

Layer 1: SSE `retry: 5000` — EventSource reconnects automatically after 5s on transient disconnect.
Layer 2: Client-side error counter — after 3 consecutive `onerror` events without successful reconnect, `NotificationService` emits `transport:degraded`, reactivates polling adapter (3s interval, existing pattern).
Recovery: Successful SSE reconnect cancels polling adapter, emits `transport:recovered`.

**Rationale**: Resolves D-01 conflict. Both EventSource `retry:` AND polling fallback coexist. Defense in depth without WebSocket complexity.

### DT-05: Metrics Push Replaces TopPanel Polling

**Decision**: Server pushes `metrics:update` every 3s via SSE. `cpuPollTimer` interval in `TopPanel.ts` is REMOVED after SSE is verified working in integration test.

**Rationale**: Eliminates one interval, reduces HTTP requests by ~20/min/client. Simplifies `TopPanel.ts` lifecycle (no timer in `destroy()`).

**Sequencing constraint**: TopPanel polling removal is the LAST step — only after SSE integration test passes. Do not remove polling speculatively.

---

## Arquitectura

### System Architecture — SSE Notification System

```
MAIS+ Dashboard (Browser)
+---------------------------------------------------+
|  Boot.ts                                          |
|    |-- NotificationService (singleton)            |
|         |-- SseTransportAdapter                   |
|         |    |-- EventSource /api/notifications/stream
|         |    |-- onerror -> error counter         |
|         |    |-- onmessage -> parse + validate    |
|         |-- PollingAdapter (standby, activates on |
|         |    transport:degraded)                  |
|         |-- TypedEventBus fan-out:                |
|              |-- TopPanel (metrics:update)        |
|              |-- Dashboard tabs (agent:status)    |
|              |-- NotificationBell (all events)    |
+---------------------------------------------------+
         |  HTTP/2 text/event-stream (persistent)
         |  Last-Event-ID header on reconnect
         v
MAIS+ WebOS Server (Node.js / Express)
+---------------------------------------------------+
|  /api/notifications/stream (SSE endpoint)         |
|    |-- Registers listener on NotificationEmitter  |
|    |-- Streams events as text/event-stream        |
|    |-- req.on('close') -> cleanup listener        |
|    |-- Heartbeat: comment ": ping" every 20s      |
+---------------------------------------------------+
         ^
         | emit(NotificationEventType, payload)
         |
+---------------------------------------------------+
|  NotificationEmitter (EventEmitter singleton)     |
|  Ring Buffer (100 events, 5-min TTL)              |
|    Producers:                                     |
|    |-- Agent Runtime (agent:status, task events)  |
|    |-- Health Check script (health:check)         |
|    |-- Telegram bot-daemon.js (telegram:message)  |
|    |-- GitHub Actions helper (ci:update)          |
|    |-- Metrics timer 3s (metrics:update)          |
+---------------------------------------------------+
```

### Data Flow — Event Lifecycle

```
Producer                   Server                    Client
   |                          |                         |
   |-- emit('agent:status') ->|                         |
   |                          |-- ring buffer write      |
   |                          |-- for each SSE client:   |
   |                          |     write SSE frame -->  |
   |                          |                         |-- EventSource fires
   |                          |                         |-- parse NotificationEvent
   |                          |                         |-- TypedEventBus.emit()
   |                          |                         |-- Panel handlers update
```

### SSE Frame Format

```
id: evt-00001
event: agent:status
data: {"id":"evt-00001","version":1,"type":"agent:status","payload":{"agentId":"mais_back_one","status":"running","taskId":"T-001"},"timestamp":"2026-03-06T14:00:00Z","source":"mais_back_one"}
retry: 5000

: ping
```

### Reconnect Flow

```
Client disconnects (network issue)
  -> EventSource fires onerror
  -> error_counter++
  -> if error_counter < 3: wait retry: 5000ms, reconnect with Last-Event-ID header
  -> Server receives reconnect with Last-Event-ID
  -> Server replays events from ring buffer after that ID
  -> Client resumes from where it left off

  -> if error_counter >= 3: transport:degraded
  -> PollingAdapter activates (3s intervals for critical metrics)
  -> NotificationService continues operating in degraded mode
  -> When SSE reconnects: error_counter = 0, PollingAdapter deactivates
```

---

## Asignacion de Agentes

### Agent: mais_back_one — Backend Implementation

**Files**:
- `webos/src/services/notifications/NotificationEmitter.ts` — singleton EventEmitter
- `webos/src/services/notifications/RingBuffer.ts` — 100-event, 5-min TTL buffer
- `webos/src/services/notifications/MetricsPusher.ts` — 3s interval, emits metrics:update
- `webos/src/api/notifications/stream.ts` — Express SSE endpoint handler
- `webos/src/shared/notifications/NotificationEventType.ts` — shared schema (FIRST)
- `webos/src/shared/notifications/NotificationEvent.ts` — shared interface

**Tasks**:
1. Create shared schema files (NotificationEventType.ts, NotificationEvent.ts) — MUST be done first.
2. Implement NotificationEmitter singleton with typed emit methods.
3. Implement RingBuffer with O(1) append, Last-Event-ID lookup, TTL expiry.
4. Implement GET /api/notifications/stream SSE endpoint with proper headers, heartbeat, cleanup.
5. Implement MetricsPusher (replaces TopPanel polling — server-side 3s timer).
6. Wire NotificationEmitter into existing producers: health check script, bot-daemon.js integration point.

**Observable DoD**:
- `curl -N http://localhost:3333/api/notifications/stream` outputs SSE frames continuously.
- Heartbeat `: ping` appears every 20s in the stream.
- `curl` disconnect triggers server-side cleanup (no listener leak — verified via health endpoint showing 0 active SSE clients after disconnect).
- Ring buffer test: send 150 events, only last 100 retrievable, oldest expired after 5 min.
- Reconnect with `Last-Event-ID` header replays missed events correctly.
- `metrics:update` event appears every 3s in stream with valid CPU/memory/disk values.
- TypeScript compiles with `strict: true`, zero `any` in new files.

### Agent: mais_front_one — Frontend Implementation

**Files**:
- `webos/src/services/notifications/INotificationTransport.ts` — port interface
- `webos/src/services/notifications/SseTransportAdapter.ts` — EventSource wrapper
- `webos/src/services/notifications/PollingAdapter.ts` — fallback polling
- `webos/src/services/notifications/NotificationService.ts` — singleton orchestrator
- `webos/src/services/notifications/TypedNotificationBus.ts` — typed EventBus wrapper
- `webos/src/shell/Boot.ts` — ADD NotificationService.init() call
- `webos/src/shell/TopPanel.ts` — REMOVE cpuPollTimer (after SSE verified), ADD metrics:update handler

**Tasks**:
1. Implement INotificationTransport interface.
2. Implement SseTransportAdapter: EventSource creation, event parsing, error counting, disconnect handling.
3. Implement PollingAdapter: activates on transport:degraded, polls existing /api/system/metrics, emits metrics:update via bus.
4. Implement NotificationService: singleton, manages transport selection, fans out via TypedNotificationBus.
5. Implement TypedNotificationBus<NotificationEventType>: typed wrapper over existing EventBus.
6. Wire in Boot.ts: NotificationService.init() before app panels mount.
7. Refactor TopPanel.ts: remove cpuPollTimer, add bus.on(NotificationEventType.METRICS_UPDATE, updateCpuRing).
8. Add notification bell UI component in TopPanel.ts right section (count badge for unread events).

**Observable DoD**:
- `NotificationService.getStatus()` returns 'connected' within 2s of Boot.ts init.
- CPU ring in TopPanel updates from metrics:update SSE event (not from polling timer).
- `cpuPollTimer` field no longer exists in TopPanel.ts (polling removed).
- Simulated SSE disconnect (DevTools -> Network -> throttle) triggers fallback to PollingAdapter within 15s (3 errors x 5s retry).
- Recovery: SSE reconnect deactivates PollingAdapter.
- TypeScript strict mode, zero `any` in new files, max 300 LOC per component.
- All event listeners cleaned up in destroy() methods (verified: no listeners remaining after shell teardown).

### Agent: mais_qa_one — QA & Testing

**Files**:
- `webos/src/__tests__/notifications/NotificationEmitter.test.ts`
- `webos/src/__tests__/notifications/RingBuffer.test.ts`
- `webos/src/__tests__/notifications/SseTransportAdapter.test.ts`
- `webos/src/__tests__/notifications/NotificationService.test.ts`
- `webos/src/__tests__/notifications/integration/sse-endpoint.test.ts`
- `webos/e2e/notifications.spec.ts`

**Tasks**:
1. Unit tests — NotificationEmitter: typed emit, listener registration, cleanup on removeListener.
2. Unit tests — RingBuffer: append, Last-Event-ID lookup, TTL expiry, max-100 eviction.
3. Unit tests — SseTransportAdapter: mock EventSource, verify error counting, transport:degraded emission after 3 errors, fallback activation.
4. Unit tests — NotificationService: mock transport, verify fan-out to bus, verify status machine transitions.
5. Integration test — SSE endpoint: supertest streaming, verify SSE frame format, Last-Event-ID replay, heartbeat timing, cleanup on disconnect.
6. E2E test — Playwright: navigate to dashboard, intercept SSE stream, verify metrics update in TopPanel within 3s, verify agent:status event updates dashboard UI.

**Observable DoD**:
- All unit tests pass: `npm test -- --testPathPattern=notifications`
- Coverage: lines >= 40%, branches >= 25% for new notification files.
- Integration SSE endpoint test: `sse-endpoint.test.ts` PASS — frame format correct, reconnect replay correct.
- E2E notification test: Playwright spec PASS — CPU ring updates from SSE, not polling.
- Zero TODO/FIXME/HACK in any test file.
- Test pyramid respected: unit 60%, integration 30%, E2E 10%.

---

## Riesgos

### R-01: SSE blocked by corporate proxy or load balancer

**Severity**: MEDIUM
**Trigger condition**: User runs MAIS+ behind a proxy that strips `Transfer-Encoding: chunked` or sends `Connection: close` headers. SSE stream terminates immediately.

**Symptoms**: `EventSource.onerror` fires immediately on connect. error_counter reaches 3 within 15s. `transport:degraded` fires. Polling fallback activates.

**Mitigation**:
- Server response includes `X-Accel-Buffering: no` header (disables nginx buffering).
- Heartbeat `: ping` every 20s keeps connection alive through idle-close proxies.
- Two-layer fallback (DT-04) ensures dashboard continues functioning in degraded mode.
- Detection: `NotificationService` exposes `getStatus()` — UI can show "Live" vs "Polling" indicator.

**Residual risk**: If polling is also blocked (deep packet inspection), dashboard loses real-time updates. Acceptable — this is an extreme edge case for a developer tool.

### R-02: Memory leak — SSE response objects not cleaned up

**Severity**: HIGH
**Trigger condition**: Developer adds a new SSE subscription without implementing `req.on('close')` cleanup. Server accumulates response objects in memory.

**Symptoms**: Node.js process memory grows monotonically. `process.memoryUsage().heapUsed` increases over hours of operation.

**Mitigation**:
- Canonical SSE handler template in `stream.ts` includes cleanup as non-optional boilerplate.
- Health endpoint `GET /api/health` reports `activeSseClients` count. Alert if count exceeds expected (> 10 for a single-developer tool).
- Code review gate: any PR modifying SSE endpoint must verify `req.on('close')` handler exists.
- Linting: custom ESLint rule (optional) — `res.write` in route handler without `req.on('close')` is a warning.

**Residual risk**: Future developer misses the pattern in a rush. Mitigated by health endpoint monitoring.

### R-03: TopPanel regression — premature polling removal

**Severity**: HIGH
**Trigger condition**: Developer removes `cpuPollTimer` before SSE integration is verified working. Dashboard shows stale CPU data.

**Symptoms**: CPU ring in TopPanel stops updating. No error in console (SSE is "connected" but metrics:update event never fires because server-side MetricsPusher has a bug).

**Mitigation**:
- Explicit sequencing constraint in plan (DT-05): polling removal is the LAST step, gated by integration test PASS.
- mais_front_one must NOT remove cpuPollTimer until mais_qa_one's integration test (`sse-endpoint.test.ts`) is confirmed passing.
- Rollback: if polling removal causes regression, revert `TopPanel.ts` to restore `cpuPollTimer`. SSE continues working alongside polling during investigation.

**Residual risk**: None if sequencing constraint is followed.

### R-04: Typed schema drift between producers

**Severity**: MEDIUM
**Trigger condition**: A new producer (e.g., new agent type added to MAIS+ framework) emits an event type not in `NotificationEventType` enum. Server emits unknown type. Client silently drops it.

**Symptoms**: New notification type never appears in dashboard. No error.

**Mitigation**:
- `NotificationEventType` enum is the single source of truth. Any new event type requires updating the enum AND the payload interface.
- TypeScript strict compilation: server `emit(type, payload)` must match typed enum — unknown types fail at compile time.
- Integration test includes an assertion: server-sent event types must be a subset of `NotificationEventType` values.

**Residual risk**: If a producer is written in plain JavaScript (e.g., existing `bot-daemon.js`), TypeScript cannot enforce it. Mitigation: wrap `bot-daemon.js` integration point in a typed adapter function that validates event type at runtime before emit.

---

*Plan complete. Phase 2 challenger validation passed.*
*All 4 mandatory sections present. Observable DoD defined per agent.*
*council-ws-sse-20260306-eval1 | mais_cto | 2026-03-06*
