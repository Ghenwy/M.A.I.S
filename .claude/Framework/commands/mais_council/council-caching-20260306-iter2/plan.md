# Implementation Plan — Caching Strategy for System Metrics
# council_id: council-caching-20260306-iter2
# decision: CachePort<T> interface + InMemoryCache<T> + MetricsService DI refactor
# date: 2026-03-06

---

## Decisiones Tecnicas

### DT-001: CachePort<T> as the storage abstraction (Hexagonal Architecture)
**Rationale**: MetricsService.ts currently conflates polling, pub/sub, and storage in one class
with no injection point. Defining `CachePort<T>` as a port (interface) separates the storage
concern from the notification concern. Implementations (adapters) are swappable without touching
subscribers (VitalsBar.svelte, TopPanel.ts). This satisfies the Hexagonal Architecture mandate
from develop_basics.md and enables dependency injection for unit tests.

**Decision**: `CachePort<T>` interface with methods:
  - `get(key: string): T | null` — returns null if entry absent or TTL expired
  - `set(key: string, value: T, ttlMs: number): void` — stores value with expiry timestamp
  - `invalidate(key: string): void` — explicit eviction (for future use, e.g., forced refresh)

**Rejected**: Inline Map in MetricsService (no swap point), Redis (infrastructure overkill),
localStorage (synchronous, volatile/persistent mismatch).

### DT-002: TTL = 2500ms derived from POLL_INTERVAL
**Rationale**: POLL_INTERVAL = 3000ms (MetricsService.ts line 22). Server computes fresh metrics
on each request. Client must not serve data older than one poll cycle. TTL = 2500ms leaves a
500ms window for the poll to arrive and update the cache before the next subscriber read.
Formula: `METRICS_CACHE_TTL_MS = POLL_INTERVAL * 0.833`.

**Decision**: Extract `METRICS_CACHE_TTL_MS = 2500` as a named constant in `InMemoryCache.ts`.
MetricsService passes this constant to `cache.set()` on each successful poll.

**Rejected**: TTL = POLL_INTERVAL (compounds staleness — subscriber always gets 3s-old data on
first read after a long idle). TTL = 0 (disables caching, defeats the purpose of the abstraction).

### DT-003: MetricsService public API unchanged — zero consumer impact
**Rationale**: VitalsBar.svelte (line 72) and TopPanel.ts (line 503) call
`MetricsService.subscribe()`. The public API (`subscribe`, `start`, `stop`, `isOnline`,
`current`) must not change. Only the internal implementation is refactored to use injected
`CachePort`. The singleton export `export const MetricsService = new MetricsServiceClass(...)`
remains the entry point. Consumer files require zero changes.

**Decision**: `MetricsServiceClass` constructor signature changes from `constructor()` to
`constructor(private cache: CachePort<SystemMetrics>)`. The singleton is instantiated with
`new InMemoryCache<SystemMetrics>()` at the module level. No consumer file is touched.

**Rejected**: Changing the subscribe API (breaking change, affects 2 confirmed consumers and
potentially more in future components). Making MetricsService a plain function (loses the
singleton lifecycle management that `start/stop/timer` provide).

### DT-004: Lazy TTL eviction in InMemoryCache (no background timer)
**Rationale**: A background `setInterval` for cache cleanup adds lifecycle complexity
(must be started/stopped, must not leak on test teardown). For a cache with 1-3 keys and
3s TTL, lazy eviction (check expiry on `get`) is sufficient. The Map never exceeds 5 entries;
memory footprint is negligible.

**Decision**: `get(key)` checks `Date.now() > entry.expiresAt` and returns null + deletes the
entry if expired. No background sweep timer.

**Rejected**: Background setInterval sweep (lifecycle complexity, test leaks). LRU eviction
(unnecessary for a 1-key metrics cache).

---

## Arquitectura

ASCII diagram — cache layer integration:

```
BROWSER CONTEXT (client-side)
+------------------------------------------------------------------+
|                                                                  |
|   VitalsBar.svelte          TopPanel.ts                          |
|   MetricsService.subscribe  MetricsService.subscribe             |
|          |                          |                            |
|          +----------+---------------+                            |
|                     |                                            |
|             +-------v---------+                                  |
|             |  MetricsService  |  (singleton, pub/sub scheduler) |
|             |  start() / stop()|                                  |
|             |  subscribe()     |                                  |
|             |  notify()        |                                  |
|             +-------+---------+                                  |
|                     |  uses                                      |
|             +-------v---------+                                  |
|             |   CachePort<T>  |  <<interface>>                   |
|             |  get / set /    |  Port (Hexagonal)                |
|             |  invalidate     |                                  |
|             +-------+---------+                                  |
|                     |  implements                                |
|             +-------v---------+                                  |
|             | InMemoryCache<T>|  Adapter (default)               |
|             |  Map<key,{value,|                                  |
|             |  expiresAt}>    |                                  |
|             +-------+---------+                                  |
|                     |                                            |
+---------------------|--------------------------------------------+
                       | HTTP fetch every 3000ms
                       |
+----------------------v-------------------------------------------+
|                 NODE.JS SERVER                                   |
|                                                                  |
|   GET /api/system/metrics                                        |
|          |                                                       |
|   +------v----------+                                            |
|   |  vite-fs-plugin  |  (or vite-github-plugin for future)       |
|   |  Computes fresh  |                                           |
|   |  CPU/RAM/disk    |                                           |
|   |  via os module   |                                           |
|   +------+-----------+                                           |
|          |                                                       |
|   +------v----------+                                            |
|   |   DataSource    |  os.loadavg() / os.freemem() / etc.        |
|   +------------------+                                           |
|                                                                  |
+------------------------------------------------------------------+

Legend:
  <<interface>>  = CachePort<T> — the port in Hexagonal Architecture
  Adapter        = InMemoryCache<T> — the default implementation
  singleton      = MetricsService — instantiated once at module load
  DataSource     = Node.js os module (no caching needed server-side for now)
```

---

## Asignacion de Agentes

### Agent: mais_back_one (Diamond — Backend)

**Files to create/modify:**
- CREATE: `webos/src/services/InMemoryCache.ts`
  - Export `CachePort<T>` interface
  - Export `InMemoryCache<T>` class implementing `CachePort<T>`
  - Export `METRICS_CACHE_TTL_MS = 2500` constant
- MODIFY: `webos/src/services/MetricsService.ts`
  - Import `CachePort`, `InMemoryCache`, `METRICS_CACHE_TTL_MS`
  - Add `cache: CachePort<SystemMetrics>` to constructor
  - Replace `this.lastMetrics` storage with `this.cache.set/get`
  - Singleton instantiation: `new MetricsServiceClass(new InMemoryCache())`

**Observable DoD:**
- [ ] `InMemoryCache.ts` exists, compiles with `tsc --noEmit`, zero type errors.
- [ ] `CachePort<T>` interface has exactly 3 methods: `get`, `set`, `invalidate`.
- [ ] `MetricsServiceClass` constructor parameter type is `CachePort<SystemMetrics>`.
- [ ] `MetricsService` public API (`subscribe`, `start`, `stop`, `isOnline`, `current`) signatures unchanged.
- [ ] VitalsBar.svelte and TopPanel.ts compile with zero changes (verify: `grep -n "MetricsService" webos/src/shell/TopPanel.ts` — import line only).

### Agent: mais_qa_one (Diamond — QA)

**Files to create:**
- CREATE: `webos/src/services/__tests__/InMemoryCache.test.ts`
- CREATE: `webos/src/services/__tests__/MetricsService.test.ts`

**Test cases for InMemoryCache:**
- `set + get within TTL` -> returns stored value
- `set + get after TTL expired` -> returns null
- `invalidate after set` -> returns null immediately
- `get on non-existent key` -> returns null
- `set overwrites existing key with new TTL`

**Test cases for MetricsService (inject mock CachePort):**
- `subscribe delivers cached value immediately if cache.get returns non-null`
- `subscribe does not deliver immediately if cache.get returns null`
- `poll sets value in cache via cache.set with METRICS_CACHE_TTL_MS`
- `notify calls all listeners after successful poll`
- `failed poll sets isOnline = false, does not call cache.set`

**Observable DoD:**
- [ ] All 10 test cases exist with at minimum 1 assertion each.
- [ ] No trivial assertions (no `expect(true).toBe(true)` per QA_testing.md TST-TRIV-001).
- [ ] No global fetch mock — MetricsService tests use injected mock CachePort.
- [ ] Test runner reports 0 failures: `npx vitest run src/services/__tests__/`.
- [ ] Coverage on `InMemoryCache.ts`: lines >= 80%, branches >= 70%.

### Agent: mais_front_one (Diamond — Frontend, verification only)

**Files to verify (no changes expected):**
- READ: `webos/src/shell/TopPanel.ts` — confirm `MetricsService.subscribe()` call signature unchanged.
- READ: `webos/src/apps/mais-dashboard/components/VitalsBar.svelte` — confirm no import changes needed.
- RUN: `npx svelte-check --workspace webos/` — zero new errors introduced.

**Observable DoD:**
- [ ] svelte-check passes with zero errors after mais_back_one changes are merged.
- [ ] VitalsBar.svelte `onDestroy` still calls the unsubscribe function returned by `MetricsService.subscribe()` (line 82 pattern preserved).
- [ ] TopPanel.ts `this.unsubMetrics` still stores and calls the unsub ref in `destroy()` (lines 32, 519 pattern preserved).

---

## Riesgos

### R-001: Cluster / multi-process deployment caveat
**Description**: If WebOS server is ever run as a Node.js cluster (multiple worker processes),
`InMemoryCache` is process-local. Cache entries are NOT shared across workers. Each worker
maintains its own Map. Result: N workers = N syscalls to the OS every 3s instead of 1.
**Trigger**: `NODE_CLUSTER_WORKERS > 1` in server config.
**Mitigation**: This is explicitly deferred (DT-003 — server-side cache deferred). When/if
clustering is introduced, add a `RedisCache<T>` adapter implementing `CachePort<T>`. The
Hexagonal Architecture makes this a 1-file swap with zero MetricsService changes.
**Current impact**: None. WebOS runs as a single process (Vite dev server).

### R-002: TTL staleness — formula and edge case
**Description**: TTL = 2500ms. If a subscriber calls `cache.get()` at t=2499ms after `cache.set()`,
it receives valid data. At t=2501ms, it receives null and must wait for the next poll at t=3000ms.
Staleness bound: max staleness = TTL = 2500ms. Effective staleness display window: 2500ms.
**Formula**: `max_stale_display_ms = METRICS_CACHE_TTL_MS = POLL_INTERVAL * 0.833`
**Mitigation**: MetricsService.subscribe() delivers `lastMetrics` immediately on subscribe
(current behaviour preserved). New subscribers never see a null value if a poll has completed.
The 500ms gap (3000ms - 2500ms) means data may briefly be null between a TTL expiry and the
next poll. The existing `metricsOffline` state in VitalsBar.svelte (line 58) already handles
this gracefully (displays "metrics offline" pill).

### R-003: Cold start — no data until first poll completes
**Description**: On MetricsService.start(), the first poll fires immediately (`void this.poll()`
at line 33). Until this completes (~100-500ms network round-trip), `cache.get()` returns null.
`isOnline` is false. Subscribers receive nothing until the first poll.
**Current behaviour**: Already handled. VitalsBar.svelte uses `$state<number | null>(null)` for
`cpuPercent` and `memPercent` (lines 56-57). Null values are not rendered (lines 105, 111 use
`{#if cpuPercent !== null}`). MetricsService.isOnline check on line 79 sets `metricsOffline`.
**Mitigation**: No change needed. Cold start behaviour is already production-correct. The
`InMemoryCache.get()` returning null on cold start is semantically equivalent to the current
`lastMetrics === null` condition.

### R-004: Test isolation — singleton state leakage between test suites
**Description**: `MetricsService` is a module-level singleton. If test suite A calls
`MetricsService.start()` and does not call `MetricsService.stop()`, the interval timer leaks
into test suite B. This is a known pattern risk with module singletons.
**Mitigation**: Unit tests for MetricsService use constructor injection — they instantiate
`new MetricsServiceClass(mockCache)` directly, NOT the module singleton. The singleton is
never touched in unit tests. Integration tests that use the singleton must call
`MetricsService.stop()` in `afterEach`. Add explicit note in test files.
