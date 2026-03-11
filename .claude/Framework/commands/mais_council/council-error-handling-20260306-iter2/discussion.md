# Council Discussion — Error Handling Strategy in WebOS
# council_id: council-error-handling-20260306-iter2
# topic: React ErrorBoundary global vs manejo local por componente vs ErrorService centralizado con event bus
# stack: Svelte 5 + TypeScript | codebase: webos/src/
# date: 2026-03-06

---

## Frontend Position

**Agent**: mais_front_master
**Domain**: UI/UX, Svelte 5 component lifecycle, user-facing error recovery

### Step-by-step reasoning grounded in actual files

1. **React ErrorBoundary is categorically inapplicable to this codebase.**
   `main.ts` imports from `svelte` (`mount`, `unmount`), `Boot.ts` imports from `svelte` for
   ShortcutHelp, and all app components (e.g. `MaisDashboard.svelte`, `GithubPanel.svelte`) are
   `.svelte` files using Svelte 5 runes (`$state`, `$props`, `$effect`). React ErrorBoundary is
   a class-component React construct — it does not exist in the Svelte runtime and cannot be
   retrofitted. This option must be rejected immediately as a category error.

2. **Svelte 5 lacks a built-in component error boundary primitive.**
   Unlike React's `componentDidCatch`, Svelte has no `<ErrorBoundary>` component in v5. Errors
   thrown during render propagate up the component tree and can crash the entire mounted subtree
   silently. This means each Svelte component is effectively responsible for guarding its own
   async operations. Evidence: `MaisDashboard.svelte` lines 32 and 40 use `try { ... } catch {}`
   for localStorage — this is the current ad-hoc pattern in production.

3. **The current pattern in GithubPanel is the most mature precedent in the codebase.**
   `GithubPanel.svelte` uses per-subtab error state: `ciError = $state<string | null>(null)`,
   `issuesError = $state<string | null>(null)`, etc. Each subtab independently tracks loading,
   error, and data state. This provides granular UX (only the failing subtab shows an error;
   others remain functional) and is fully testable in isolation. This pattern should be
   formalized and made consistent across all components.

4. **The EventBus already emits notification:show with type 'error'.**
   `ipc/types.ts` defines `NotificationEvent.type: 'info' | 'success' | 'warning' | 'error'`.
   This is the correct integration point for surfacing errors to the user non-disruptively via
   Toast notifications. Components should catch errors locally, update their local error state
   (for inline error rendering), AND optionally emit `notification:show` with type `error` for
   critical failures. This gives users both context-aware inline feedback and system-level
   visibility.

5. **A global ErrorService via event bus would create unacceptable coupling for UI state.**
   If all component errors are routed through a central service, components lose ownership of
   their loading/error states. GithubPanel's per-subtab error isolation would collapse: a CI
   fetch error would block the Issues subtab. The frontend concern is that granular recovery
   (retry CI only, not all tabs) requires local state. A central service is appropriate only
   for observability and logging, not for driving UI state changes.

**Frontend verdict**: Local component error state (formalized) + optional notification:show
emission for critical errors. No global error ownership. No React ErrorBoundary.

---

## Backend Position

**Agent**: mais_back_master
**Domain**: API contracts, server-side error propagation, service layer patterns

### Step-by-step reasoning grounded in actual files

1. **The server-side error pattern is already contractualized via FSResult<T>.**
   `vfs/types.ts` defines `FSResult<T> { ok: boolean; data?: T; error?: FSError }` where
   `FSError { code: FSErrorCode; message: string; path?: string }`. This is a typed result
   pattern (not exception-based) — callers check `ok` before accessing `data`. This contract
   is sound and must be preserved. Any central ErrorService must NOT wrap FSResult errors in
   thrown exceptions, as that would break every VFS consumer.

2. **boot().catch() in main.ts is the fatal-error boundary — and it is incomplete.**
   `main.ts` line 74: `boot().catch((err) => { console.error('[boot] Fatal:', err); })`.
   This catches unrecoverable boot failures but only logs to console. There is no user
   notification (no `notification:show` emit, no fallback UI render). From a backend/service
   perspective, this is a RUNNABILITY_GAP: the OS can fail silently with no user feedback.
   A minimal ErrorService or a boot-level error handler that renders a fallback UI is required.

3. **MetricsService swallows errors silently — this is a correctness defect.**
   `MetricsService.ts` lines 62-64: `catch { this.online = false; }` — the error is consumed
   without notification. Subscribers only know the service went offline if they check
   `MetricsService.isOnline`. No event is emitted. If the backend API is down, VitalsBar and
   TopPanel degrade silently with no user indication. A central ErrorService pattern with an
   `error:*` bus event would eliminate this class of silent failure.

4. **OSEvents.ts lacks an error:* event type — this is a structural gap.**
   `ipc/types.ts` defines `OSEvents` with `vfs:error: FSError` but NO generic `app:error`,
   `os:error`, or `service:error` event. Every service (MetricsService, AudioService,
   NotificationService) that encounters an error must either: (a) throw (crashes the bus
   handler, caught by EventBusImpl's try/catch), (b) silently swallow, or (c) use
   `notification:show` as an error proxy. None of these is a proper error contract.
   Adding `app:error` and/or `service:error` event types to OSEvents would formalize the contract.

5. **The EventBus handler isolation in EventBusImpl is correct and must be preserved.**
   `EventBus.ts` lines 14-18 and 28-32: each handler is wrapped in try/catch that logs to
   console.error but does NOT re-throw. This prevents one failing handler from crashing all
   others — a correct design. A central ErrorService should subscribe to a typed error event
   on the bus, NOT attempt to wrap or replace the EventBus error isolation mechanism.

**Backend verdict**: Add `app:error` / `service:error` typed event to OSEvents. Implement a
lightweight ErrorService that listens to error events and dispatches `notification:show`.
Fix boot().catch() to render a fallback. All component-level errors remain local (FSResult
pattern); ErrorService is observability only, not error ownership.

---

## Tech Excellence Position

**Agent**: mais_tech_excell
**Domain**: CCN (cyclomatic complexity), testability, architecture quality, Clean Code gates

### Step-by-step reasoning grounded in actual files

1. **CCN analysis of current error handling reveals the problem.**
   Current ad-hoc pattern creates hidden complexity branches. In `GithubPanel.svelte`, each
   subtab has 3 states (loading, error, data) across 8 subtabs = 24 implicit state branches.
   If this pattern is replicated without structure across all 8 apps and 20+ dashboard components,
   the aggregate CCN per module will approach or exceed the gate of 15. Formalizing a typed
   error state interface (`{ status: 'idle' | 'loading' | 'ok' | 'error'; data?: T; message?: string }`)
   eliminates redundant branching and brings each module's CCN under control.

2. **Testability comparison favors local state with typed contracts.**
   - React ErrorBoundary: N/A (wrong framework, also hard to unit-test in React).
   - Global ErrorService ownership: requires global singleton in tests; forces test coupling.
   - Local state + typed AsyncState<T>: each component's error path is testable with a simple
     prop injection or by mocking fetch. Evidence: `GithubPanel` already has separate `ciError`,
     `issuesError` states that can be set independently in tests. This is the superior testable
     design.
   - Formalized AsyncState<T> type reduces test surface: one type to test, not 24 ad-hoc shapes.

3. **4-layer architecture evaluation (following Clean Architecture / Hexagonal).**
   The current WebOS layering is: Infrastructure (vite plugins, server adapters) ->
   Services (MetricsService, AudioService, VFS) -> Shell (Boot, WindowManager, EventBus) ->
   UI (Svelte components). A global ErrorService that drives component UI state violates
   dependency direction: Shell/Service layer would own UI behavior. Correct placement is:
   - Infrastructure: typed error contracts (FSResult, OSErrorEvent)
   - Service: ErrorService as a LISTENER/observer (log + notify:show) — not controller
   - Shell: boot-level fatal error boundary
   - UI: local AsyncState<T> per component for UI-driven recovery

4. **Module size gate: <= 650 LOC. Complexity gate: CCN <= 15.**
   MetricsService.ts is 73 LOC (clean). EventBus.ts is 75 LOC (clean). GithubPanel.svelte
   contains all 8 subtab fetch functions inline — this is a LOC risk as the file grows.
   A formalized AsyncState<T> utility would compress each subtab fetch from ~12 lines to ~4,
   reducing GithubPanel's size and CCN materially.

5. **Zero open TODO/FIXME/HACK constraint.**
   The current boot().catch() comment `/* non-blocking — boot continues regardless */` in
   Boot.ts line 129 is not a FIXME but is a documented design choice. However, it documents a
   gap (no user feedback on Telegram boot failure) that a proper ErrorService or structured
   notification pattern would close. The Excellence position is: formalize all error paths so
   no silent failures require documentation workarounds.

**Tech Excellence verdict**: Introduce AsyncState<T> typed utility. Add typed error events to
OSEvents. ErrorService as pure observer (CCN=1 per method). Boot-level fatal boundary. All
decisions measurable against CCN and LOC gates.

---

## [CONSENSO]

Facts all three positions agree on without reservation:

1. **React ErrorBoundary is inapplicable.** The project is Svelte 5 + TypeScript. This option
   is eliminated by technology constraint, not by preference.

2. **A centralized ErrorService MUST NOT own or drive component UI state.** Components must
   retain local error state for granular recovery (e.g. retry one subtab, not all). The central
   service role is observability and notification routing only.

3. **The EventBus handler isolation in EventBusImpl is correct.** The try/catch per handler
   must be preserved. The ErrorService must integrate via event subscription, not by patching
   the bus.

4. **OSEvents.ts lacks error:* event types.** This is a structural gap confirmed by reading
   `ipc/types.ts`. Adding typed error events is required before any ErrorService can function.

5. **boot().catch() in main.ts is incomplete.** It logs to console only. A fallback UI or
   notification is required for production quality.

6. **GithubPanel's per-subtab error pattern is the strongest existing precedent.** It should
   be formalized via a typed AsyncState<T> interface and replicated, not replaced.

7. **FSResult<T> is the correct server-side error contract.** It must not be replaced with
   thrown exceptions. The typed result pattern propagates correctly through async call chains.

---

## [DIVERGENCIA]

### D-01: Error Granularity — Local vs. Centralized Ownership

| Dimension | Local per Component | Central ErrorService Ownership |
|-----------|--------------------|---------------------------------|
| UX granularity | High — each subtab/widget fails independently | Low — one error can mask others |
| Testability | High — mock fetch, assert local state | Medium — requires service mock/spy |
| CCN per component | Lower — 1 AsyncState<T> branch | Higher — must handle service callbacks |
| Recovery actions | Component-local (retry button knows its own fetch) | Harder — service must route back to component |
| Observability | Low — errors local, nothing logged centrally | High — all errors in one place |
| Code duplication | Risk if not formalized via AsyncState<T> | Low — single error handler |
| Verdict | PREFERRED for UI state | PREFERRED for logging/notification only |

Resolution: Hybrid — components own error STATE; ErrorService owns error OBSERVATION.

### D-02: Retry Location — Component vs. Service

| Dimension | Retry in Component | Retry via ErrorService |
|-----------|-------------------|------------------------|
| Coupling | None — component knows its own data source | High — service must know component internals |
| Testability | Direct — stub fetch in component test | Indirect — requires service integration test |
| Exponential backoff placement | Encapsulated in AsyncState<T> utility | Must be generic / leaky abstraction |
| Progressive disclosure | Component can show inline "Retrying..." | Service cannot render inline state |
| MAIS+ Backend Rules | Retry with backoff must be at call site (backend.md) | Violates single responsibility |
| Verdict | PREFERRED | REJECTED |

Resolution: Retry logic lives in the component or in a composable fetch utility. ErrorService
does not manage retries.

---

## [DECISION]

**Chosen approach: Hybrid — Local AsyncState<T> + Lightweight ErrorService as Observer**

### Rationale

The codebase is Svelte 5 + TypeScript, making React ErrorBoundary a category error. The
strongest existing pattern — GithubPanel's per-subtab error state — demonstrates that local
error ownership produces the most granular and testable UX. Centralizing error STATE would
collapse this granularity and violate the dependency direction mandated by Clean Architecture
(UI layer must not be driven by Shell/Service layer observers).

However, the current state has two documented gaps that require a service layer fix: (a)
boot().catch() logs to console only with no user feedback, and (b) MetricsService silently
swallows errors with no observable signal. An ErrorService as a pure observer pattern resolves
both gaps: it subscribes to typed error events on the bus and dispatches `notification:show`
with type 'error' — it never writes to component state directly.

The formalization of a typed `AsyncState<T>` interface (status: idle | loading | ok | error;
data?: T; message?: string) reduces the ad-hoc duplication across GithubPanel's 8 subtabs,
lowers CCN per module, and establishes a testable contract for all future components. This
satisfies the Tech Excellence CCN gate (<= 15) and module size gate (<= 650 LOC) from
`.claude/rules/develop_basics.md`.

Adding `app:error` and `service:error` typed events to `ipc/types.ts` OSEvents interface
formalizes the error contract without breaking existing consumers (FSResult<T> and EventBus
isolation remain unchanged).

### Alternativas Rechazadas

| Option | Reason Rejected |
|--------|----------------|
| React ErrorBoundary global | Wrong framework — project is Svelte 5, not React. Category error. |
| Central ErrorService owning UI state | Violates Clean Architecture dependency direction. Collapses GithubPanel granularity. Fails D-01 trade-off. |
| Keep current ad-hoc pattern unchanged | boot().catch() has no user feedback (correctness defect). MetricsService silent failure is a RUNNABILITY_GAP. OSEvents lacks error contract. |
| Svelte error boundary library (svelte-error-boundary) | Adds external dependency for a problem solvable with AsyncState<T> + local try/catch. Overkill for this scope. |

---

*Council discussion generated by mais-council v2.1*
*council_id: council-error-handling-20260306-iter2*
*Files analyzed: main.ts, Boot.ts, ipc/types.ts, ipc/EventBus.ts, vfs/types.ts, services/MetricsService.ts, apps/mais-dashboard/MaisDashboard.svelte, apps/mais-dashboard/components/GithubPanel.svelte, wm/WindowManager.ts*
