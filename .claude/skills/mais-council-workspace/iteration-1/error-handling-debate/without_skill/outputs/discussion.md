# Error Handling Strategy Debate — WebOS (Svelte + TypeScript)

## Context: Current State of the Codebase

Before debating strategies, the codebase state must be established as ground truth.

**Observed patterns (evidence from source):**

- `webos/src/main.ts`: Boot sequence has a single `.catch()` at the top level — no structured recovery, just `console.error('[boot] Fatal:', err)`. Silent failures cascade.
- `webos/src/ipc/EventBus.ts`: Each handler invocation is wrapped in `try/catch` with `console.error` — this prevents one bad handler from killing the bus, but errors are silently swallowed.
- `webos/src/services/NotificationService.ts`: Subscribes to `bus.on('notification:show', ...)`. There is no `notification:error` event type in `OSEvents`. Errors cannot be surfaced through the existing notification channel without extending the contract.
- `webos/src/services/SettingsService.ts`: Uses silent `catch {}` blocks for JSON parse failures and backend unavailability. Falls back to defaults without informing the user.
- `webos/src/apps/mais-dashboard/components/GithubPanel.svelte`: 10+ individual `.catch((e: Error) => { xyzError = e.message; })` chains — per-component local state variables (`ciError`, `issuesError`, `prsError`, etc.) duplicated across every subtab. No unified display contract.
- `webos/src/apps/file-explorer/FileExplorer.svelte`: Local `errorMessage` string set in catch blocks, displayed inline. Pattern repeated.
- `webos/src/wm/WindowManager.ts`: `createWindow` throws raw `Error('WindowManager not initialized')` with no handler upstream.

**Key structural facts:**
- Framework: **Svelte 5** (uses `mount`/`unmount` API from `svelte` — not React)
- IPC: Typed `EventBusImpl` with `OSEvents` type map (strongly typed)
- Services: Singleton pattern (`NotificationService`, `SettingsService`, `wm`) — not injected via context
- No existing `ErrorBoundary` mechanism — Svelte 4/5 has `<svelte:boundary>` (Svelte 5 only, experimental)

---

## Strategy A: React ErrorBoundary Global (Adapted for Svelte)

### What this means in Svelte context

React's `ErrorBoundary` class component does not exist in Svelte. The Svelte 5 equivalent is `<svelte:boundary>` (experimental, not stable). Adapting this strategy means: wrapping the entire app or each Window's content slot in a `<svelte:boundary>` with a fallback UI.

### Arguments FOR

- **Prevents full app crash**: A rendering error in one app window (e.g., SystemMonitor) does not take down the entire WebOS shell (TopPanel, Dock, other windows).
- **Uniform fallback UX**: Every sandboxed region shows a consistent "App crashed — reload" panel instead of a blank white div.
- **Low implementation cost per component**: Once the boundary wrapper is defined, it is applied structurally, not per-feature.
- **Catches synchronous render errors**: The class of bugs where a `null` dereference occurs during Svelte's reactive update cycle is caught here but NOT by try/catch in async handlers.

### Arguments AGAINST

- **`<svelte:boundary>` is experimental in Svelte 5**: Shipping a production strategy on an unstable API is a non-trivial risk. Behavior may change between minor versions.
- **Does not cover async errors**: Errors in `fetch()` chains, WebSocket handlers, VFS operations, or EventBus callbacks fall completely outside boundary scope. In WebOS, the majority of failures are async (API calls, FS operations, IPC events) — so this strategy covers only a minority of actual failure modes.
- **Granularity mismatch**: A single global boundary over `#os-root` adds zero value over the current `boot().catch()`. Per-window boundaries are better but add structural complexity to the window mounting code.
- **No domain context**: A boundary catch receives an `Error` object with no domain metadata. It cannot decide whether to show a toast, log to a service, or retry. It is purely a render fallback — not an error strategy.
- **Verdict**: Incomplete. Useful as a safety net layer but cannot be the primary strategy for a Svelte + async-heavy codebase.

---

## Strategy B: Local Error Handling Per Component

### What this means in this codebase

Each Svelte component owns its error state as local reactive variables. Pattern already in use: `let errorMessage = ''`, `let ciError = ''`, etc. Errors are caught in `.catch()` handlers and displayed inline.

### Arguments FOR

- **Already implemented**: This is the current pattern. Zero migration cost.
- **Domain-appropriate context**: A component handling GitHub CI knows what `ciError` means and can render a contextual retry button. The error display is co-located with the feature.
- **Isolation**: A failure in GithubPanel does not propagate state to MemoryExplorer. Each component fails independently.
- **Testable in isolation**: Unit tests for a component can assert on `errorMessage` being set, without needing a global service.
- **Svelte-idiomatic**: Reactive variables + `{#if error}` blocks are the standard Svelte pattern for async state.

### Arguments AGAINST

- **Massive duplication**: GithubPanel alone has 10 separate `xyzError` variables (ciError, issuesError, prsError, branchesError, milestonesError, doraError, velocityError, analyticsError...). The pattern is already a maintenance liability. Every new async operation requires: declare variable, set in catch, display in template. Three touches per error surface.
- **No cross-component visibility**: If FileExplorer fails to write a file that Terminal was watching, neither component can see the other's error state. The OS has no global error picture.
- **Silent swallowing is common**: `SettingsService.set('fontSize', val).catch(() => {})` — this is a silent failure with zero user feedback. The pattern encourages `catch(() => {})` because there is no easy way to surface an error without plumbing.
- **No logging or persistence**: Errors set in component state vanish when the component unmounts. No audit trail, no debugging aid.
- **Boot-level gap**: `boot().catch(err => console.error('[boot] Fatal:', err))` is only visible in DevTools. A production user sees a blank screen with no feedback.
- **Verdict**: Current default but not a strategy — it is an absence of strategy. Viable for isolated, transient display errors. Insufficient for system-level failures.

---

## Strategy C: Centralized ErrorService with EventBus

### What this means in this codebase

A new `ErrorService` singleton (parallel to `NotificationService`) subscribes to and emits error events through the existing `EventBusImpl`. A new `error:report` event is added to `OSEvents`. Components emit errors to the bus; ErrorService aggregates, classifies, and decides: show toast, log, ignore, or escalate.

### Arguments FOR

- **Fits existing architecture**: The project already has `NotificationService`, `SettingsService`, `LauncherService` — all singletons initialized in `main.ts`. An `ErrorService` follows the exact same pattern. Zero architectural friction.
- **EventBus is already typed**: Adding `'error:report': ErrorEvent` to `OSEvents` gives type-safe error emission from any component, service, or shell module.
- **Single point of control**: Classification logic (recoverable vs fatal, user-visible vs silent, retry-eligible) lives in one place. Changing the UX for all errors requires touching one file.
- **Solves the duplication problem**: Components emit `bus.emit('error:report', { domain: 'github-ci', message: e.message, recoverable: true })` — no local error state variables needed. GithubPanel drops from 10 error variables to zero.
- **Audit trail**: ErrorService can maintain an internal log ring-buffer (last N errors with timestamps, domains, frequencies). This enables the dashboard to show an "Error Log" panel — currently impossible.
- **Cross-component correlation**: If VFS fails and FileExplorer + TextEditor both try to report the same underlying error, ErrorService can deduplicate and show one toast instead of two.
- **Boot-level coverage**: `boot()` can emit `bus.emit('error:report', { domain: 'boot', fatal: true, ... })` which ErrorService can route to a full-screen fatal error view — far better than a console log.
- **Testable in isolation**: ErrorService is a pure class. Its classification and routing logic can be unit-tested without mounting any Svelte component.

### Arguments AGAINST

- **Async errors still need local try/catch**: Components must still catch async errors to emit them to the bus. The catch block simplifies but does not disappear. The boilerplate becomes `bus.emit('error:report', ...)` instead of `localError = e.message`.
- **EventBus fire-and-forget**: `EventBusImpl.emit()` is synchronous and swallows handler exceptions. If ErrorService itself throws during `on('error:report', ...)`, the error is lost. An ErrorService must be hardened against self-failure.
- **Over-engineering risk for simple cases**: A calculator division-by-zero that just shows "Error" inline does not benefit from routing through a service. Not every error warrants centralization.
- **Migration cost**: Existing components have local error state. Full migration requires touching ~30 Svelte files. Partial migration creates a mixed model which is harder to reason about than either pure approach.

---

## Comparison Matrix

| Dimension                        | Strategy A (Boundary)     | Strategy B (Local)        | Strategy C (ErrorService)  |
|----------------------------------|--------------------------|--------------------------|---------------------------|
| Svelte stability                 | RISK (experimental API)  | STABLE                   | STABLE                    |
| Covers async errors              | NO                       | YES (partial, silently)  | YES (explicit, routed)    |
| Covers render errors             | YES                      | NO                       | NO (needs A as complement)|
| Code duplication                 | LOW (structural)         | HIGH (30 files)          | LOW (one emitter)         |
| Cross-component visibility       | NO                       | NO                       | YES                       |
| Audit / logging                  | NO                       | NO                       | YES                       |
| Migration cost                   | MEDIUM                   | ZERO (already in use)    | MEDIUM-HIGH               |
| Testability of error logic       | LOW                      | MEDIUM                   | HIGH                      |
| Fit to existing architecture     | LOW (no React boundary)  | HIGH (already there)     | HIGH (matches services)   |
| Boot-level fatal coverage        | PARTIAL                  | NO                       | YES                       |

---

## Domain Perspective Analysis

### Frontend perspective
Strategy B creates unmaintainable component surface area as the app grows. Every new async operation adds boilerplate. Strategy C cleanly separates error routing from UI rendering — components become thinner. Strategy A adds a safety net for render crashes that the other two miss entirely.

### Backend / services perspective
The EventBus already silently swallows handler exceptions (line 17 of EventBus.ts). ErrorService closes this gap by owning all error state rather than leaving it distributed. The singleton service pattern (Strategy C) aligns with how SettingsService and NotificationService are structured — proven pattern in this codebase.

### QA / testing perspective
Strategy B's distributed error state is difficult to assert on systematically — tests must mount each component individually. Strategy C's centralized service allows a single test harness to verify all error classification decisions. Strategy A's boundary errors are hard to trigger in unit tests (requires actual render failures).

### Architecture perspective
The codebase lacks an error domain entirely. This is the root gap. Strategy C establishes it. Strategy B perpetuates the gap. Strategy A patches a narrow slice. The correct answer must address the root gap.

---

## Consensus Position

**No single strategy is sufficient alone.**

The codebase needs a layered approach:
1. **Primary: ErrorService (Strategy C)** — fills the architectural gap, reduces duplication, enables audit.
2. **Complement: Svelte boundary (Strategy A)** — adds render-crash protection, applied at Window content level, with caution on API stability.
3. **Retain: Local state for trivial UI errors** — calculator display errors, inline validation — do not need to route through a service.
