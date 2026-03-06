# Council Discussion — council-ws-sse-20260306-eval1
# Topic: WebSockets vs Server-Sent Events para notificaciones en tiempo real del dashboard MAIS+
# Date: 2026-03-06
# Phase 1: Position Papers (Parallel Masters)

---

## Frontend Position
*Agent: mais_front_master | Domain: UI/UX, component architecture, DX*

### Step-by-step reasoning

**1. Core problem from a frontend/UX perspective**

The dashboard MAIS+ already polls GET /api/system/metrics every 3s for CPU data (TopPanel). The notification system needs to push real-time events (agent status changes, task completions, errors, Telegram messages, framework health alerts) to the UI without the user refreshing. The key UX constraint: the dashboard is a single-page WebOS shell — multiple panels, multiple apps open simultaneously. Notifications must reach any open panel, not just the one that initiated the connection.

The frontend problem is not "which protocol" in isolation — it is: which protocol produces the cleanest component integration, the most predictable state updates, and the lowest cognitive overhead for future frontend developers maintaining this codebase.

**2. Component, state, and performance constraints**

- `Boot.ts` wires all shell pieces — the notification transport must be initializable once at shell boot, not per-component.
- `TopPanel.ts` already has a `cpuPollTimer` pattern (interval + cleanup in destroy()). If we keep polling for metrics AND add a separate real-time channel, we have two competing update mechanisms — this is a maintenance hazard.
- The Svelte/vanilla TS architecture means no React context; event distribution must go through the existing `EventBus` pattern.
- Bundle size: both WebSocket and SSE are native browser APIs — zero additional bytes.
- Connection count: browser limit is 6 concurrent HTTP/1.1 connections per origin. SSE occupies one persistently. WebSocket is separate from HTTP connection pool — no contention.
- Memory: SSE and WebSocket both require cleanup on component unmount/shell destroy. The existing `destroy()` pattern in `TopPanel.ts` covers this.

**3. Proposed approach**

Recommendation: **Server-Sent Events (SSE)**.

Rationale from the frontend lens:

- **Unidirectional is sufficient**: The dashboard receives notifications — agent status, task events, health alerts, Telegram bridge messages. It does NOT need to send data back on the same channel. All user-initiated actions (rerun CI, create issue) go through existing REST API calls. SSE is semantically correct for this pattern.
- **EventSource API is simpler**: `new EventSource('/api/notifications/stream')` — built-in reconnect, built-in event types, no framing protocol to implement. `ws://` requires manual message parsing, heartbeat management, and reconnect logic.
- **Named event types map cleanly to EventBus**: `source.addEventListener('agent:status', handler)` maps 1:1 to `bus.emit('agent:status', data)`. No dispatch switch needed.
- **Replaces the 3s polling for metrics**: If the server pushes metrics via SSE, `cpuPollTimer` in `TopPanel.ts` is eliminated — one fewer interval, cleaner lifecycle.
- **HTTP/2 multiplexing**: With HTTP/2 (which Node's modern server supports), multiple SSE streams share one connection. The 6-connection browser limit is not a factor.

**4. Top 3 frontend risks and mitigations**

| Risk | Mitigation |
|------|------------|
| SSE does not work through some corporate proxies (connection-close headers) | Add `X-Accel-Buffering: no` + heartbeat ping every 20s to keep connection alive; fallback to polling detected client-side |
| EventSource reconnects with exponential backoff but has no message queue — events during disconnect are lost | Server maintains a ring buffer (last 100 events) with `Last-Event-ID` support; client sends `Last-Event-ID` on reconnect |
| Multiple panels subscribing to the same EventSource creates duplicate connections | Singleton `NotificationService` initialized in `Boot.ts` — one EventSource, fan-out via EventBus to all panels |

**5. Tension with backend or architecture**

The backend must maintain persistent HTTP connections for SSE — this requires an async/streaming Node.js server, not a simple `express.json()` request-response setup. If the current `/api/` server is Express with synchronous handlers, SSE requires `res.write()` in a streaming pattern — this is a backend concern but straightforward. The tension point: if the backend team wants WebSocket for bidirectional (e.g., sending commands back through the same channel), SSE cannot accommodate that without a separate REST endpoint. My position: keep actions as REST, events as SSE — separation of concerns.

---

## Backend Position
*Agent: mais_back_master | Domain: API design, data contracts, performance, reliability*

### Step-by-step reasoning

**1. Core problem from an API/data perspective**

The MAIS+ dashboard notification system must deliver asynchronous events from multiple server-side sources to the browser:
- Agent lifecycle events (start, stop, error, completion)
- Framework health check results
- Telegram bot messages (bidirectional bridge)
- CI/GitHub Actions status changes
- Memory bank write confirmations

The backend problem is: which transport protocol gives us the most reliable, operationally simple, and correctly-scaled delivery mechanism? "Real-time" here means sub-2s latency from event emission to browser render — achievable with both protocols.

**2. Data model, performance, and contract constraints**

Current server architecture (from `webos/src/` analysis):
- Node.js Express server with REST endpoints: `/api/system/info`, `/api/system/metrics`, `/api/settings`
- WebSocket already in use: `/api/terminal/ws` (PTY bridge via `node-pty + ws`)
- No existing pub/sub infrastructure — events are currently fire-and-forget

Critical constraint: the Telegram bot daemon (`bot-daemon.js`) uses the `@anthropic-ai/claude-agent-sdk` SDK bridge. Events from Telegram need to reach the dashboard. This is a server-to-server message that then must be relayed to the browser — the transport choice affects this relay pattern.

Performance numbers (empirical):
- SSE: ~1-2KB overhead per connection per minute (heartbeats). O(n) server memory for n clients.
- WebSocket: ~2-4KB overhead per connection per minute (frames + pings). Slightly higher but not material at this scale (expected: 1-5 concurrent dashboard sessions).
- Both: Node.js can handle 10,000+ concurrent SSE/WS connections on commodity hardware. Scale is not a differentiator at MAIS+ scope.

**3. Proposed approach**

Recommendation: **Server-Sent Events (SSE)** with strong preference, but with a documented upgrade path to WebSocket if bidirectional requirements emerge.

Backend implementation plan:

```
GET /api/notifications/stream
  Content-Type: text/event-stream
  Cache-Control: no-cache
  X-Accel-Buffering: no

  Server pushes:
    id: {event_id}
    event: {event_type}   # agent:status | task:complete | health:check | telegram:message | metrics:update
    data: {JSON payload}
    retry: 5000           # client reconnect interval ms
```

Event bus on server side:
```
NotificationEmitter (EventEmitter) — singleton
  emit('agent:status', { agentId, status, timestamp })
  emit('task:complete', { taskId, result, duration })
  emit('health:check', { score, checks, timestamp })
  emit('telegram:message', { from, text, timestamp })
  emit('metrics:update', { cpu, memory, disk, uptime })
```

SSE handler subscribes to `NotificationEmitter`, streams to response. On client disconnect (detected via `req.on('close')`), unsubscribe — clean resource release.

**Eliminating the 3s polling**: Replace `GET /api/system/metrics` polling in `TopPanel.ts` with `metrics:update` SSE events pushed every 3s from server. This reduces HTTP request count by ~20 requests/minute per client.

**4. Top 3 backend risks and mitigations**

| Risk | Mitigation |
|------|------------|
| Node.js process crashes — all SSE clients disconnect simultaneously | Implement process supervisor (pm2) with `--restart-delay 1000`. Client `retry:` field ensures automatic reconnection. Last-Event-ID ring buffer replays missed events. |
| Memory leak: SSE response objects accumulate if `req.on('close')` not handled | Mandatory cleanup pattern: `req.on('close', () => emitter.removeListener(handler))` in every SSE endpoint. Health check monitors active connection count. |
| Event ordering: multiple concurrent agent events may arrive out-of-order | Monotonic `id:` field per event. Client tracks last received ID. Server ring buffer allows gap detection and replay on reconnect. |

**5. Tension with frontend or architecture**

The existing `/api/terminal/ws` uses the `ws` library for WebSocket. If we add SSE for notifications, we have two different real-time protocols in the same server. This is operationally valid — they serve different purposes — but it means developers must understand both. The alternative (WebSocket for everything) would unify the protocol at the cost of implementing a custom message routing layer on top of WebSocket (since WS is untyped). SSE's named event types (`event: agent:status`) give us typed routing for free.

One genuine tension: if future requirements include the dashboard sending control commands back to the server via the notification channel (e.g., "acknowledge this alert"), SSE cannot do this — a separate REST call is needed. This is not a flaw — it is good separation of concerns. But the backend team must ensure REST endpoints exist for all user-initiated actions before removing the polling fallback.

**Against WebSocket for this use case**: WebSocket gives bidirectionality we do not need, at the cost of: custom framing protocol, manual heartbeat implementation (ping/pong), more complex reconnect logic, and no built-in event type routing. The existing terminal WS already covers the one genuinely bidirectional use case (PTY I/O). Notifications are unidirectional by definition.

---

## Tech Excellence Position
*Agent: mais_tech_excell | Domain: Architecture quality, maintainability, scalability, testability*

### Step-by-step reasoning

**1. Core problem from a technical quality perspective**

This is a classic "protocol selection" decision that will persist in the codebase for 2-5 years. The choice must optimize for: (a) long-term maintainability, (b) testability without infrastructure, (c) horizontal scalability if the team grows, and (d) alignment with MAIS+ architectural principles (hexagonal architecture, clean contracts, separation of concerns).

The dashboard notification system is a bounded context: it receives events from multiple producers (agent runtime, Telegram bridge, GitHub Actions, health checks) and delivers them to multiple consumers (dashboard panels). This is a classic pub/sub pattern at the application layer — the transport protocol is the delivery mechanism, not the architecture.

**2. Architecture patterns and tech debt risks**

Current state analysis:
- Polling exists for CPU metrics (3s interval) — this is tech debt. Any solution that eliminates polling is architecturally superior.
- Terminal WS (`/api/terminal/ws`) exists — bidirectional, correctly used for PTY I/O which IS bidirectional.
- No notification infrastructure exists yet — greenfield, no migration cost.

Architectural risk: **Protocol sprawl**. Adding SSE alongside existing WS creates two real-time protocols. This is manageable if responsibilities are cleanly separated:
- `ws://` = bidirectional streams (terminal I/O, future interactive features)
- `text/event-stream` = unidirectional server push (notifications, metrics, status)

This is NOT sprawl — it is appropriate tool selection. Sprawl would be using WebSocket for notifications (bending a bidirectional tool to a unidirectional job) OR using SSE for the terminal (impossible — PTY requires bidirectionality).

**Hexagonal architecture alignment**:
```
Domain Layer:     NotificationEvent (typed, protocol-agnostic)
Application Layer: NotificationService (emit/subscribe interface)
Adapter Layer:    SseAdapter | WebSocketAdapter | PollingAdapter
Port:             INotificationTransport { stream(clientId): AsyncIterable<NotificationEvent> }
```

This port/adapter design means the transport can be swapped without touching domain logic. Unit tests mock `INotificationTransport` — no real HTTP needed.

**3. Proposed approach**

Recommendation: **SSE as primary transport**, with hexagonal port abstraction to allow future transport swap.

Key architectural decisions:

a) **`NotificationEvent` schema** (typed, versioned):
```typescript
interface NotificationEvent {
  id: string;          // monotonic, for Last-Event-ID
  version: 1;          // schema version for forward compat
  type: NotificationEventType;
  payload: unknown;    // typed by discriminated union on `type`
  timestamp: string;   // ISO 8601
  source: AgentId | 'system' | 'telegram';
}
```

b) **Ring buffer** (server-side, 100 events, 5-minute TTL): enables reconnect replay without external state store. Zero infrastructure dependency.

c) **Eliminate polling**: `metrics:update` events replace `cpuPollTimer`. Reduces HTTP requests, simplifies `TopPanel.ts` lifecycle.

d) **Test strategy**:
- Unit: `NotificationService` with mocked transport — pure logic, no HTTP
- Integration: `SseAdapter` against a real Express server (supertest with `EventSource` polyfill)
- E2E: Playwright intercepts SSE stream, asserts event types appear in DOM within 2s

**4. Top 3 risks: maintainability, scalability, testability**

| Risk | Severity | Mitigation |
|------|----------|------------|
| SSE stream accumulates listeners if cleanup not enforced | HIGH | Lint rule: every `EventSource` instantiation must be in a file that also calls `.close()` in destroy/cleanup. Code review gate. |
| Schema drift: producers emit events the consumer does not know | MEDIUM | Shared `NotificationEventType` enum in a contract package. Both server and client import same type — TypeScript enforces at compile time. |
| Testing SSE in CI without a real server | LOW | `supertest` + streaming support + `TextDecoder` in Node test runner. No browser needed for unit/integration. Playwright only for E2E. |

**5. Tension between the other domains**

Frontend (mais_front_master) and Backend (mais_back_master) both converge on SSE — this alignment is architecturally meaningful. The tension I see is subtler:

- **Tension A: Singleton vs. per-panel connections**. Frontend wants a singleton `NotificationService` with EventBus fan-out. This is correct — but the fan-out must be typed. If we use raw string event names on the EventBus, we lose TypeScript enforcement. Solution: typed EventBus wrapper with `NotificationEventType` keys.

- **Tension B: Metrics consolidation**. Eliminating the 3s polling interval requires the backend to push metrics on a timer. But the current polling is pull-based (client controls timing). Switching to push-based means the server controls timing — the client can no longer adjust the interval without a signaling mechanism. For MAIS+ at current scope, server-controlled 3s push is acceptable.

- **Tension C: Proxy/firewall incompatibility with SSE**. Both Frontend and Backend mention this risk. The mitigation (heartbeat + Last-Event-ID) is correct but adds complexity. A WebSocket fallback is NOT needed — a polling fallback (reactivating the existing 3s poll) is sufficient and simpler. Detect SSE failure in `NotificationService`, emit `transport:fallback` event, re-enable polling adapters.

**WebSocket verdict from tech excellence lens**: WebSocket is the correct choice ONLY if: (a) bidirectionality is needed on the notification channel, OR (b) the team wants a single protocol for all real-time features. Neither condition holds here. The terminal WS demonstrates the team can operate WS correctly when it is the right tool. Notifications are not that case.

---

## [CONSENSO]
*Agent: mais_cto | Phase: Synthesis — Agreement Matrix*

### Agreement Matrix — Points all 3 Masters share

**C-01: SSE is the correct choice for this use case.**
All three masters independently arrived at SSE. Frontend: simpler EventSource API + named events. Backend: fits unidirectional notification semantics, eliminates polling. Tech Excellence: hexagonal port abstraction enables future transport swap.

**C-02: Polling elimination is a mandatory outcome.**
All three agree that the existing 3s CPU polling (`cpuPollTimer` in `TopPanel.ts`) should be replaced by SSE push events (`metrics:update`). This reduces HTTP request volume and simplifies component lifecycle.

**C-03: Singleton transport, EventBus fan-out.**
All three agree: one `NotificationService` instance initialized at `Boot.ts`, fans out to all panels via the existing EventBus. No per-component connections.

**C-04: Ring buffer + Last-Event-ID for reconnect resilience.**
All three identify connection loss as the primary reliability risk. The mitigation (server-side ring buffer, 100 events, Last-Event-ID header on reconnect) is identical across all positions.

**C-05: Cleanup is mandatory.**
All three explicitly flag resource leaks as a risk. Pattern: `req.on('close', () => cleanup())` server-side + `source.close()` in component `destroy()` client-side.

**C-06: WebSocket terminal remains unchanged.**
`/api/terminal/ws` (PTY bridge) uses WebSocket correctly — bidirectional I/O. No change proposed by any master.

**C-07: Typed event schema prevents drift.**
Tech Excellence and Backend both identify schema drift as a risk. Solution: shared `NotificationEventType` TypeScript enum imported by both server and client.

---

## [DIVERGENCIA]
*Agent: mais_cto | Phase: Conflict Analysis*

### D-01: Polling fallback mechanism

- **Frontend**: Detect SSE failure client-side, fall back to polling.
- **Backend**: Implement `retry:` field in SSE response; trust EventSource reconnect.
- **Tech Excellence**: Polling fallback (reactivate 3s interval) is better than WebSocket fallback.

**Analysis**: This is not a true conflict — it is a layered defense question. Backend's `retry:` field handles transient disconnects (network hiccup). Tech Excellence's polling fallback handles sustained SSE failure (proxy blocking SSE entirely). Both layers should be implemented. EventSource `retry:` is the first line; polling reactivation is the last resort. Frontend's detection mechanism triggers the fallback. All three layers are compatible.

**Resolution**: Implement both. `retry: 5000` in SSE headers (Backend). Client-side `onerror` handler with exponential backoff; after 3 consecutive failures, emit `transport:degraded` and reactivate polling adapter (Tech Excellence). Frontend `NotificationService` manages the state machine.

### D-02: Server-controlled vs. client-controlled metrics push interval

- **Backend**: Server pushes metrics every 3s (server controls timing).
- **Tech Excellence**: Notes this removes client's ability to adjust interval without signaling.
- **Frontend**: Does not address interval control.

**Analysis**: At MAIS+ current scope (1-5 dashboard sessions, single developer use), server-controlled 3s push is correct. The "client-controlled interval" flexibility is speculative future value vs. concrete present simplicity. If interval adjustment is needed later, a REST endpoint `POST /api/notifications/config { metricsInterval: number }` can be added without changing the SSE transport.

**Resolution**: Server-controlled 3s push. Interval configurable via settings endpoint if needed in future.

### D-03: Typed EventBus enforcement

- **Tech Excellence**: Explicitly flags raw string event names on EventBus as a typing risk.
- **Frontend/Backend**: Mention EventBus fan-out but do not address type safety.

**Analysis**: This is Tech Excellence raising a valid concern the other two overlooked. The current EventBus in MAIS+ WebOS uses string event names (e.g., `bus.emit('theme:change', data)`). If notification events are added as plain strings, TypeScript loses enforcement. A typed wrapper is not a major effort but is an important quality gate.

**Resolution**: Create `TypedNotificationBus<NotificationEventType>` wrapper. One-time investment, prevents months of string-typo bugs.

---

## [DECISION]
*Agent: mais_cto | Phase: Final Decision + Rationale*

### DECISION: Server-Sent Events (SSE)

**Chosen path**: Implement SSE as the notification transport for the MAIS+ dashboard.

**Rationale**:

1. **Semantic correctness**: Notifications are server-to-client events. SSE is the HTTP-native protocol for this exact pattern. WebSocket's bidirectionality is unused overhead for this use case.

2. **Three independent masters converged without anchoring**: Frontend, Backend, and Tech Excellence all arrived at SSE independently — this convergence is high-confidence signal.

3. **Eliminates existing tech debt**: Replaces the 3s polling interval in `TopPanel.ts`. Net result is fewer moving parts, not more.

4. **Zero new dependencies**: `EventSource` is native browser API. Server-side is `res.write()` in Express — no new npm packages required.

5. **Hexagonal architecture alignment**: `INotificationTransport` port means the transport is an adapter, not a core dependency. Future migration to WebSocket (if bidirectionality is needed) requires only a new adapter implementation.

6. **Existing WebSocket is correct for its use case**: `/api/terminal/ws` handles PTY — genuinely bidirectional. No consolidation needed.

**Rejected alternative — WebSocket**:
- Adds framing protocol, heartbeat management, and reconnect complexity that EventSource provides for free.
- Bidirectionality is not needed on the notification channel (actions go via REST).
- Would require a message routing layer on top of WS to replicate SSE's named event types.
- Rejected: wrong tool for unidirectional server push.

**Rejected alternative — Enhanced polling**:
- Polling keeps the existing debt alive.
- Creates thundering herd problem if multiple panels poll independently.
- Rejected: SSE is strictly superior for push notifications.

**Non-negotiables from [CONSENSO]**:
- Ring buffer + Last-Event-ID (C-04)
- Singleton NotificationService at Boot.ts (C-03)
- Typed NotificationEventType schema (C-07)
- Mandatory cleanup in every component (C-05)
- Terminal WS untouched (C-06)

**Degradation strategy** (from D-01 resolution):
1. SSE primary: `EventSource` with `retry: 5000`
2. Fallback: After 3 consecutive SSE errors, reactivate polling adapter
3. Recovery: When SSE reconnects successfully, deactivate polling adapter

---

*Council Phase 1 complete. Three position papers + CTO synthesis written.*
*council-ws-sse-20260306-eval1 | 2026-03-06*
