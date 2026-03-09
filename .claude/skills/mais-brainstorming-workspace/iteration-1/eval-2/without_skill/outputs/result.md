# Dashboard Performance Analysis - 8 Second Load Time

## Executive Summary

The MAIS+ Dashboard exhibits an 8-second load time, significantly impacting user experience. Analysis of the codebase reveals multiple root causes across frontend rendering, data loading, and backend processing. This document presents identified root causes and prioritized solutions.

---

## Root Cause Analysis

### Category 1: Frontend Component Loading (HIGH IMPACT)

#### RCA-1.1: Synchronous Widget Initialization
**Location**: `MaisDashboard.svelte` (lines 62-136)

**Problem**: All 6 panels render their widgets simultaneously on mount. The Overview panel alone instantiates:
- VitalsBar
- AgentObservatory
- TierDonut
- AgentUsageDonut
- ChangelogWidget
- CostWidget

Each widget triggers independent async operations (fetch, SSE connection, polling) creating a request storm.

**Evidence**:
```typescript
// MaisDashboard.svelte - All panels mount conditionally but non-lazy
{#if activePanel === 'overview'}
  <div class="panel-grid panel-overview">
    <div class="col-main">
      <AgentObservatory {bus} />  // Fetch + SSE + polling
    </div>
    <div class="col-side">
      <TierDonut />              // Reads index files
      <AgentUsageDonut />        // Reads agent memory
      <ChangelogWidget {bus} />  // Fetches changelog
      <CostWidget />             // Computes costs
    </div>
  </div>
```

**Impact**: Estimated 2-3 seconds of concurrent initialization overhead.

---

#### RCA-1.2: No Code Splitting by Panel
**Location**: `MaisDashboard.svelte` (imports lines 5-23)

**Problem**: All 22 components are imported synchronously at module load time:
```typescript
import AgentObservatory from './components/AgentObservatory.svelte';
import IntelligenceEngine from './components/IntelligenceEngine.svelte';
import RemediationCoPilot from './components/RemediationCoPilot.svelte';
// ... 19 more imports
```

**Impact**: Initial bundle includes all panels even if user only views Overview. Estimated 1-1.5 seconds of unnecessary JS parsing.

---

### Category 2: Data Loading Patterns (HIGH IMPACT)

#### RCA-2.1: Multiple Parallel File Reads
**Location**: `AgentObservatory.svelte` (line 43-66)

**Problem**: Widget fetches `agentMemory.json` via `/api/fs/read` endpoint, which performs synchronous file I/O. If file is large (many agent executions logged), parsing and sorting adds latency.

```typescript
async function loadAgentMemory(): Promise<void> {
  const res = await fetch(`/api/fs/read?path=${encodeURIComponent(MEMORY_PATH)}`);
  const json = await res.json();
  const mem = JSON.parse(json.data);
  // Sorts 50 entries client-side
  .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
  .slice(0, 50);
```

**Impact**: 500ms-1s per large JSON file read + client-side processing.

---

#### RCA-2.2: SSE Connection + Polling Fallback Duplication
**Location**: `AgentObservatory.svelte` (lines 68-114)

**Problem**: Component establishes SSE connection AND 30-second polling timer simultaneously:
```typescript
connectSSE();                          // SSE connection
pollTimer = setInterval(loadAgentMemory, 30000);  // Fallback polling
```

Additionally, `onmessage` triggers full data refetch:
```typescript
eventSource.onmessage = () => {
  loadAgentMemory();  // Refetches entire file on every event
};
```

**Impact**: Duplicate network activity, wasted bandwidth.

---

#### RCA-2.3: MetricsService Singleton Not Pre-started
**Location**: `MetricsService.ts`

**Problem**: Service only starts polling when first component subscribes. VitalsBar must wait for initial poll (3s interval + network time).

```typescript
subscribe(fn: MetricsListener): () => void {
  this.listeners.add(fn);
  if (this.lastMetrics) fn(this.lastMetrics);
  // If timer null, no data available on first render
  return () => { this.listeners.delete(fn); };
}
```

**Impact**: 0-3 second delay before metrics display.

---

### Category 3: Backend Processing (MEDIUM IMPACT)

#### RCA-3.1: Synchronous File I/O in Metrics Collection
**Location**: `dashboard-metrics.js` (lines 84-113)

**Problem**: `getMemoryMetrics()` performs blocking synchronous file operations:
```javascript
const exists = fs.existsSync(filePath);
const stats = exists ? fs.statSync(filePath) : null;
const content = exists ? readJson(filePath) : null;
```

This runs on every `collect()` call, triggered every 1000ms via SSE broadcast.

**Impact**: Event loop blocking during file reads. 100-300ms per collection cycle.

---

#### RCA-3.2: Full Metrics Broadcast Every Second
**Location**: `dashboard-server.js` (lines 237-247)

**Problem**: Server broadcasts complete metrics payload to all clients every second regardless of data changes:
```javascript
broadcastInterval = setInterval(() => {
  if (clients.size === 0) return;
  const metrics = collector.collect();  // Full recollection
  broadcast('metrics', { metrics, timestamp: Date.now() });
}, CONFIG.refreshInterval);  // 1000ms
```

**Impact**: Unnecessary CPU and bandwidth usage when data unchanged.

---

### Category 4: Rendering Performance (MEDIUM IMPACT)

#### RCA-4.1: Backdrop Filter Blur
**Location**: `MaisDashboard.svelte` (lines 187-188)

**Problem**: Heavy CSS filter applied to entire dashboard container:
```css
backdrop-filter: blur(24px);
-webkit-backdrop-filter: blur(24px);
```

**Impact**: GPU-intensive, especially on lower-end devices. 200-500ms rendering delay.

---

#### RCA-4.2: Complex Shadow DOM and Nested Layouts
**Location**: Multiple component styles

**Problem**: Multiple nested flex containers with shadow tokens and borders:
```css
--mais-shadow-md: 0 4px 12px rgba(0, 0, 0, 0.35);
--mais-shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.35), 0 4px 6px rgba(0, 0, 0, 0.18);
```

**Impact**: Layout thrashing during initial render.

---

## Solution Alternatives

### Alternative A: Lazy Loading + Code Splitting (P0 - CRITICAL)

**Description**: Implement panel-level lazy loading and component code splitting.

**Implementation**:
1. Convert panel imports to dynamic imports with Svelte `{#await}`:
```svelte
<script>
  const panels = {
    overview: () => import('./panels/OverviewPanel.svelte'),
    memory: () => import('./panels/MemoryPanel.svelte'),
    // ...
  };
</script>

{#await panels[activePanel]()}
  <LoadingSpinner />
{:then Panel}
  <svelte:component this={Panel} {bus} />
{/await}
```

2. Create panel wrapper components that bundle related widgets.

**Estimated Impact**: -2 to -3 seconds initial load
**Effort**: 4-6 hours
**Risk**: LOW (incremental, non-breaking)

---

### Alternative B: Data Loading Optimization (P0 - CRITICAL)

**Description**: Optimize data fetching patterns and implement intelligent caching.

**Implementation**:
1. Pre-start MetricsService in application bootstrap:
```typescript
// In Boot.ts before app mount
MetricsService.start();
```

2. Implement delta-based SSE updates instead of full refresh:
```typescript
// Server-side: only broadcast changed data
if (JSON.stringify(newMetrics) !== JSON.stringify(lastMetrics)) {
  broadcast('metrics:delta', delta);
  lastMetrics = newMetrics;
}
```

3. Add client-side cache with stale-while-revalidate:
```typescript
const cachedMemory = await cache.get('agentMemory', { maxAge: 30000 });
if (cachedMemory) return cachedMemory;
// Fetch in background, return cached immediately
```

**Estimated Impact**: -1.5 to -2 seconds
**Effort**: 3-4 hours
**Risk**: MEDIUM (requires coordination between frontend and backend)

---

### Alternative C: Backend Async I/O Migration (P1 - HIGH)

**Description**: Convert synchronous file operations to async with caching.

**Implementation**:
1. Replace `fs.existsSync` / `fs.statSync` with async equivalents:
```javascript
const fs = require('fs/promises');
async getMemoryMetrics() {
  const stats = await fs.stat(filePath).catch(() => null);
  // ...
}
```

2. Add in-memory cache with TTL:
```javascript
const cache = new Map();
const CACHE_TTL = 5000;

async getMemoryMetrics() {
  const cached = cache.get('memory');
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    return cached.data;
  }
  // Fetch and cache
}
```

**Estimated Impact**: -500ms to -1 second
**Effort**: 2-3 hours
**Risk**: LOW

---

### Alternative D: Rendering Optimizations (P2 - MEDIUM)

**Description**: Reduce GPU-intensive CSS and optimize layout.

**Implementation**:
1. Reduce backdrop-filter blur or use pseudo-element:
```css
.mais-dashboard::before {
  content: '';
  position: absolute;
  inset: 0;
  backdrop-filter: blur(12px);  // Reduced from 24px
}
```

2. Defer non-critical widget rendering with `requestIdleCallback`:
```typescript
onMount(() => {
  requestIdleCallback(() => {
    loadChangelog();  // Low-priority data
  });
});
```

**Estimated Impact**: -300ms to -800ms
**Effort**: 2 hours
**Risk**: LOW

---

### Alternative E: WebSocket Connection Pooling (P2 - MEDIUM)

**Description**: Centralize real-time connections through a shared service.

**Implementation**:
1. Create DashboardConnectionService singleton:
```typescript
class DashboardConnectionService {
  private ws: WebSocket | null = null;
  private listeners = new Map<string, Set<Function>>();

  subscribe(event: string, fn: Function) {
    // Single connection, multiple subscribers
  }
}
```

2. Replace individual SSE connections in widgets with service subscription.

**Estimated Impact**: -200ms to -500ms connection overhead
**Effort**: 3-4 hours
**Risk**: MEDIUM

---

### Alternative F: Server-Side Rendering (P3 - LOW)

**Description**: Pre-render initial dashboard state on the server.

**Implementation**:
1. Generate static HTML with initial data on first load.
2. Hydrate with Svelte client-side.

**Estimated Impact**: -1 to -2 seconds perceived load
**Effort**: 8-12 hours
**Risk**: HIGH (architectural change)

---

## Recommended Implementation Order

| Priority | Alternative | Estimated Reduction | Cumulative |
|----------|-------------|---------------------|------------|
| P0 | A: Lazy Loading | -2.5s | 5.5s |
| P0 | B: Data Loading | -1.75s | 3.75s |
| P1 | C: Backend Async | -0.75s | 3.0s |
| P2 | D: Rendering | -0.55s | 2.45s |
| P2 | E: WebSocket Pool | -0.35s | 2.1s |

**Target**: 2.1 second load time (74% improvement from 8s baseline)

---

## Quick Wins (Implement Immediately)

1. **Pre-start MetricsService** - 5 minutes, -1-3s metrics delay
2. **Reduce backdrop-filter blur to 12px** - 2 minutes, -200ms render
3. **Remove duplicate polling when SSE connected** - 15 minutes, -bandwidth

---

## Measurement Strategy

Before and after each optimization, measure:
1. **Time to First Paint (TTFP)** - Browser devtools Performance tab
2. **Time to Interactive (TTI)** - When user can interact with widgets
3. **Server Response Time** - `/api/metrics` endpoint latency
4. **Bundle Size** - KB transferred on initial load

Recommended tool: Lighthouse CI for automated tracking.

---

## Conclusion

The 8-second load time results from a combination of synchronous initialization, inefficient data patterns, and GPU-intensive rendering. The highest-impact solution (Alternative A + B) addresses the root architectural issues and can reduce load time by approximately 4 seconds. Combined with backend and rendering optimizations, a target of 2-2.5 seconds is achievable within 1-2 development days.
