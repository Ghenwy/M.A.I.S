# Council Discussion -- council-ws-sse-20260306-iter2
# Topic: WebSockets vs Server-Sent Events para notificaciones en tiempo real en MAIS+ Dashboard
# Date: 2026-03-06

---

## Frontend Position

**Agent**: mais_front_master | **Domain**: UI/UX, Svelte, component architecture

**Step-by-step reasoning grounded in actual files found:**

1. **Existing UI contract is purely read-only from the server perspective.**
   MaisDashboard.svelte mounts components (AgentObservatory, VitalsBar, GithubPanel, TelegramPanel)
   that receive a typed `EventBus` prop. The EventBus (ipc/types.ts) is an in-process bus --
   it does NOT carry a network transport. Any real-time server push must integrate with this bus
   without breaking the typed contract `OSEvents`. SSE integrates trivially: one HTTP connection
   per client fires events into the bus. WebSocket would require a bidirectional upgrade path
   that the current Svelte component tree has no mechanism to initiate (no shared WS ref).

2. **MetricsService.ts establishes the data-push pattern the codebase already uses.**
   The singleton polls every 3s and notifies via `Set<MetricsListener>`. The `subscribe()` method
   returns an unsubscribe function -- the same cleanup pattern Svelte uses in `onDestroy`. SSE
   can replace the `setInterval`+`fetch` loop with a single persistent connection and an
   `EventSource` object whose `onmessage` calls `notify()`. Zero new state shape, zero new API.
   WebSocket would require a new handshake, JSON framing, and a reconnect strategy -- all
   infrastructure that SSE's browser API provides natively.

3. **VitalsBar.svelte demonstrates safe subscription cleanup.**
   `const unsubMetrics = MetricsService.subscribe(...)` then `onDestroy(() => { unsubMetrics(); })`.
   An SSE-backed MetricsService exposes the same interface: no component changes needed.
   Dashboard re-renders stay bound to Svelte's reactive `$state` -- CPU/RAM pills update the
   same way. A WebSocket-backed service would not change this, but adds a message-type
   discriminator (`msg.type === 'metrics'`) that is extra complexity for zero UI benefit.

4. **Notification surface in ipc/types.ts is typed and closed.**
   `NotificationEvent` has id/title/message/type/duration/actions. SSE events map directly to
   this shape: `event.data = JSON.stringify(NotificationEvent)`. The `NotificationService.show()`
   method already deduplicates and caps at MAX_VISIBLE=5. Adding server-pushed notifications
   means wiring one SSE `EventSource.addEventListener('notification', ...)` to
   `bus.emit('notification:show', parsed)`. Clean, no new contract.

5. **Risk: SSE is unidirectional. All current dashboard interactions are triggered by user
   actions (tab switch, theme toggle, copy SID), not by server commands.**
   There is no identified use case where the server needs to receive data FROM the dashboard.
   TelegramPanel.svelte uses `fetch POST /api/shell/exec` -- a separate REST call, not a
   channel. The bidirectionality of WebSocket is unused overhead for this use case.
   Frontend verdict: SSE is architecturally sufficient and integrates with zero friction.

---

## Backend Position

**Agent**: mais_back_master | **Domain**: API, Node.js/Vite server, data contracts

**Step-by-step reasoning grounded in actual files found:**

1. **WebSocket infrastructure already exists but is purpose-specific to PTY.**
   vite-pty-plugin.ts implements `WebSocketServer` from the `ws` package at `/api/terminal/ws`.
   The upgrade handler is path-gated (`url.pathname !== '/api/terminal/ws'`). Reusing this
   infrastructure for notifications would require either: (a) adding a second WSS on a new path
   with a second upgrade handler, or (b) multiplexing message types over the PTY socket -- both
   options increase coupling. A new SSE endpoint is a standard Vite plugin with a simple
   `res.setHeader('Content-Type', 'text/event-stream')` response -- no upgrade, no ws package
   dependency extension.

2. **MetricsService.ts polls /api/system/metrics with a 3s AbortSignal timeout.**
   The server-side counterpart (implied by fetch(`/api/system/metrics`)) is a synchronous
   snapshot endpoint. To move to push, an SSE plugin reads the same OS metrics on an interval
   and writes `data: {...}\n\n` -- the server never needs to buffer. For WebSocket, the server
   must maintain a Set of active WS connections, handle ping/pong for liveness, and process
   incoming messages even if they are empty -- overhead for a read-only stream.

3. **Contract integrity: NotificationService.ts shows the shape is already stable.**
   The `NotificationEvent` interface (ipc/types.ts line 31-38) has 5 fields. An SSE endpoint
   emits `event: notification\ndata: {id,title,message,type,duration,actions}\n\n`. No new
   fields, no new routes beyond `/api/events`. Backend can POST to an internal queue, the SSE
   loop drains it. This is a simple, auditable pattern.

4. **Reliability: SSE reconnects automatically via the browser's EventSource API.**
   `Last-Event-ID` header enables the server to replay missed events on reconnect -- no client
   code needed. For WebSocket, reconnection logic must be implemented in TypeScript (exponential
   backoff, jitter, max retries per backend.md rule). MetricsService already has a brittle
   `this.online = false` catch block -- adding WS reconnect code there increases complexity.

5. **Security: SSE reuses HTTP/HTTPS, no upgrade, no cross-origin WS policy needed.**
   vite-pty-plugin.ts has an explicit origin allowlist (`allowedHosts`) and destroys the socket
   on 403. A second WS endpoint would require the same allowlist -- copy-paste risk. SSE uses
   standard CORS headers the Vite dev server already handles. For production, SSE works through
   standard reverse proxies (nginx, Caddy) without `proxy_read_timeout` WebSocket hacks.
   Backend verdict: SSE is lower operational risk and simpler to implement correctly.

---

## Tech Excellence Position

**Agent**: mais_tech_excell | **Domain**: architecture, maintainability, testability, technical debt

**Step-by-step reasoning grounded in actual files found:**

1. **The codebase has two transport layers: in-process EventBus and HTTP fetch.**
   ipc/types.ts defines EventBus as in-process only (emit/on/once, no serialization).
   All server communication goes through typed `fetch` calls (MetricsService.ts line 54,
   TelegramPanel.svelte lines 19-25, VitalsBar.svelte line 46). Introducing a third transport
   (WebSocket) creates an architectural layer that has no single ownership -- which component
   manages the WS connection lifecycle? A singleton service analogous to MetricsService could
   own it, but it would be the ONLY component in the codebase using WS for data (distinct from
   PTY). SSE fits the existing two-transport model: it is HTTP, typed the same way as fetch.

2. **Testability analysis: MetricsService is already tested via subscription pattern.**
   The subscriber pattern (`subscribe()` returns unsubscribe) is trivially mockable:
   `jest.spyOn(MetricsService, 'subscribe').mockImplementation(fn => { fn(mockData); return () => {}; })`.
   An SSE-backed MetricsService preserves this interface. A WebSocket service requires mocking
   the WS global or injecting a fake WS -- more test setup, more fragile. Following develop_basics.md:
   "Dependency injection via function params or constructors. No singleton abuse" -- the singleton
   MetricsService already exists; extending it to use SSE preserves the single evolution line.

3. **Technical debt risk: NotificationService.ts has no network transport today.**
   It is pure in-process. Adding server-push notifications via SSE requires one new Vite plugin
   (~40 LOC) and one new `EventSource` in `NotificationService.init()`. Adding via WebSocket
   requires a new plugin, a WS client wrapper, message type routing, reconnection, and
   heartbeat -- 5x the code surface. Per develop_basics.md: "CCN per function <= 15". The
   WS message handler in vite-pty-plugin.ts already has CCN ~8 (try/catch + type switch +
   resize branch). A general notification WS handler compounds this.

4. **Architecture fit: SSE is a port, WebSocket is a new adapter.**
   In hexagonal terms, `/api/system/metrics` is already a port. An SSE endpoint is a new
   version of the same port (push vs pull). The domain (MetricsService, NotificationService)
   does not change. WebSocket introduces a new adapter with state (connection set, ping timer)
   that couples the infrastructure layer to the domain lifecycle. Higher coupling = harder to
   swap later (e.g., if MAIS+ moves to a full agent streaming protocol).

5. **Long-term: If bidirectional control IS needed (e.g., agent commands from dashboard),
   WebSocket becomes necessary. But the current OSEvents contract in ipc/types.ts has no
   server-originating command events that require client acknowledgment.**
   A clean evolutionary path: SSE now, migrate to WebSocket if/when a bidirectional use case
   is confirmed. SSE and WebSocket endpoints can coexist -- the PTY WS at /api/terminal/ws
   proves the server supports both. The migration cost from SSE to WS is low: replace
   EventSource with WebSocket in the service layer, keep the same subscriber interface.
   Tech Excellence verdict: SSE now, WebSocket as deliberate future upgrade if needed.

---

## [CONSENSO]

Shared facts and non-negotiables agreed by all three positions:

- C-01: The in-process EventBus (ipc/types.ts) handles all current IPC. It has no network transport.
  Any server-push mechanism must bridge to it without changing its typed contract.

- C-02: MetricsService.ts (polling every 3s) is the primary data-fetch singleton. The
  subscriber pattern it exposes (`subscribe() -> unsubscribe`) is the established interface
  all dashboard components use (VitalsBar.svelte). Any push solution must preserve this interface.

- C-03: WebSocket infrastructure exists at /api/terminal/ws (vite-pty-plugin.ts, ws library).
  It is purpose-specific to PTY/xterm.js and should not be repurposed for notifications.

- C-04: NotificationService.ts is currently in-process only. Server-originated notifications
  require a new network transport. The NotificationEvent shape (ipc/types.ts lines 31-38)
  is the canonical data contract and must not be extended arbitrarily.

- C-05: All current server interactions are client-initiated (fetch GET/POST). There is NO
  identified use case requiring the server to receive data from the dashboard in real time.
  Bidirectionality is currently unnecessary.

- C-06: Svelte components use `onDestroy` cleanup. Any persistent connection (SSE or WS)
  must have a singleton ownership model (like MetricsService) to avoid per-component leaks.

---

## [DIVERGENCIA]

### D-01: Connection reuse vs. dedicated channel
- Frontend position: SSE reuses HTTP, zero new infrastructure, trivial browser API.
- Backend position: agrees SSE is simpler; WS would require a second upgrade handler.
- Tech Excellence position: SSE fits existing two-transport model; WS creates orphaned layer.
- Trade-off analysis:
  * SSE: 1 persistent HTTP connection per client, auto-reconnect via EventSource API,
    `Last-Event-ID` replay, works through standard proxies, no ws package dependency added.
  * WS: Full-duplex, lower per-message overhead for high-frequency streams, ping/pong keep-alive,
    but requires: reconnect logic in TS, origin allowlist duplication, message-type routing,
    and connection set management on the server.
  * Resolution: For a notification + metrics stream (low-to-medium frequency, server-to-client
    only), SSE overhead is negligible. WS advantages apply at >10 msg/sec or when the client
    must send data on the same channel -- neither condition is present in MAIS+ dashboard today.

### D-02: Future bidirectionality cost
- Frontend position: all dashboard actions are user-triggered REST calls, not channel messages.
- Backend position: TelegramPanel uses fetch POST independently -- no push-back pattern.
- Tech Excellence position: clean evolutionary path: SSE now, WS if/when confirmed needed.
- Trade-off analysis:
  * If we choose WS now: we pay full complexity cost upfront for a feature (bidirectionality)
    that has no current requirement. Premature optimization violates ATDD: no acceptance
    criterion for server->client commands exists.
  * If we choose SSE now and need WS later: migration is isolated to service layer
    (MetricsService, NotificationService). Subscriber interface unchanged. Dashboard
    components need zero changes. Migration cost: ~1-2 days. Acceptable.
  * Resolution: Premature WS adoption violates Clean Architecture's "defer decisions"
    principle. SSE is the correct choice for the current requirement surface.

---

## [DECISION]

**Chosen technology: Server-Sent Events (SSE)**

SSE is the correct and specific choice for the MAIS+ dashboard real-time notification system.
The decision is based on four converging lines of evidence from the actual codebase. First,
the current data-push pattern in MetricsService.ts already follows a push-to-subscriber model
internally -- SSE externalizes this pattern with minimal delta: replace `setInterval+fetch` with
`EventSource`, preserve the `subscribe()` interface, and all Svelte components (VitalsBar,
AgentObservatory, any future subscriber) work without modification. Second, the NotificationService.ts
shape maps directly to SSE event framing (`event: notification\ndata: <JSON>\n\n`) with no new
contract fields required. Third, the codebase has a strict two-transport model (in-process EventBus
+ HTTP fetch) that SSE extends naturally without introducing a third class of infrastructure;
WebSocket would become an orphaned adapter with no peer in the codebase outside the PTY-specific
vite-pty-plugin.ts. Fourth, all five identified current and near-term real-time use cases
(CPU metrics, RAM metrics, agent status, notifications, changelog updates) are server-to-client
streams with no client-originated data on the same channel -- the defining constraint that makes
WebSocket's bidirectionality a cost rather than a benefit.

| Alternative | Reason Rejected |
|-------------|----------------|
| WebSocket (general) | Bidirectionality unused; requires reconnect logic, ping/pong, origin allowlist copy; no accepted requirement justifies complexity |
| WebSocket (reuse PTY socket) | Path-gated to /api/terminal/ws; multiplexing would couple unrelated concerns; single responsibility violation |
| Long-polling | Worse than existing 3s fetch; higher server load; no improvement over current state |
| GraphQL subscriptions | No GraphQL layer in codebase; adds heavy dependency for marginal benefit; violates contract integrity |
| Polling status quo | 3s fetch already works; but N components each polling independently waste requests; SSE eliminates duplicates while adding push capability |
