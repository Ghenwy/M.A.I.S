# Implementation Plan — Error Handling Strategy WebOS
# council_id: council-error-handling-20260306-iter2
# decision: Hybrid — Local AsyncState<T> + Lightweight ErrorService as Observer
# date: 2026-03-06

---

## Decisiones Tecnicas

### DT-01 — Introduce AsyncState<T> typed interface in webos/src/types/

**Rationale**: The codebase currently has 24+ implicit error state variables across GithubPanel
alone (ciError, issuesError, prsError, etc.), each with inconsistent shapes. A shared typed
interface forces consistency, reduces CCN per component, and creates a single testable contract.

```typescript
// webos/src/types/AsyncState.ts
export type AsyncStatus = 'idle' | 'loading' | 'ok' | 'error';

export interface AsyncState<T> {
  status: AsyncStatus;
  data: T | null;
  message: string | null;
}

export function asyncIdle<T>(): AsyncState<T> {
  return { status: 'idle', data: null, message: null };
}

export function asyncLoading<T>(): AsyncState<T> {
  return { status: 'loading', data: null, message: null };
}

export function asyncOk<T>(data: T): AsyncState<T> {
  return { status: 'ok', data, message: null };
}

export function asyncError<T>(message: string): AsyncState<T> {
  return { status: 'error', data: null, message };
}
```

**CCN impact**: Reduces per-subtab branching from 3 ad-hoc checks to 1 status discriminant.
**LOC impact**: Each fetch function compressed from ~12 lines to ~5 lines.
**Scope**: New file only — zero breaking changes to existing components on day 1. Migration
of GithubPanel is Phase 2.

### DT-02 — Add error:* typed events to OSEvents in ipc/types.ts

**Rationale**: OSEvents currently has `vfs:error: FSError` but no generic service-level error
event. MetricsService, AudioService, and future services have no typed channel to communicate
failures to the shell layer. Adding typed events formalizes the contract without breaking
existing consumers.

```typescript
// Addition to OSEvents interface in ipc/types.ts
export interface AppErrorEvent {
  source: string;       // 'MetricsService' | 'AudioService' | 'GithubPanel' | etc.
  code: string;         // domain-specific error code (e.g. 'FETCH_TIMEOUT', 'AUTH_FAILED')
  message: string;
  recoverable: boolean; // true = show retry prompt; false = show critical error
  windowId?: string;    // if error is app-scoped
}

// In OSEvents:
'app:error': AppErrorEvent;
'service:error': AppErrorEvent;
```

**Breaking changes**: None — additions only. Existing consumers unaffected.
**Constraint**: ErrorService MUST NOT use this event to drive component state. Observation only.

### DT-03 — Implement ErrorService as pure observer in webos/src/services/ErrorService.ts

**Rationale**: boot().catch() currently logs to console only (main.ts line 74). MetricsService
silently swallows errors (MetricsService.ts line 62). Both need a path to surface errors to
the user via the existing NotificationService (notification:show with type 'error'). ErrorService
bridges the gap without owning component state.

**Contract**:
- Input: subscribes to `app:error` and `service:error` on EventBus
- Input: wraps boot().catch() to emit `os:boot` failure path
- Output: emits `notification:show` with type 'error' for recoverable=true
- Output: renders a minimal fallback UI (plain DOM element, no Svelte required) for
  recoverable=false fatal errors
- CCN constraint: max CCN=3 per method (subscribe, handleError, renderFallback)
- LOC constraint: <= 80 LOC total
- No direct component state writes. Ever.

### DT-04 — Fix boot().catch() in main.ts to use ErrorService fallback

**Rationale**: Current implementation at main.ts line 74 provides zero user feedback on fatal
boot failure. The OS can fail silently (white screen) with only a console.error. This is a
correctness defect, not a feature gap.

```typescript
// main.ts — after ErrorService is initialized before boot():
boot().catch((err) => {
  console.error('[boot] Fatal:', err);
  ErrorService.renderFatalFallback(err);
});
```

**Scope**: 1-line change to main.ts + ErrorService.renderFatalFallback() implementation.

### DT-05 — MetricsService emits service:error on fetch failure

**Rationale**: MetricsService.ts catch block at line 62 silently sets `this.online = false`
with no signal to the rest of the system. VitalsBar and TopPanel degrade with no user indication.

```typescript
// MetricsService.ts catch block becomes:
} catch (err) {
  this.online = false;
  if (busRef) {
    busRef.emit('service:error', {
      source: 'MetricsService',
      code: 'FETCH_FAILED',
      message: err instanceof Error ? err.message : 'Unknown error',
      recoverable: true,
    });
  }
}
```

**Note**: MetricsService needs a bus reference injected at start(). Refactor start(bus?) or
pass bus at MetricsService.start(bus) call in Boot.ts.

---

## Arquitectura

### Error Flow — Hybrid Local + Observer Pattern

```
+------------------------------------------------------------------+
|                        WebOS Error Flow                          |
+------------------------------------------------------------------+

  [Infrastructure Layer]
  VFS/Server APIs --> FSResult<T> { ok, data?, error? }
                       |
                       | (typed result, no exceptions thrown)
                       v
  [Service Layer]
  MetricsService    AudioService    NotificationService
       |                 |
       | catch {}        | catch {}
       |                 |
       v                 v
  bus.emit('service:error', AppErrorEvent)
       |
       +------> [ErrorService] <-- subscribes to app:error + service:error
                     |
                     | (observer only, no component state writes)
                     v
              bus.emit('notification:show', { type: 'error', ... })
                     |
                     v
              [Toast / NotificationService] --> user sees non-blocking error toast

  [Shell Layer]
  main.ts boot()
       |
       | .catch(err)
       v
  ErrorService.renderFatalFallback(err)
       |
       v
  DOM fallback element: "WebOS failed to start. Check console for details."

  [UI Layer — Component Error State]
  GithubPanel / any Svelte component
       |
       | try { fetch(...) } catch(e) { state = asyncError(e.message) }
       v
  AsyncState<T> { status: 'error', message: '...' }
       |
       | (renders inline error UI: "Failed to load CI data. [Retry]")
       v
  Optional: bus.emit('app:error', { source, code, message, recoverable: true })
       |
       v
  ErrorService observes --> notification:show if not duplicate

+------------------------------------------------------------------+
| Dependency Direction (Clean Architecture)                        |
| UI --> Shell/Service (subscription only, no reverse writes)      |
+------------------------------------------------------------------+
```

### OSEvents Extended (ipc/types.ts additions)

```
OSEvents (existing)           OSEvents (additions)
-----------------------       ----------------------
window:open                   app:error: AppErrorEvent
window:close                  service:error: AppErrorEvent
window:focus
theme:change
vfs:change
vfs:error (existing FSError)
notification:show
app:launch
os:boot
os:shutdown
```

---

## Asignacion de Agentes

### mais_back_one — Service Layer + ErrorService + OSEvents

**Files**:
- `webos/src/types/AsyncState.ts` (NEW — ~40 LOC)
- `webos/src/services/ErrorService.ts` (NEW — <= 80 LOC)
- `webos/src/ipc/types.ts` (MODIFY — add AppErrorEvent + 2 OSEvents entries)
- `webos/src/main.ts` (MODIFY — boot().catch fix, 2 lines)
- `webos/src/services/MetricsService.ts` (MODIFY — emit service:error in catch, ~8 lines)
- `webos/src/shell/Boot.ts` (MODIFY — pass bus to MetricsService.start(), 1 line)

**Tasks**:
1. Define AsyncState<T> with 4 factory functions (asyncIdle, asyncLoading, asyncOk, asyncError)
2. Add AppErrorEvent interface and app:error + service:error to OSEvents
3. Implement ErrorService: subscribe to app:error/service:error, emit notification:show,
   implement renderFatalFallback(err: unknown): void (plain DOM — no Svelte)
4. Fix main.ts boot().catch() to call ErrorService.renderFatalFallback
5. Fix MetricsService catch block to emit service:error via bus

**Observable DoD**:
- `AsyncState.ts` exports 5 items: type + 4 factory functions
- `ErrorService.ts` has CCN <= 3 per method (verify with ccn-checker or manual count)
- `ErrorService.ts` total LOC <= 80 (verify: `wc -l webos/src/services/ErrorService.ts`)
- `ipc/types.ts` compiles: `npx tsc --noEmit` exits 0
- No new `any` types introduced in modified files
- Test: `webos/src/services/__tests__/ErrorService.test.ts` — min 4 test cases:
  (a) service:error triggers notification:show
  (b) duplicate errors within 1s are deduplicated (no notification spam)
  (c) recoverable=false triggers renderFatalFallback path
  (d) ErrorService does NOT write to any component state

**Interface constraint**: ErrorService must implement:
```typescript
interface IErrorService {
  init(bus: EventBus): void;
  renderFatalFallback(err: unknown): void;
}
```

### mais_front_one — Component Migration + AsyncState<T> adoption

**Files**:
- `webos/src/apps/mais-dashboard/components/GithubPanel.svelte` (REFACTOR — subtab error states)
- `webos/src/apps/mais-dashboard/MaisDashboard.svelte` (MINOR — localStorage try/catch cleanup)
- `webos/src/apps/system-monitor/` (AUDIT — check for silent error patterns)

**Tasks**:
1. Refactor GithubPanel: replace `ciError`, `ciLoading`, `ciData` triplets with
   `ciState = $state<AsyncState<CiRun[]>>(asyncIdle())` pattern
2. Ensure each subtab fetch uses asyncLoading -> asyncOk | asyncError transitions
3. Each subtab renders: loading spinner, error message + retry button, or data table
4. Audit system-monitor and other apps for silent catch patterns
5. DO NOT integrate with ErrorService directly — components are optional emitters only

**Observable DoD**:
- GithubPanel.svelte CCN per fetch function <= 4 (was: ~7 with separate loading/error/data vars)
- GithubPanel.svelte total LOC does not INCREASE (compression goal)
- All 8 subtabs have error states rendered in HTML (assert via Playwright: error text visible
  when fetch returns 500)
- `npx tsc --noEmit` exits 0 after refactor
- Existing E2E tests in `webos/e2e/github-panel.spec.ts` continue to pass

**LOC constraint**: AsyncState<T> factory functions MUST be used — no new ad-hoc triplets.

### mais_qa_one — Test Suite + Smoke Verification

**Files**:
- `webos/src/services/__tests__/ErrorService.test.ts` (NEW)
- `webos/src/types/__tests__/AsyncState.test.ts` (NEW)
- `webos/e2e/error-handling.spec.ts` (NEW — E2E smoke for error states)

**Tasks**:
1. Unit tests for AsyncState<T> factory functions (4 test cases, pure functions — trivial)
2. Unit tests for ErrorService (4 test cases as specified in mais_back_one DoD)
3. E2E test: simulate MetricsService failure (intercept /api/system/metrics -> 500),
   assert Toast notification appears with type error
4. E2E test: assert GithubPanel CI subtab shows inline error + retry button on 401 response
5. Verify zero TODO/FIXME/HACK in all output files

**Observable DoD**:
- `node .claude/core/test/runner.js` exits 0 for new suites
- Unit coverage for ErrorService >= 80% (4 of 4 paths covered)
- E2E: 2 scenarios pass in `error-handling.spec.ts`
- Zero flaky tests (TST-FLK-001 compliance)

---

## Riesgos

### R-01 — MetricsService bus injection creates circular dependency risk

**Trigger**: MetricsService.start() currently takes no parameters. Adding bus parameter
changes the Boot.ts call site. If MetricsService is initialized before bus is instantiated,
a null bus reference will cause a runtime crash in the catch block.

**Mitigation**: Store bus reference as optional (bus?: EventBus). Only emit if bus is set.
Verify initialization order in Boot.ts (bus is imported at Phase 2, MetricsService.start()
is called at Phase 4 — order is safe).

**Detection**: TypeScript strict mode will flag if bus is used before optional check.

### R-02 — Duplicate error notification spam

**Trigger**: MetricsService polls every 3s. If the backend is down, service:error fires every
3s. Without deduplication, the user sees a Toast every 3s.

**Mitigation**: ErrorService deduplicates by `source + code` within a 10s window. This is
a required implementation detail specified in mais_back_one DoD test case (b).

**Detection**: E2E test simulates backend-down for 15s and asserts notification count <= 2.

### R-03 — GithubPanel AsyncState<T> refactor breaks existing E2E selectors

**Trigger**: `webos/e2e/github-panel.spec.ts` may target specific element structures that
change when subtab error rendering is refactored (e.g. ciError was rendered as a plain string,
now rendered as a structured error card).

**Mitigation**: mais_front_one must review all E2E test selectors before merging. Run
`webos/e2e/github-panel.spec.ts` after each subtab migration.

**Detection**: CI run on feature branch before merge to master.

### R-04 — boot().catch() fix requires ErrorService to be initialized before boot()

**Trigger**: If ErrorService.init(bus) is called inside boot() and boot() throws before
that line executes, ErrorService is not ready when .catch() fires.

**Mitigation**: ErrorService.renderFatalFallback(err) must be callable WITHOUT init() having
been called first (static fallback that writes directly to DOM, no bus dependency).

**Detection**: Integration test: throw error in Phase 1 of boot(), assert fallback DOM element
appears.

---

*Implementation plan generated by mais-council v2.1 Phase 2*
*council_id: council-error-handling-20260306-iter2*
*decision: Hybrid Local AsyncState<T> + ErrorService Observer*
*agents: mais_back_one, mais_front_one, mais_qa_one*
