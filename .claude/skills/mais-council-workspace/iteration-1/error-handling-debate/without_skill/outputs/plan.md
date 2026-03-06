# Implementation Plan: Layered Error Handling for WebOS

## Decision

**Recommended approach**: ErrorService (primary) + Svelte boundary at window level (safety net) + retain local state for trivial display errors.

**Rationale**: Strategy C aligns with the existing singleton service architecture, eliminates ~30 duplicate error variable declarations, enables cross-component error correlation, and provides the audit trail the system currently lacks. Strategy A is added as a defensive layer for synchronous render crashes, not as primary error routing.

---

## Phase 1: ErrorService Core (P0 — NOW)

### Step 1.1: Extend OSEvents with error domain

File: `webos/src/ipc/types.ts`

Add to the `OSEvents` interface:

```typescript
export interface ErrorReportEvent {
  id: string;              // crypto.randomUUID() or nanoid
  domain: string;          // 'github-ci' | 'vfs' | 'boot' | 'wm' | etc.
  message: string;
  severity: 'fatal' | 'error' | 'warning';
  recoverable: boolean;
  retryAction?: string;    // optional bus event to emit on retry
  timestamp: number;
}

// In OSEvents:
'error:report': ErrorReportEvent;
'error:clear': { id: string };
'error:clear-domain': { domain: string };
```

### Step 1.2: Implement ErrorService

File: `webos/src/services/ErrorService.ts` (new)

```typescript
import type { EventBus, ErrorReportEvent } from '../ipc/types';
import type { NotificationEvent } from '../ipc/types';

const MAX_LOG_SIZE = 100;

class ErrorServiceImpl {
  private bus: EventBus | null = null;
  private log: ErrorReportEvent[] = [];
  private listeners: Set<(log: ErrorReportEvent[]) => void> = new Set();

  init(bus: EventBus): void {
    this.bus = bus;
    bus.on('error:report', (evt) => this._handle(evt));
    bus.on('error:clear', ({ id }) => this._clear(id));
    bus.on('error:clear-domain', ({ domain }) => this._clearDomain(domain));
  }

  // Direct call path (for services that don't have bus access yet at call time)
  report(evt: Omit<ErrorReportEvent, 'id' | 'timestamp'>): void {
    const full: ErrorReportEvent = {
      ...evt,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
    };
    this._handle(full);
  }

  getLog(): ErrorReportEvent[] {
    return [...this.log];
  }

  subscribe(listener: (log: ErrorReportEvent[]) => void): () => void {
    this.listeners.add(listener);
    listener([...this.log]);
    return () => this.listeners.delete(listener);
  }

  private _handle(evt: ErrorReportEvent): void {
    // Deduplicate: same domain + same message within 2s = one entry
    const recent = this.log.find(
      (e) => e.domain === evt.domain && e.message === evt.message
        && (evt.timestamp - e.timestamp) < 2000
    );
    if (recent) return;

    this.log = [evt, ...this.log].slice(0, MAX_LOG_SIZE);
    this._notify();
    this._route(evt);
  }

  private _route(evt: ErrorReportEvent): void {
    if (!this.bus) return;
    if (evt.severity === 'fatal') {
      // Emit a persistent blocking notification
      this.bus.emit('notification:show', {
        id: `err-${evt.id}`,
        title: `Fatal error in ${evt.domain}`,
        message: evt.message,
        type: 'error',
        duration: 0, // persistent
      });
      return;
    }
    if (evt.severity === 'error') {
      this.bus.emit('notification:show', {
        id: `err-${evt.id}`,
        title: `Error: ${evt.domain}`,
        message: evt.message,
        type: 'error',
        duration: 5000,
      });
    }
    // 'warning' severity: log only, no toast (reduces notification fatigue)
  }

  private _clear(id: string): void {
    this.log = this.log.filter((e) => e.id !== id);
    this._notify();
  }

  private _clearDomain(domain: string): void {
    this.log = this.log.filter((e) => e.domain !== domain);
    this._notify();
  }

  private _notify(): void {
    const snapshot = [...this.log];
    this.listeners.forEach((l) => l(snapshot));
  }
}

export const ErrorService = new ErrorServiceImpl();
```

### Step 1.3: Wire ErrorService in boot

File: `webos/src/main.ts`

Add after NotificationService init:

```typescript
const { ErrorService } = await import('./services/ErrorService');
ErrorService.init(bus);
```

Replace bare `boot().catch()`:

```typescript
boot().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  // ErrorService may not be initialized yet if boot failed early
  // Route through bus which is initialized in Phase 2
  console.error('[boot] Fatal:', err);
  // Show user-visible fallback in DOM
  const root = document.getElementById('os-root');
  if (root) {
    root.innerHTML = `<div style="color:white;padding:2rem;font-family:monospace">
      [MAIS WebOS] Boot failed: ${msg}<br>Open DevTools for details.
    </div>`;
  }
});
```

---

## Phase 2: Migrate High-Value Components (P1 — SOON)

Priority order: components with the most error variable duplication.

### Step 2.1: GithubPanel.svelte

Current: 10 separate `xyzError` variables.

Target pattern:

```typescript
// Replace all xyzError vars with:
import { bus } from '../../ipc/EventBus';

// In each .catch():
.catch((e: Error) => {
  bus.emit('error:report', {
    id: crypto.randomUUID(),
    domain: 'github-ci',   // or 'github-issues', etc.
    message: e.message,
    severity: 'error',
    recoverable: true,
    retryAction: 'github:refresh-ci',  // optional
    timestamp: Date.now(),
  });
});
```

For inline retry/error display within the panel, subscribe to ErrorService for domain-filtered errors:

```svelte
<script lang="ts">
  import { ErrorService } from '../../../services/ErrorService';
  import { onMount, onDestroy } from 'svelte';

  let domainErrors: ErrorReportEvent[] = [];
  let unsub: (() => void) | null = null;

  onMount(() => {
    unsub = ErrorService.subscribe((log) => {
      domainErrors = log.filter((e) => e.domain.startsWith('github-'));
    });
  });
  onDestroy(() => unsub?.());
</script>

{#if domainErrors.length > 0}
  <div class="error-banner">{domainErrors[0].message}</div>
{/if}
```

### Step 2.2: FileExplorer.svelte

Replace `errorMessage` string with domain emit pattern. Local `errorMessage` display can be kept as a thin derived value from ErrorService subscription filtered to `domain: 'vfs'`.

### Step 2.3: SettingsService.ts

The silent `catch {}` on persist and load should emit warnings:

```typescript
// In load():
} catch {
  this.settings = { ...DEFAULT_SETTINGS };
  // Notify via ErrorService (imported lazily to avoid circular dep)
  import('../services/ErrorService').then(({ ErrorService }) => {
    ErrorService.report({
      domain: 'settings',
      message: 'Settings file corrupt — using defaults',
      severity: 'warning',
      recoverable: true,
    });
  });
}
```

---

## Phase 3: Svelte Boundary Safety Net (P2 — SOON)

Apply `<svelte:boundary>` at the window content mount point in the WindowManager. This guards against render-time crashes in app components without affecting the shell.

### Step 3.1: Create WindowBoundary.svelte

File: `webos/src/components/WindowBoundary.svelte`

```svelte
<script lang="ts">
  import { bus } from '../ipc/EventBus';
  import type { Snippet } from 'svelte';

  interface Props {
    windowId: string;
    appId: string;
    children: Snippet;
  }

  let { windowId, appId, children }: Props = $props();

  function handleError(error: Error, reset: () => void) {
    bus.emit('error:report', {
      id: crypto.randomUUID(),
      domain: `render:${appId}`,
      message: error.message,
      severity: 'error',
      recoverable: true,
      timestamp: Date.now(),
    });
  }
</script>

<svelte:boundary onerror={handleError}>
  {@render children()}
  {#snippet failed(error, reset)}
    <div class="window-crash-fallback">
      <p>App crashed: {error.message}</p>
      <button onclick={reset}>Reload app</button>
    </div>
  {/snippet}
</svelte:boundary>
```

**Caveat**: `<svelte:boundary>` is Svelte 5 experimental. Pin Svelte version and add a TODO comment noting this API is subject to change. If it proves unstable, fall back to a simple `try/catch` wrapper in the mount call in `Boot.ts`.

---

## Phase 4: Retain Local State for Trivial Cases (P3 — LATER)

Do NOT migrate these patterns to ErrorService:
- Calculator display errors (division by zero, parse error) — local `displayError: string` is fine
- Inline form validation errors — local state is idiomatic and correct
- Image viewer fullscreen API failure (`.catch(() => {})`) — silent failure is acceptable (browser restriction)

**Rule of thumb**: If the error is transient, display-only, and has no value outside the component, keep it local. If the error could affect other components, requires logging, or represents a system-level failure, route through ErrorService.

---

## Acceptance Criteria

| Criteria | Verification |
|----------|-------------|
| ErrorService initialized in boot sequence | `grep 'ErrorService.init' webos/src/main.ts` returns match |
| `error:report` added to OSEvents | TypeScript compiler accepts `bus.emit('error:report', ...)` |
| GithubPanel drops from 10+ error vars to <= 2 | `grep 'Error\s*=' webos/src/apps/mais-dashboard/components/GithubPanel.svelte \| wc -l` |
| Fatal boot error renders user-visible fallback | Manual test: break VFS init, confirm fallback div appears |
| ErrorService unit tests pass | `node .claude/core/test/runner.js --suite=error-service` |
| No new silent `catch(() => {})` introduced | `grep -rn 'catch(() => {})' webos/src/` returns same or fewer lines |

---

## Migration Risk Assessment

| Risk | Likelihood | Mitigation |
|------|-----------|------------|
| `<svelte:boundary>` API breaks on Svelte update | MEDIUM | Pin Svelte version; boundary is additive-only, removal does not break functionality |
| Circular dependency: ErrorService imports bus, bus is imported by ErrorService | LOW | ErrorService receives bus via `init(bus)`, no circular import |
| Notification fatigue from routing all errors to toasts | MEDIUM | Only `severity: 'error'` and `severity: 'fatal'` produce toasts; `warning` logs only |
| Migration breaks existing component tests | LOW | Local error variable removal changes assertions; tests must be updated alongside component |
| EventBus swallows ErrorService handler exception | LOW | ErrorService handler is simple (push + notify); no throws in critical path |
