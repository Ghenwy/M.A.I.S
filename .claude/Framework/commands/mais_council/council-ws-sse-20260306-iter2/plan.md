# Implementation Plan -- council-ws-sse-20260306-iter2
# Decision: Server-Sent Events (SSE) for MAIS+ Dashboard real-time notifications
# Date: 2026-03-06 | Stress-tested by mais_cto

---

## Challenger Validation (Stress-Test of [DECISION])

Q1: What fails first if SSE is wrong?
- A: SSE fails if the client needs to send data on the same channel. Current dashboard does
  not. If a future feature requires it (e.g., agent command acknowledgment), the service layer
  is the migration point -- components are isolated. Acceptable risk.

Q2: Hidden dependencies between agent tasks?
- A: The Vite SSE plugin must exist before MetricsService can switch to EventSource.
  Backend agent delivers plugin first; Frontend agent updates MetricsService second.
  Sequencing is required for these two tasks. All other tasks (NotificationService wiring,
  component subscription cleanup) are parallel-safe.

Q3: What must be sequenced vs safely parallelized?
- Sequenced: [BACK] vite-sse-plugin.ts THEN [FRONT] MetricsService EventSource switch
- Parallel: [FRONT] NotificationService SSE wiring | [QA] test harness | [BACK] event queue
- Parallel: [FRONT] component cleanup audit | [BACK] /api/events endpoint refinement

---

## Decisiones Tecnicas

### DT-01: Single SSE endpoint /api/events -- multiplexed event types
Rationale: A single persistent connection per client is preferable to one connection per
concern (metrics, notifications, etc.). The SSE protocol supports named events natively:
`event: metrics\ndata: {...}\n\n` and `event: notification\ndata: {...}\n\n` on the same
stream. This avoids connection count multiplication and keeps the Vite plugin surface small.
The client (MetricsService + NotificationService) dispatches on `EventSource.addEventListener('metrics', ...)`
and `EventSource.addEventListener('notification', ...)` respectively. One connection, one
cleanup, one reconnect strategy. Trade-off accepted: all event types share the same stream
so a server restart disconnects all subscriptions simultaneously -- mitigated by auto-reconnect.

### DT-02: MetricsService retains its subscriber interface -- only the transport changes
Rationale: VitalsBar.svelte and any future subscriber call `MetricsService.subscribe(fn)`.
This interface MUST NOT change. The implementation switches from `setInterval+fetch` to an
internal `EventSource` listener that calls `this.notify(data)`. The `start()` / `stop()` /
`subscribe()` / `isOnline` / `current` public API is preserved in full. This is a pure
infrastructure swap -- zero component changes required. Validated against Hexagonal Architecture:
MetricsService is a port adapter; swapping the transport does not affect the domain contract.

### DT-03: SSE connection owned by a singleton SSEService -- not by individual components
Rationale: If each component opened its own EventSource, N components = N connections to the
same endpoint. The MetricsService singleton pattern (already established) extends naturally:
a new `SSEService` singleton (or MetricsService itself extended) opens one EventSource, parses
named events, and dispatches to domain-specific handlers. SSEService.start() is called once in
Boot.ts alongside MetricsService.start(). Cleanup: SSEService.stop() closes the EventSource
on OS shutdown event. This follows the existing singleton lifecycle pattern and prevents leaks.

### DT-04: Vite plugin delivers SSE as a Vite dev server plugin -- mirrors vite-pty-plugin.ts pattern
Rationale: The codebase already uses Vite plugins for server-side behavior (vite-pty-plugin.ts,
vite-fs-plugin.ts, vite-github-plugin.ts). An SSE plugin follows the same pattern:
`configureServer(server)` registers a middleware that matches `/api/events`, sets SSE headers,
and streams events. No new dependencies required beyond Node.js built-ins. For production,
the same logic is extracted into a standalone Express/Node handler behind the same route.
The `ws` package is NOT required -- SSE is plain HTTP.

### DT-05: EventBus integration -- SSE events bridge into existing bus
Rationale: When the SSEService receives a `notification` event from the server, it calls
`bus.emit('notification:show', parsedEvent)`. This means existing consumers (NotificationService,
toast UI) receive server-originated notifications without any interface change. The bus contract
(OSEvents in ipc/types.ts) does not need new event types for this integration -- the existing
`notification:show` event covers it. Future server event types that require new bus events
must be added to OSEvents following the Contract Integrity rule.

---

## Arquitectura

```
+---------------------------+        HTTP SSE /api/events
|   Browser (Svelte WebOS)  |<----------------------------------+
|                           |                                   |
|  +--------------------+   |  EventSource listener             |
|  |   SSEService       |   |  (singleton, one connection)      |
|  | start() / stop()   |   |                                   |
|  | reconnects auto    |   |                                   |
|  +--------+-----------+   |                                   |
|           |               |                                   |
|     dispatches by         |                                   |
|     event.type            |                                   |
|           |               |                                   |
|    +------+------+        |                                   |
|    v             v        |                                   |
|  MetricsService  NotifSvc |                                   |
|  .notify(data)   .show(n) |                                   |
|    |                |     |                                   |
|    v                v     |                                   |
|  EventBus        EventBus |                                   |
|  (in-process)    (in-process)                                 |
|    |                      |                                   |
|    v                      |                                   |
|  VitalsBar    AgentObs    |                                   |
|  (subscribe)  (subscribe) |                                   |
+---------------------------+                                   |
                                                                |
+---------------------------------------------------------------+
|   Vite Dev Server (Node.js)                                   |
|                                                               |
|  +---------------------+    +----------------------------+   |
|  |  vite-sse-plugin.ts |    |  vite-pty-plugin.ts        |   |
|  |  GET /api/events    |    |  WS /api/terminal/ws       |   |
|  |  Content-Type:      |    |  (unchanged, PTY only)     |   |
|  |  text/event-stream  |    +----------------------------+   |
|  |                     |                                      |
|  |  clients: Set<Res>  |    +----------------------------+   |
|  |  broadcast(type,    |    |  vite-metrics-ticker.ts    |   |
|  |    data)            |<---+  reads /api/system/metrics  |   |
|  |  heartbeat 30s      |    |  every 3s, calls broadcast  |   |
|  +---------------------+    +----------------------------+   |
|                                                               |
|  +----------------------------+                              |
|  |  Notification Event Queue  |                              |
|  |  POST /api/notify (server) |                              |
|  |  -> broadcast('notif', data)|                             |
|  +----------------------------+                              |
+---------------------------------------------------------------+

Data flow:
  Server ticker -> broadcast('metrics', data) -> SSE stream -> SSEService
  -> MetricsService.notify() -> VitalsBar.$state update -> DOM re-render

  External trigger -> POST /api/notify -> broadcast('notification', data)
  -> SSE stream -> SSEService -> bus.emit('notification:show', data)
  -> NotificationService.show() -> Toast UI
```

---

## Asignacion de Agentes

### mais_back_one (Backend Diamond)
**Files to create/modify:**
- `webos/src/server/vite-sse-plugin.ts` (CREATE -- new file, ~80 LOC)
  Content: Vite plugin, GET /api/events, SSE headers, client Set, broadcast(), heartbeat 30s
- `webos/src/server/vite-metrics-ticker.ts` (CREATE -- ~40 LOC)
  Content: setInterval(3000) reads OS metrics, calls ssePlugin.broadcast('metrics', data)
- `webos/vite.config.ts` (MODIFY -- add viteSsePlugin() + viteMetricsTicker() to plugins[])
- `webos/src/server/vite-pty-plugin.ts` (NO CHANGE -- PTY is isolated)

**Tasks:**
1. Implement vite-sse-plugin.ts: configureServer middleware, set headers, manage clients Set,
   broadcast(type, data) serializes `event: {type}\ndata: {json}\n\n`, heartbeat comment every 30s
2. Implement vite-metrics-ticker.ts: tick every 3s, fetch /api/system/metrics internally,
   broadcast to SSE clients. Handle fetch timeout with AbortSignal(2500ms).
3. Register both plugins in vite.config.ts after existing plugins.
4. Add POST /api/notify endpoint in vite-sse-plugin.ts for server-originated notifications.

**Observable DoD:**
- [ ] `curl -N http://localhost:5173/api/events` streams `data:` lines with heartbeat comments
- [ ] `event: metrics` arrives every ~3s with valid JSON matching SystemMetrics interface
- [ ] `curl -X POST http://localhost:5173/api/notify -d '{"id":"t1","title":"Test","message":"ok","type":"info"}'` produces `event: notification` on stream
- [ ] Zero errors in Vite server console during 60s streaming test
- [ ] vite.config.ts builds without TypeScript errors (`tsc --noEmit`)

---

### mais_front_one (Frontend Diamond)
**Files to create/modify:**
- `webos/src/services/SSEService.ts` (CREATE -- ~60 LOC)
  Singleton that opens one EventSource('/api/events'), dispatches named events to registered
  domain handlers. start() / stop() / onEvent(type, handler) / isConnected getter.
- `webos/src/services/MetricsService.ts` (MODIFY -- swap transport)
  Remove setInterval+fetch loop. In start(): call SSEService.onEvent('metrics', (data) => this.notify(data)).
  Preserve full public API: subscribe(), isOnline, current, start(), stop().
- `webos/src/services/NotificationService.ts` (MODIFY -- add SSE bridge)
  In init(bus): add SSEService.onEvent('notification', (data) => this.show(data)).
  Preserve existing bus.on('notification:show') wiring unchanged.
- `webos/src/shell/Boot.ts` (MODIFY -- add SSEService.start() call after MetricsService.start())

**Tasks:**
1. Implement SSEService singleton with EventSource, named event routing, auto-reconnect tracking.
2. Update MetricsService to use SSEService instead of setInterval. Keep this.online flag logic.
3. Update NotificationService.init() to bridge SSE notification events to existing show() method.
4. Update Boot.ts to call SSEService.start() at OS boot.
5. Audit all onDestroy() hooks in VitalsBar, AgentObservatory -- confirm they unsubscribe via
   the existing MetricsService.subscribe() pattern (no changes needed if interface preserved).

**Observable DoD:**
- [ ] VitalsBar.svelte shows live CPU/RAM updates without page reload
- [ ] MetricsService.subscribe() interface passes existing tests without modification
- [ ] `SSEService.isConnected` returns true when /api/events is reachable
- [ ] A server-pushed notification appears as a toast in the dashboard UI
- [ ] No duplicate MetricsService polling (verify: only one EventSource in DevTools Network tab)
- [ ] `onDestroy` cleanup path closes EventSource when all subscribers detach (SSEService.stop())

---

### mais_qa_one (QA Diamond)
**Files to create/modify:**
- `webos/src/services/__tests__/SSEService.test.ts` (CREATE -- ~80 LOC)
- `webos/src/services/__tests__/MetricsService.test.ts` (MODIFY -- update mock for SSE transport)
- `webos/src/services/__tests__/NotificationService.test.ts` (MODIFY -- add SSE bridge test)
- `webos/e2e/sse-realtime.spec.ts` (CREATE -- Playwright E2E, ~60 LOC)

**Tasks:**
1. Unit test SSEService: mock EventSource (jsdom or manual mock), verify onEvent routing,
   verify start()/stop() lifecycle, verify isConnected state.
2. Update MetricsService tests: mock SSEService.onEvent instead of global fetch. Verify
   subscriber pattern unchanged. Verify this.online toggles on/off correctly.
3. Update NotificationService tests: verify SSE bridge calls show() with correct payload.
4. E2E: Playwright test opens dashboard, intercepts /api/events via route mock, streams a
   mock `event: metrics` payload, asserts VitalsBar CPU pill updates. Also streams a
   `event: notification` and asserts toast appears.
5. Verify no TODO/FIXME/HACK in outputs.

**Observable DoD:**
- [ ] SSEService.test.ts: min 8 assertions, all pass
- [ ] MetricsService.test.ts: all existing tests still pass + 2 new SSE-path tests
- [ ] NotificationService.test.ts: 1 new SSE bridge test passes
- [ ] E2E test: VitalsBar CPU update via SSE mock -- PASS
- [ ] E2E test: Notification toast from SSE -- PASS
- [ ] `node .claude/core/test/runner.js --suite=services` exits 0
- [ ] Zero flaky tests (TST-FLK-001): run suite 3x consecutively, all pass

---

## Riesgos

### R-01: Proxy buffering in production (severity: HIGH, horizon: SOON)
Condition: nginx or Caddy buffers SSE response bodies before flushing to client.
Effect: Dashboard receives metrics in bursts instead of streaming, VitalsBar freezes for
several seconds then jumps. Perceived as broken.
Mitigation: vite-sse-plugin.ts must set `X-Accel-Buffering: no` header. Document in
deployment guide. Playwright E2E test uses direct Vite connection -- cannot catch this in CI.
Trigger: First staging deploy behind a reverse proxy.
Recovery: Add header if observed; alternatively configure nginx `proxy_buffering off` for /api/events.

### R-02: EventSource reconnect storm on server restart (severity: MEDIUM, horizon: SOON)
Condition: Server restarts (e.g., HMR, crash). All clients reconnect simultaneously.
Effect: N clients hammer /api/events at t=0 post-restart.
Mitigation: SSEService should implement jittered reconnect delay (200-1500ms random backoff)
rather than relying on browser default (3s fixed). Browser EventSource default is 3s -- for
a single developer machine this is acceptable; for multi-user deployment, jitter is required.
Trigger: `vite --force` or server crash during active dashboard session.
Recovery: Jitter is ~5 LOC addition in SSEService.ts; add on first observed storm.

### R-03: MetricsService transport swap breaks existing tests (severity: MEDIUM, horizon: NOW)
Condition: Current MetricsService.test.ts mocks `global.fetch`. After SSE switch, the fetch
mock fires but no setInterval exists -- tests see stale null metrics.
Effect: CI fails on MetricsService suite.
Mitigation: mais_qa_one task 2 is sequenced AFTER mais_front_one delivers MetricsService.ts.
QA updates mocks before running suite. Assign explicit dependency in task ordering.
Trigger: Running tests before frontend agent completes transport swap.
Recovery: Mock SSEService.onEvent at test setup level, not fetch.

### R-04: SSE does not work in Safari <16.4 without polyfill (severity: LOW, horizon: LATER)
Condition: Dashboard accessed from Safari older than 16.4 (EventSource has quirks on older WebKit).
Effect: SSE connection silently drops, VitalsBar shows "metrics offline" pill permanently.
Mitigation: MAIS+ WebOS targets localhost/LAN developer use. Safari version constraint is
acceptable. Document in README. If Safari support required: add `event-source-polyfill` npm package.
Trigger: Developer uses Safari as primary browser.
Recovery: Polyfill install is 1 LOC in SSEService.ts import.

### R-05: SSE connection count if dashboard opens in multiple browser tabs (severity: LOW, horizon: LATER)
Condition: Developer opens MAIS+ WebOS in 3 browser tabs simultaneously.
Effect: 3 EventSource connections to /api/events. Server broadcasts metrics 3x.
Mitigation: Acceptable for developer-local tooling. SharedWorker pattern eliminates this
but adds significant complexity. Not required at current scope.
Trigger: Multi-tab development workflow.
Recovery: SharedWorker SSEService migration if confirmed needed. Interface unchanged.
