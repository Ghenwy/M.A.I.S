# WebSockets vs Server-Sent Events — Technical Analysis
# MAIS+ Dashboard Notification System
# Baseline Analysis (without structured council protocol)

---

## Context: Current State of the Codebase

Before analysing the options, the existing architecture must be understood as the constraint baseline.

### What already exists

| Component | Transport | Endpoint | Interval |
|-----------|-----------|----------|----------|
| MetricsService (CPU/memory) | HTTP polling | /api/system/metrics | 3s fixed |
| AgentObservatory | SSE | http://localhost:3333/events | event-driven |
| Terminal | WebSocket | /api/terminal/ws | bidirectional, interactive |
| NotificationService | Internal EventBus | in-process pub/sub | synchronous |
| SettingsService | REST | /api/settings | on change |
| GitHub panel | REST polling | /api/github/* | manual/on-mount |

### Key observations

1. SSE is already in the codebase. AgentObservatory.svelte uses EventSource to connect to
   `http://localhost:3333/events` with exponential backoff retry (1s -> 30s max). The SSE
   source is a separate dashboard-server on port 3333, not the Vite dev server.

2. WebSocket is already in the codebase. Terminal.svelte connects via WebSocket to
   `/api/terminal/ws` (same Vite server, upgraded connection). The ws library handles this
   in `vite-pty-plugin.ts`.

3. MetricsService is a singleton polling at 3s using AbortSignal.timeout(3000). All
   subscribers (TopPanel CPU ring, VitalsBar) share a single poll — no duplication.

4. The notification system is currently internal-only. NotificationService manages toasts
   in memory via an EventBus. It has no server-side origin at all yet.

---

## The Question

Should real-time dashboard notifications be delivered via:
- A) WebSockets (full duplex, one persistent TCP connection per client)
- B) Server-Sent Events (server-push only, HTTP/1.1 or HTTP/2)

---

## Trade-Off Analysis

### 1. Communication Model

WebSockets provide full-duplex communication. The client can send messages to the server
at any time over the same connection. This is essential for the terminal (PTY input/output)
and would be useful if dashboard controls need to trigger server-side actions in real time
(e.g., triggering a workflow rerun from a notification CTA).

SSE is server-to-client only. The client cannot send data back on the SSE channel. Any
client action (like acknowledging a notification or triggering a rerun) requires a separate
HTTP request. For a notification/feed system this is rarely a limitation — notifications
flow one way.

Verdict for notifications: SSE model fits perfectly. Notifications are server-originated,
unidirectional. The "bidirectionality gap" of SSE is not a real gap here.

### 2. Protocol Complexity and Infrastructure Cost

WebSockets require:
- HTTP upgrade handshake (101 Switching Protocols)
- Frame parsing on both ends
- Heartbeat/ping-pong management to detect dead connections
- Custom reconnection logic (the browser WebSocket API has no auto-reconnect)
- Server state per connection (harder to scale horizontally)

SSE requires:
- Standard HTTP GET request with `Content-Type: text/event-stream`
- Automatic reconnection built into the browser EventSource API (with `Last-Event-ID`)
- No frame parsing — newline-delimited text
- Stateless from the server's perspective (if events are fetched from a store)
- Works through HTTP proxies and load balancers that do not understand WebSocket upgrades

The codebase already uses the `ws` npm package for the terminal. Adding a second WebSocket
server for notifications would require additional port/path routing logic or multiplexing
on the same server. The existing PTY plugin hooks into Vite's `upgrade` event; a second
WS handler would need careful path discrimination (already partially done in the PTY plugin
with the `/api/terminal/ws` path check).

Verdict: SSE has lower operational complexity for this use case. The Vite server does not
natively support SSE endpoints, but adding one via the `configureServer` hook is trivial
compared to managing a full WS lifecycle for notifications.

### 3. Browser and Proxy Compatibility

WebSocket compatibility: universal across all modern browsers. No known proxy issues when
the server controls the stack (same-origin, no corporate proxy interference).

SSE compatibility: universal in modern browsers. EventSource is not available in IE11
(irrelevant here). One known limitation: browsers cap concurrent SSE connections per
domain to 6 in HTTP/1.1. Since this is a single-user development tool (MAIS+ WebOS),
this limit is not a concern.

Verdict: Both are acceptable. No meaningful difference for this use case.

### 4. Integration with Existing Architecture

The codebase already has SSE in AgentObservatory pointing to `localhost:3333/events`.
This is a dashboard-server (separate process, separate port). The notification system
should ideally share the same transport infrastructure to avoid multiplying server
processes.

Option A: Extend the existing `localhost:3333/events` SSE endpoint to also emit
notification events. This is additive — zero new infrastructure. AgentObservatory already
handles the reconnect logic. A shared SSE multiplexer on port 3333 becomes the single
real-time channel.

Option B: Add a new WebSocket endpoint on the Vite server (`/api/notifications/ws`) and
build custom reconnect logic in the client. This creates a third real-time transport
(polling for metrics, SSE for agent events, WS for notifications) with no payoff in
capability.

Verdict: Reusing the existing SSE infrastructure is strongly preferable. It avoids
transport proliferation and reuses the existing retry/backoff logic already proven in
AgentObservatory.

### 5. Server Load and Connection Lifecycle

The current 3s polling for metrics generates an HTTP request every 3 seconds per client.
In a single-user environment this is negligible. For multi-user deployment, polling does
not scale — but that is a separate concern.

SSE keeps one persistent HTTP connection open per client (per EventSource instance). This
is appropriate — long-lived but low-overhead. The server simply writes to the response
stream when events occur; idle connections cost almost nothing.

WebSocket keeps one TCP connection open per client. Similar cost to SSE but with the
additional framing and heartbeat overhead.

For the notification use case (infrequent, event-triggered pushes), SSE is lower overhead
than periodic polling and equivalent to WebSocket for a single-user tool.

### 6. Development Velocity

SSE:
- Native EventSource API, no external library required on the client
- Simple `res.write('data: ...\n\n')` pattern on the server (Node.js)
- Existing retry logic already in AgentObservatory can be extracted into a shared utility
- Aligns with what the codebase already does

WebSocket:
- Requires `ws` or similar library (already a dependency, but a second WS handler means
  more lifecycle code)
- Custom reconnect logic needed on the client (EventSource auto-reconnects; WebSocket does not)
- More test surface area

Verdict: SSE is faster to implement correctly for this requirement.

### 7. Future-Proofing and Migration Path

If in the future the notification system needs to support client-initiated actions (e.g.,
a user can push a command from the dashboard back to the server in real-time), SSE is
insufficient for that channel. The solution would be to use SSE for push notifications
plus a standard HTTP POST for client actions (which is already the REST pattern used
everywhere else in the codebase). This "SSE + REST" pattern is well-established and
avoids WebSocket complexity.

WebSocket would only provide clear value if we needed truly simultaneous bidirectional
streaming (like the terminal) — which notifications do not require.

---

## Summary Matrix

| Criterion | WebSocket | SSE | Winner |
|-----------|-----------|-----|--------|
| Fits notification model (unidirectional) | Over-engineered | Perfect fit | SSE |
| Browser auto-reconnect | No (manual) | Yes (built-in) | SSE |
| Proxy/firewall compatibility | Issues possible | HTTP-native | SSE |
| Integration with existing codebase | New WS handler needed | Reuses port 3333 pattern | SSE |
| Server complexity | Higher (framing, heartbeat) | Lower (stream writes) | SSE |
| Development velocity | Slower | Faster | SSE |
| Client library needed | Yes (or native API + wrappers) | No (native EventSource) | SSE |
| Bidirectional if needed later | Yes | No (REST covers it) | Draw |
| Aligns with existing codebase pattern | Partial (Terminal uses WS) | Yes (AgentObservatory uses SSE) | SSE |

---

## Recommendation

Use Server-Sent Events (SSE) via the existing `localhost:3333/events` channel.

Rationale:
- The codebase already has SSE infrastructure and retry logic in AgentObservatory
- Notifications are unidirectional — SSE is architecturally correct, not a compromise
- Avoiding a third transport technology (polling + SSE + WS-notifications) reduces cognitive
  load and maintenance surface
- The "bidirectional" gap of SSE is not a real gap for notifications — client actions use REST
- WebSocket adds framing, heartbeat, and reconnect complexity with zero benefit for push-only events
