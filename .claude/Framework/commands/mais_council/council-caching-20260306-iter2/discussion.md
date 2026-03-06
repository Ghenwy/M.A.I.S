# mais-council — Caching Strategy for System Metrics
# council_id: council-caching-20260306-iter2
# topic: Redis vs in-memory Map vs localStorage para cachear metricas del sistema (CPU, RAM, disk)
# date: 2026-03-06

---

## Frontend Position
*Agent: mais_front_master — UI/UX, reactivity, client-side data contracts*

Step-by-step reasoning grounded in actual files:

1. **Core problem from a frontend perspective.**
   VitalsBar.svelte (line 72) and TopPanel.ts (line 503) both call `MetricsService.subscribe()`.
   Before MetricsService existed, each component independently polled `/api/system/metrics`
   every 3s. The problem was N duplicate requests per polling cycle where N = number of
   subscribers. The frontend caching concern is: how does the client deduplicate in-flight
   requests and serve subscribers without redundant network round-trips?

2. **Current state — MetricsService already acts as an in-process cache.**
   MetricsService.ts (line 27) stores `lastMetrics: SystemMetrics | null`. On subscribe,
   if `lastMetrics` is non-null the subscriber is immediately fed the last known value
   (line 45: `if (this.lastMetrics) fn(this.lastMetrics)`). This is a 3-second TTL implicit
   cache — data is refreshed every 3000ms (POLL_INTERVAL, line 22). The singleton pattern
   (line 72: `export const MetricsService = new MetricsServiceClass()`) enforces one poller
   per browser session regardless of how many components subscribe.

3. **localStorage is unfit for metrics caching.**
   - localStorage is synchronous blocking I/O on the main thread — hostile to 3s realtime polling.
   - MaisDashboard.svelte (line 32) already uses localStorage for panel persistence
     (`mais-dashboard-panel`). Mixing volatile metrics (3s TTL) with persistent UI state
     in the same storage creates semantic confusion and potential quota exhaustion.
   - localStorage survives page reload: stale metrics (CPU/RAM from 3 minutes ago) would
     be displayed as current on cold start. This is a correctness bug, not a UX improvement.
   - localStorage provides no pub/sub: components would need to poll storage itself,
     reintroducing the duplication problem MetricsService already solves.

4. **Component constraints.**
   VitalsBar.svelte calls `MetricsService.subscribe()` at module scope (line 72) and
   unsubscribes in `onDestroy` (line 82). TopPanel.ts stores the unsub ref in
   `this.unsubMetrics` (line 32) and calls it in `destroy()` (line 519). Both patterns are
   already correct for an in-memory pub/sub. Adding an external cache would insert a
   network hop between every notification and the DOM update cycle — unnecessary latency
   for a 3s polling cadence where sub-second freshness is irrelevant.

5. **Tension with backend.**
   The frontend does not need the server to "remember" metrics across requests. The server
   already computes fresh metrics on every `/api/system/metrics` call. If the server adds
   its own cache, the frontend must still handle the case where MetricsService.poll() fails
   (MetricsService line 62: `this.online = false`). The client cache (lastMetrics) is the
   only meaningful cache from the frontend's perspective. No additional layer is warranted
   on the client side.

**Frontend verdict**: The existing MetricsService IS the correct client-side cache. Formalise
it with an explicit interface (CachePort) so it can be swapped (e.g., shared worker in future)
without touching VitalsBar or TopPanel. localStorage and Redis are both wrong for this use case.

---

## Backend Position
*Agent: mais_back_master — Node.js server, API contracts, data freshness*

Step-by-step reasoning grounded in actual files:

1. **Core problem from an API/data perspective.**
   The endpoint `/api/system/metrics` is called by MetricsService every 3s (POLL_INTERVAL=3000,
   MetricsService.ts line 22). The server currently computes metrics on each request. In a
   single-instance Node.js deployment (WebOS is a personal dev tool, not a cluster), the
   polling client is one MetricsService singleton. The actual request rate is: 1 request per
   3s = 20 requests/minute. This is trivially low. The question is whether to add a server-side
   cache at all.

2. **Why server-side caching is still worth considering.**
   If the WebOS app is opened in multiple browser tabs (or embedded in multiple windows via
   Boot.ts), each browser context instantiates its own MetricsService singleton. N tabs = N
   pollers = N requests per 3s. Server-side deduplication collapses this to 1 actual syscall
   per 3s regardless of tab count. However, a Node.js in-process `Map` achieves this with
   zero infrastructure dependency.

3. **Redis is architectural overkill for this scope.**
   - Redis requires a running daemon, connection pool management, serialisation/deserialisation,
     retry logic with exponential backoff, and circuit breaker config per backend.md rules.
   - The data being cached (SystemMetrics: ~10 fields, ~200 bytes JSON) has no cross-process
     sharing requirement. WebOS runs as a single Node.js process (see vite-fs-plugin.ts and
     vite-github-plugin.ts — all server-side plugins in one Vite dev server process).
   - Redis TTL precision is irrelevant when POLL_INTERVAL is 3000ms — the overhead of a
     Redis round-trip (0.1-1ms local, 1-10ms remote) is noise, not a win.
   - Introducing Redis creates an operational dependency: the WebOS dev environment now
     requires a Redis daemon. This violates the zero-external-dependency principle for a
     local dev tool.

4. **In-process Map (Node.js) is the correct server-side pattern if needed.**
   A `Map<string, { data: SystemMetrics; expiresAt: number }>` with TTL = POLL_INTERVAL (3000ms)
   collapses N-tab polling to 1 syscall per interval. The implementation is ~20 lines, has no
   dependencies, and is testable with pure unit tests. Cleanup is trivial: entries expire on
   next read (lazy eviction) or on process shutdown (Map garbage collected).

5. **Tension with frontend.**
   The server-side cache TTL must be less than POLL_INTERVAL to avoid the client always receiving
   stale data. TTL recommendation: 2500ms (83% of 3000ms) leaves a 500ms window for fresh
   data. If server cache TTL = POLL_INTERVAL, every client request hits the cache on first call
   and gets data that could be 2999ms old, which is acceptable for CPU/RAM display but should
   be documented as a known staleness bound.

**Backend verdict**: No Redis. If multi-tab deduplication is required, use a Node.js in-process
Map with TTL=2500ms. Name it `MetricsCache` and implement behind a `CachePort` interface.
Single-tab deployments need nothing extra — MetricsService.lastMetrics is sufficient.

---

## Tech Excellence Position
*Agent: mais_tech_excell — Architecture quality, testability, hexagonal patterns*

Step-by-step reasoning grounded in actual files:

1. **Core problem from a technical quality perspective.**
   The real risk is not "which cache technology" but "tight coupling between polling logic and
   storage mechanism." MetricsService.ts currently conflates three responsibilities:
   (a) polling scheduler (`setInterval`, lines 32-33),
   (b) subscriber notification (pub/sub, lines 43-47, 67-69),
   (c) last-value storage (`lastMetrics`, line 27).
   This is a hidden violation of Single Responsibility. Adding a 4th concern (cache eviction)
   without abstraction creates a 200-line God class within 2 iterations.

2. **Architecture risk: no abstraction = no testability.**
   There is no interface for the storage layer in MetricsService.ts. Tests cannot inject a
   mock store. A Hexagonal Architecture solution: define `CachePort<T>` as an interface with
   `get(key): T | null`, `set(key, value, ttlMs): void`, `invalidate(key): void`. The
   `InMemoryCache<T>` adapter implements it with a Map. This makes MetricsService's storage
   layer swappable without touching subscribers.

3. **Proposed approach: CachePort interface + InMemoryCache implementation.**
   ```
   interface CachePort<T> {
     get(key: string): T | null;
     set(key: string, value: T, ttlMs: number): void;
     invalidate(key: string): void;
   }

   class InMemoryCache<T> implements CachePort<T> {
     private store = new Map<string, { value: T; expiresAt: number }>();
     get(key): T | null { ... check expiresAt ... }
     set(key, value, ttlMs): void { ... store with Date.now() + ttlMs ... }
     invalidate(key): void { this.store.delete(key); }
   }
   ```
   MetricsService is refactored to accept `CachePort<SystemMetrics>` via constructor injection
   (or a factory function). In production it receives `new InMemoryCache<SystemMetrics>()`.
   In tests it receives a mock that returns deterministic data.

4. **Top 3 risks: maintainability, scalability, testability.**
   - Maintainability: without CachePort, any future change to storage (e.g., SharedWorker cache
     for cross-tab sharing) requires touching MetricsService internals directly.
   - Scalability: the current design scales to 1 Node.js process trivially. If WebOS ever runs
     as a multi-instance server, the abstraction makes Redis adoption a 1-adapter swap.
   - Testability: MetricsService.ts has no dependency injection point today. Unit tests must
     mock `fetch` globally. With CachePort injection, tests inject a controlled cache and verify
     TTL logic independently of network calls.

5. **Tension between domains.**
   Frontend says "MetricsService IS the cache" — correct operationally, but architecturally
   incomplete. Backend says "Map with TTL" — correct choice, but without the interface it is
   still an embedded concern. Tech Excellence resolves both: the Map IS the implementation;
   CachePort is the abstraction that makes it extensible. The TTL value (2500ms, as Backend
   proposes) is a configuration constant, not hardcoded in the implementation.

**Tech Excellence verdict**: Implement `CachePort<T>` interface + `InMemoryCache<T>` class.
Inject into MetricsService. TTL = 2500ms (configurable constant). This is the minimum
architectural investment that prevents future coupling debt with zero operational overhead.

---

## [CONSENSO]

Shared facts accepted by all three agents, grounded in codebase evidence:

1. **MetricsService already IS the primary client-side cache.** `lastMetrics` (MetricsService.ts
   line 27) stores the most recent metrics. `subscribe()` (line 45) delivers immediate values
   to new subscribers. This is correct and must not be replaced — only formalised.

2. **Redis is overkill and operationally wrong.** WebOS is a single-instance local Node.js dev
   tool. Redis requires a daemon, connection pooling, retry/circuit-breaker per backend.md.
   The data volume (~200 bytes per poll) and request rate (20 req/min single tab) do not
   justify the infrastructure dependency.

3. **localStorage is wrong for metrics.** localStorage is used for persistent UI state
   (MaisDashboard.svelte line 32: `mais-dashboard-panel`). Metrics are volatile (3s TTL),
   not persistent. Mixing them creates correctness bugs (stale data on reload) and storage
   quota risk.

4. **POLL_INTERVAL = 3000ms is the system's ground truth.** All TTL and staleness reasoning
   must be derived from this constant (MetricsService.ts line 22). Any server-side cache
   TTL must be < 3000ms to avoid compounding staleness.

5. **Single-tab single-poller is the current deployed reality.** The MetricsService singleton
   ensures 1 poll per 3s per browser context. Multi-tab scenario is a known risk but not the
   current production constraint.

6. **No external dependencies should be added to the WebOS dev environment** for a caching
   concern that is already solved in-process.

---

## [DIVERGENCIA]

### Divergencia 1: Is a CachePort abstraction necessary now?

| Option | Frontend | Backend | Tech Excellence |
|--------|----------|---------|-----------------|
| Formalise CachePort interface | Yes — future-proof | Optional — adds indirection | Yes — mandatory for testability |
| Keep MetricsService.lastMetrics as-is | Sufficient for current use | Sufficient for single tab | Insufficient — no DI, no mock point |
| When to add CachePort | Now | Only if multi-tab needed | Now |

**Trade-off analysis:**
- Adding CachePort now costs ~30 lines (interface + implementation). It enables unit tests
  without global fetch mocking. It makes future adapters (SharedWorker, server-side Map) a
  1-file swap.
- Not adding it saves 30 lines today but creates a test-debt that compounds each time
  MetricsService is extended (e.g., adding disk metrics, adding alert thresholds).
- Resolution: CachePort is added now. The cost is bounded; the benefit is immediate
  (testability) and compounding (extensibility).

### Divergencia 2: Server-side cache — add or not?

| Option | Frontend | Backend | Tech Excellence |
|--------|----------|---------|-----------------|
| Add server-side InMemoryCache | Unnecessary for 1 tab | Useful for N tabs | Add it behind CachePort — same pattern |
| Keep server stateless | Correct for current use | Loses multi-tab benefit | Acceptable if client deduplication is sole goal |
| TTL if added | N/A | 2500ms | 2500ms (configurable) |

**Trade-off analysis:**
- Server-side cache eliminates N-tab redundant syscalls. Implementation cost: ~30 lines,
  zero dependencies, same Map pattern as client.
- For a personal dev tool the multi-tab scenario is low probability but not zero (developer
  opens dashboard + secondary monitor tab).
- Resolution: server-side cache is DEFERRED. It is pre-designed via CachePort (same interface)
  so adoption is a 1-file add when the need is confirmed by observation. Not now.

---

## [DECISION]

**Chosen path: InMemoryCache implementing CachePort, client-side only, deferred server-side.**

### Exact specification:

| Item | Value |
|------|-------|
| Interface name | `CachePort<T>` |
| Class name | `InMemoryCache<T>` |
| File location | `webos/src/services/InMemoryCache.ts` |
| TTL value | `2500` ms (constant `METRICS_CACHE_TTL_MS`) |
| TTL derivation | `POLL_INTERVAL * 0.833` — ensures fresh data within one poll cycle |
| Injection point | `MetricsServiceClass` constructor: `constructor(private cache: CachePort<SystemMetrics>)` |
| Default instance | `export const MetricsService = new MetricsServiceClass(new InMemoryCache())` |

### Rejected alternatives:

| Alternative | Rejection reason |
|-------------|-----------------|
| Redis | Infrastructure overkill. Requires daemon + connection pool + retry for 200-byte payloads at 20 req/min. Violates zero-external-dependency rule for local dev tools. |
| localStorage | Synchronous main-thread I/O. Semantic mismatch (persistent vs volatile). Stale-on-reload correctness bug. No pub/sub capability. |
| Server-side Map (now) | Deferred. MetricsService singleton already prevents N-subscriber polling. Server-side cache only justified if multi-tab observation confirms the N-tab scenario. |
| Keep lastMetrics as-is | Rejected because: no testability (no DI), no eviction logic, TTL is implicit (the poll interval, not a cache contract). CachePort makes the contract explicit. |

### Observable DoD for this decision:
- `CachePort<T>` interface exists in `InMemoryCache.ts` with `get / set / invalidate` methods.
- `InMemoryCache<T>` implements `CachePort<T>` using `Map` with explicit TTL eviction.
- `MetricsService` constructor accepts `CachePort<SystemMetrics>` (injected, not `new`-ed internally).
- Unit tests for `InMemoryCache`: TTL expiry returns null, set+get within TTL returns value, invalidate clears entry.
- Unit tests for `MetricsService`: inject mock `CachePort`, verify `subscribe` delivers cached value immediately without network call.
- VitalsBar.svelte and TopPanel.ts require zero changes — public API of MetricsService unchanged.
- `localStorage` and Redis are absent from the implementation.
