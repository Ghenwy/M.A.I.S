# Implementation Plan — SSE-based Notification System
# MAIS+ Dashboard Real-Time Notifications
# Baseline Plan (without structured council protocol)

---

## Decision: Server-Sent Events (SSE)

Rationale in discussion.md. Summary: SSE fits the unidirectional notification model,
reuses existing infrastructure at port 3333, has built-in browser reconnect, and avoids
adding a third transport technology to the stack.

---

## Architecture Overview

```
MAIS+ processes (agents, executor, scripts)
         |
         v (writes events)
  dashboard-server [port 3333]
         |
         |  GET /events  (SSE stream, text/event-stream)
         v
  AgentObservatory.svelte  <-- already connected
  NotificationBridge.ts    <-- NEW: bridges SSE events to NotificationService
         |
         v
  NotificationService (existing in-memory toast manager)
         |
         v
  Toast UI (existing)
```

The key principle: do NOT replace the existing NotificationService. Add a bridge that
receives SSE events and calls NotificationService.show() for server-originated events.
The internal EventBus path continues to work for in-process notifications.

---

## Phase 1: Extend dashboard-server SSE endpoint (server side)

File: `.claude/core/scripts/notifications/` or wherever the port 3333 server lives.

### Step 1.1 — Define notification event format

Add a named event type to the SSE stream to distinguish notification events from
agent activity events. The existing `/events` endpoint likely emits unnamed events.

Event format:
```
event: notification
data: {"id":"notif-001","type":"info","title":"CI passed","body":"feature/dashboard green","duration":5000}
\n
```

Named SSE events let AgentObservatory ignore notification events (it handles `message`
which is the default/unnamed event type) while a new listener handles `notification`.

Fields:
- id: string (unique, used for dedup in NotificationService)
- type: "info" | "warning" | "error" | "success"
- title: string
- body?: string (optional subtitle)
- duration?: number (ms, default 3000, 0 = persistent)
- link?: string (optional URL for CTA)

### Step 1.2 — Add emit helper to dashboard-server

In the server process that manages SSE connections, add:

```js
function emitNotification(clients, payload) {
  const line = `event: notification\ndata: ${JSON.stringify(payload)}\n\n`;
  clients.forEach(res => res.write(line));
}
```

This function is called by any MAIS+ script that needs to surface a notification to
the dashboard (e.g., notification-hook.js after subagent-stop, CI result handler, etc.).

### Step 1.3 — Wire notification-hook.js to emit notifications

The existing notification-hook.js already handles events like `subagent-stop`,
`session-start`, `TaskCompleted`. Extend it to call `emitNotification` via IPC or
a shared file-based queue that the dashboard-server watches.

Implementation options (in priority order):
1. HTTP POST to `localhost:3333/notify` (server exposes a local-only write endpoint)
2. Append to a JSONL file watched by the server with fs.watch
3. Named pipe / Unix socket

Option 1 is simplest and most consistent with the existing REST patterns in the codebase.

---

## Phase 2: Add NotificationBridge on the client (frontend)

File: `webos/src/services/NotificationBridge.ts` (new file)

This service:
- Connects to `localhost:3333/events` via EventSource (same URL as AgentObservatory)
- Listens for the named `notification` event type
- Calls NotificationService.show() for each received notification
- Manages its own connection lifecycle (start/stop)
- Does NOT duplicate the SSE connection — instead, the AgentObservatory and
  NotificationBridge should share a single EventSource instance

### Shared SSE connection pattern

To avoid two parallel EventSource connections to the same URL:

Option A (simpler): Extract a `DashboardSSE` singleton that owns the connection and
exposes typed event subscriptions. Both AgentObservatory and NotificationBridge subscribe
to it.

```ts
// webos/src/services/DashboardSSE.ts
class DashboardSSEClass {
  private es: EventSource | null = null;
  private listeners = new Map<string, Set<(data: unknown) => void>>();

  connect(): void { /* ... */ }
  on(eventType: string, handler: (data: unknown) => void): () => void { /* ... */ }
  disconnect(): void { /* ... */ }
}
export const DashboardSSE = new DashboardSSEClass();
```

AgentObservatory refactor: replace its inline EventSource with DashboardSSE.on('message').
NotificationBridge: DashboardSSE.on('notification').

Option B (no refactor): Keep AgentObservatory as-is and create a second EventSource
only for notifications. HTTP/2 multiplexes these over one TCP connection if the server
supports it. For a dev tool this is acceptable.

Recommendation: Option A if we want clean architecture; Option B if we want minimal
risk to existing AgentObservatory functionality.

### NotificationBridge implementation sketch

```ts
import { DashboardSSE } from './DashboardSSE';
import { NotificationService } from './NotificationService';

interface ServerNotification {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  body?: string;
  duration?: number;
}

class NotificationBridgeClass {
  private unsub: (() => void) | null = null;

  start(): void {
    DashboardSSE.connect();
    this.unsub = DashboardSSE.on('notification', (raw) => {
      const n = raw as ServerNotification;
      NotificationService.show({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.body ?? '',
        duration: n.duration,
      });
    });
  }

  stop(): void {
    this.unsub?.();
    this.unsub = null;
  }
}

export const NotificationBridge = new NotificationBridgeClass();
```

---

## Phase 3: Wire into Boot.ts

File: `webos/src/shell/Boot.ts`

After MetricsService.start() is called, add:

```ts
import { NotificationBridge } from '../services/NotificationBridge';
// ...
NotificationBridge.start();
```

The bridge is gracefully degraded — if the dashboard-server on port 3333 is not running,
the EventSource connection fails silently and no notifications appear from server events.
The existing in-process notification path (bus.emit('notification:show')) continues working.

---

## Phase 4: Wire notification-hook.js events

Update `.claude/core/scripts/notifications/notification-hook.js` to POST to
`localhost:3333/notify` after existing Telegram dispatch:

```js
async function emitDashboardNotification(type, title, body) {
  try {
    await fetch('http://localhost:3333/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, title, body, duration: 5000 }),
      signal: AbortSignal.timeout(2000),
    });
  } catch {
    // dashboard-server not running, no-op
  }
}
```

Hook events to map:
| Hook event | Notification type | Title |
|------------|-------------------|-------|
| subagent-stop | info | "Agent completed" |
| session-start | info | "Session started" |
| TaskCompleted | success | "Task completed" |
| idle_prompt | warning | "Agent idle" |

---

## Phase 5: Replace 3s metric polling with SSE (optional, future)

If the MetricsService polling at 3s is to be replaced by push:
- Add a `metrics` named event to the SSE stream
- MetricsService subscribes via DashboardSSE.on('metrics')
- Remove the setInterval in MetricsService

This is not in scope for the notification feature but is a natural next step enabled
by the DashboardSSE singleton pattern.

---

## Implementation Sequence

| Step | File | Priority |
|------|------|----------|
| 1 | Define notification event schema (JSON) | P0 |
| 2 | Add POST /notify endpoint to dashboard-server | P0 |
| 3 | Add notification emission in dashboard-server SSE loop | P0 |
| 4 | Create DashboardSSE singleton | P1 |
| 5 | Create NotificationBridge | P1 |
| 6 | Wire NotificationBridge.start() in Boot.ts | P1 |
| 7 | Update notification-hook.js to POST /notify | P1 |
| 8 | Refactor AgentObservatory to use DashboardSSE | P2 |
| 9 | Add unit tests for NotificationBridge | P2 |
| 10 | Add SSE metrics push (replaces polling) | P3 |

---

## Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| dashboard-server not running | High | Low | Graceful degradation — bridge no-ops silently |
| SSE connection blocked by proxy | Low | Medium | Same URL already used by AgentObservatory |
| Event ID collision | Low | Low | Use crypto.randomUUID() in server |
| NotificationService shows server spam | Medium | Low | Server enforces max notification rate per minute |
| Two EventSource instances to same URL | Medium | Low | DashboardSSE singleton eliminates this |

---

## What is NOT changing

- NotificationService internal logic (no modification)
- EventBus in-process notification path (no modification)
- MetricsService polling (no modification in this phase)
- Terminal WebSocket (no modification)
- AgentObservatory retry logic (extract only, logic preserved)
