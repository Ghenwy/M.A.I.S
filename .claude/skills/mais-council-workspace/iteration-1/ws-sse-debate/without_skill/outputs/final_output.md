# Final Output — Baseline Analysis
# WS vs SSE Debate — eval-1 (without_skill)

---

## What was produced

Two documents were generated based on direct codebase inspection and architectural analysis:

1. discussion.md — Trade-off analysis (WebSockets vs SSE)
2. plan.md — Implementation plan for the chosen approach

---

## Codebase facts established before analysis

The analysis is grounded in real code, not assumptions:

- MetricsService: HTTP polling at 3s fixed interval, singleton, shared across TopPanel
  and VitalsBar. File: webos/src/services/MetricsService.ts
- AgentObservatory: SSE already implemented via EventSource to localhost:3333/events
  with exponential backoff retry (1s to 30s). File: webos/src/apps/mais-dashboard/components/AgentObservatory.svelte
- Terminal: WebSocket to /api/terminal/ws via ws library. File: webos/src/server/vite-pty-plugin.ts
- NotificationService: Internal in-memory toast manager, no server origin. File: webos/src/services/NotificationService.ts
- SSE endpoint (DS-13) documented in standalone/index.html as requiring a separate
  dashboard-server on port 3333 (distinct from Vite dev server on port 5173)

---

## Decision

SSE via the existing port 3333 /events channel.

Not WebSockets. Not polling. Not a new transport.

Core reason: the codebase already has SSE infrastructure and retry logic. Notifications
are unidirectional (server to client). WebSocket would add bidirectional complexity where
only one direction is needed. Reusing the existing SSE endpoint avoids transport
proliferation (polling + SSE already exist; adding a third transport WS-notifications
has no payoff).

---

## Key plan elements

- Server side: Add a named SSE event type `notification` to the existing /events stream.
  Add a POST /notify local endpoint so scripts can push notifications without file I/O.
- Client side: Create a DashboardSSE singleton to share one EventSource connection across
  AgentObservatory and the new NotificationBridge.
- NotificationBridge: translates SSE notification events into NotificationService.show()
  calls. Wired in Boot.ts after MetricsService.start().
- notification-hook.js: extended to POST to /notify after existing Telegram dispatch.
- Graceful degradation: if dashboard-server is down, bridge no-ops; existing in-process
  notifications continue to work.
- Existing code NOT modified: NotificationService, EventBus, MetricsService, Terminal WS.

---

## Output files

| File | Lines | Content |
|------|-------|---------|
| discussion.md | ~160 | Trade-off analysis with 7 criteria, summary matrix |
| plan.md | ~200 | 5-phase implementation plan, risk register, sequence table |
| final_output.md | this file | Summary of produced artifacts |

---

## Limitations of this baseline approach

This analysis was produced by a single agent reasoning sequentially. No structured debate
occurred between specialist perspectives. Potential blind spots:

- Security perspective: no explicit analysis of the POST /notify endpoint authentication
  (local-only is assumed sufficient but not validated)
- DevOps perspective: no analysis of the dashboard-server startup/lifecycle management
  in relation to the Vite dev server
- QA perspective: no specific test plan for SSE connection failure scenarios
- No challenge to the assumption that port 3333 is always available or that extending
  the existing SSE endpoint is preferable to a Vite-integrated SSE endpoint

A structured multi-agent council approach would surface these perspectives explicitly and
produce a consensus that accounts for them.
