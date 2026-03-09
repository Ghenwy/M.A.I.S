# Dashboard Performance Solutions
**Date**: 2026-03-09
**Target**: Reduce 8s load time to <2s

## Solution Categories

### Category A: Quick Wins (Low Effort, High Impact)
### Category B: Architectural Changes (Medium Effort, High Impact)
### Category C: Advanced Optimizations (High Effort, Medium Impact)

---

## Category A: Quick Wins (Implement in 1-3 days)

### A1. Add Request Timeout & Error Boundaries
**Effort**: 2 hours
**Impact**: HIGH (prevents hangs)
**Priority**: P0

**Problem**: API calls have no timeout, causing indefinite waits.

**Solution**:
```typescript
// Add timeout to all fetch calls
async function fetchWithTimeout(url: string, ms = 5000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  try {
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw new Error(`Request timeout after ${ms}ms`);
  }
}

// Usage in components
const res = await fetchWithTimeout(`/api/fs/read?path=${encodeURIComponent(path)}`, 3000);
```

**Files to Modify**:
- `/components/AgentObservatory.svelte`
- `/components/MemoryExplorer.svelte`
- `/components/CleanCodePanel.svelte`
- `/components/TelegramPanel.svelte`
- All other components with `fetch()`

**Expected Improvement**: -15% load time (prevents 5s+ hangs)

### A2. Implement Skeleton Screens
**Effort**: 4 hours
**Impact**: HIGH (perceived performance)
**Priority**: P0

**Problem**: Users see blank screen for 8 seconds.

**Solution**:
```svelte
<!-- Add skeleton states -->
{#if loadState === 'loading'}
  <div class="skeleton-grid">
    <div class="skeleton-card"></div>
    <div class="skeleton-card"></div>
    <div class="skeleton-card"></div>
  </div>
{:else if loadState === 'loaded'}
  <div class="actual-content">
    <!-- Real content -->
  </div>
{/if}

<style>
  .skeleton-card {
    background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
    background-size: 200% 100%;
    animation: shimmer 1.5s infinite;
    border-radius: 8px;
    height: 120px;
  }
  @keyframes shimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
</style>
```

**Expected Improvement**: Perceived load time -50% (users see immediate feedback)

### A3. Add Loading State Priorities
**Effort**: 3 hours
**Impact**: MEDIUM (better UX)
**Priority**: P1

**Solution**:
```typescript
// Priority levels for data loading
enum LoadPriority {
  CRITICAL = 'critical',   // VitalsBar, current tab
  HIGH = 'high',           // Overview widgets
  MEDIUM = 'medium',       // Other tabs
  LOW = 'low'              // Background data
}

// Load critical data first, then defer rest
async function loadDashboard() {
  await loadCriticalData(); // Show immediately
  requestIdleCallback(() => loadHighPriorityData());
  requestIdleCallback(() => loadMediumPriorityData());
}
```

**Expected Improvement**: -20% time to first meaningful paint

### A4. Optimize JSON Parsing
**Effort**: 2 hours
**Impact**: MEDIUM (faster processing)
**Priority**: P1

**Problem**: Large JSON files parsed synchronously on main thread.

**Solution**:
```typescript
// Stream JSON parsing for large files
async function parseLargeJson(text: string): Promise<any> {
  const chunks = text.match(/.{1,50000}/g) || []; // 50KB chunks
  let result = {};

  for (const chunk of chunks) {
    // Process in chunks to avoid blocking
    await new Promise(resolve => setTimeout(resolve, 0));
    // Merge partial results
  }

  return result;
}

// Or use Web Worker for parsing
const worker = new Worker('json-parser-worker.js');
worker.postMessage(largeJsonString);
worker.onmessage = (e) => { const parsed = e.data; };
```

**Expected Improvement**: -30% JSON parsing time

### A5. Add Simple In-Memory Cache
**Effort**: 3 hours
**Impact**: MEDIUM (reduce redundant fetches)
**Priority**: P1

**Solution**:
```typescript
// Simple cache layer
class DataCache {
  private cache = new Map<string, { data: any; timestamp: number }>();
  private ttl = 30000; // 30 seconds

  async get(key: string, fetcher: () => Promise<any>): Promise<any> {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.ttl) {
      return cached.data;
    }

    const data = await fetcher();
    this.cache.set(key, { data, timestamp: Date.now() });
    return data;
  }
}

const cache = new DataCache();

// Usage
const data = await cache.get('agent-memory', () => fetchAgentMemory());
```

**Expected Improvement**: -40% repeat view load time

---

## Category B: Architectural Changes (Implement in 1-2 weeks)

### B1. Implement Lazy Component Loading
**Effort**: 2 days
**Impact**: HIGH (4x improvement)
**Priority**: P0

**Problem**: All 20 components loaded on initial mount.

**Solution**:
```typescript
// Use Svelte's dynamic imports
import { onMount } from 'svelte';

const AgentObservatory = $derived.lazy(async () => {
  const mod = await import('./components/AgentObservatory.svelte');
  return mod.default;
});

// Or use SvelteKit-style lazy loading
{#if activePanel === 'overview'}
  <svelte:component this={AgentObservatory} {bus} />
{/if}
```

**Implementation Steps**:
1. Wrap each panel component in dynamic import
2. Load only active panel + adjacent panels
3. Prefetch other panels on idle
4. Show skeleton during load

**Expected Improvement**: -70% initial bundle size, -60% load time

### B2. Implement Code Splitting by Tab
**Effort**: 1 day
**Impact**: HIGH (3x improvement)
**Priority**: P0

**Solution**:
```typescript
// MaisDashboard.svelte
const panelComponents = {
  overview: () => import('./components/overview/OverviewPanel.svelte'),
  memory: () => import('./components/memory/MemoryPanel.svelte'),
  agents: () => import('./components/agents/AgentsPanel.svelte'),
  intelligence: () => import('./components/intelligence/IntelligencePanel.svelte'),
  quality: () => import('./components/quality/QualityPanel.svelte'),
  tools: () => import('./components/tools/ToolsPanel.svelte'),
  github: () => import('./components/github/GithubPanel.svelte'),
};

let currentPanel = $state(panelComponents.overview);

// Load on demand
$effect(async () => {
  const loader = panelComponents[activePanel]();
  currentPanel = await loader;
});
```

**Expected Improvement**: -75% initial JavaScript, -65% TTI

### B3. Implement Progressive Data Loading
**Effort**: 2 days
**Impact**: HIGH (2.5x improvement)
**Priority**: P0

**Solution**:
```typescript
// Load data in stages
async function loadProgressively() {
  // Stage 1: Critical (show immediately)
  const vitals = await loadVitals();
  updateUI('vitals', vitals);

  // Stage 2: Important (show next frame)
  await nextFrame();
  const overview = await loadOverviewData();
  updateUI('overview', overview);

  // Stage 3: Nice-to-have (load on idle)
  requestIdleCallback(async () => {
    const details = await loadDetailedData();
    updateUI('details', details);
  });

  // Stage 4: Background (load when free)
  setTimeout(async () => {
    const analytics = await loadAnalyticsData();
    updateUI('analytics', analytics);
  }, 2000);
}

function nextFrame() {
  return new Promise(resolve => requestAnimationFrame(resolve));
}
```

**Expected Improvement**: -55% time to first meaningful paint

### B4. Implement Service Worker Caching
**Effort**: 3 days
**Impact**: HIGH (instant repeat loads)
**Priority**: P1

**Solution**:
```typescript
// sw.js (Service Worker)
const CACHE_NAME = 'mais-dashboard-v1';

const urlsToCache = [
  '/api/fs/read?path=agentMemory.json',
  '/api/fs/read?path=frameworkMemory.json',
  '/api/fs/read?path=maisMemory.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      // Cache hit - return response
      if (response) {
        return response;
      }
      // Clone request and fetch
      return fetch(event.request).then((response) => {
        // Cache new responses
        if (response.status === 200) {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      });
    })
  );
});
```

**Expected Improvement**: -90% repeat view load time

### B5. Implement Virtual Scrolling for Large Lists
**Effort**: 1 day
**Impact**: MEDIUM (better rendering performance)
**Priority**: P1

**Problem**: 50+ agent entries rendered simultaneously.

**Solution**:
```svelte
<!-- Use svelte-virtual-list or similar -->
<script>
  import { VirtualList } from 'svelte-virtual-list';

  // Only render visible items
  const visibleItems = [/* all items */];
</script>

<VirtualList items={visibleItems} let:item>
  <AgentCard {item} />
</VirtualList>
```

**Expected Improvement**: -80% render time for large lists, smooth scrolling

---

## Category C: Advanced Optimizations (Implement in 2-4 weeks)

### C1. Implement Web Workers for Data Processing
**Effort**: 3 days
**Impact**: MEDIUM (non-blocking UI)
**Priority**: P2

**Solution**:
```typescript
// data-worker.ts
self.addEventListener('message', (e) => {
  const { type, data } = e.data;

  if (type === 'parse-json') {
    // Heavy parsing in worker
    const result = JSON.parse(data);
    self.postMessage({ type: 'parse-complete', result });
  }

  if (type === 'sort-entries') {
    // Heavy sorting in worker
    const result = data.sort((a, b) => /* complex comparison */);
    self.postMessage({ type: 'sort-complete', result });
  }
});

// Main thread
const worker = new Worker('data-worker.ts');
worker.postMessage({ type: 'parse-json', data: largeJsonString });
worker.onmessage = (e) => {
  if (e.data.type === 'parse-complete') {
    updateUI(e.data.result);
  }
};
```

**Expected Improvement**: -40% main thread blocking time

### C2. Implement IndexedDB for Offline Storage
**Effort**: 4 days
**Impact**: MEDIUM (offline support + fast loads)
**Priority**: P2

**Solution**:
```typescript
// Store frequently accessed data locally
class DashboardDB {
  private db: IDBDatabase;

  async init() {
    this.db = await openDB('mais-dashboard', 1, {
      stores: {
        agentMemory: { keyPath: 'id' },
        metrics: { keyPath: 'timestamp' },
        cache: { keyPath: 'url' },
      },
    });
  }

  async getAgentMemory(): Promise<any> {
    // Try IndexedDB first
    const cached = await this.db.get('agentMemory', 'latest');
    if (cached && Date.now() - cached.timestamp < 60000) {
      return cached.data;
    }

    // Fetch from server
    const fresh = await fetchAgentMemory();
    await this.db.put('agentMemory', { id: 'latest', data: fresh, timestamp: Date.now() });
    return fresh;
  }
}
```

**Expected Improvement**: -95% offline load time, instant online loads

### C3. Implement Server-Side Rendering (SSR)
**Effort**: 1 week
**Impact**: MEDIUM (better first paint)
**Priority**: P2

**Solution**:
```typescript
// Pre-render critical data on server
export async function load({ fetch }) {
  const [vitals, overview] = await Promise.all([
    fetch('/api/system/metrics').then(r => r.json()),
    fetch('/api/overview').then(r => r.json()),
  ]);

  return {
    props: { vitals, overview },
  };
}
```

**Expected Improvement**: -60% first contentful paint

### C4. Implement GraphQL for Data Batching
**Effort**: 1 week
**Impact**: MEDIUM (reduce round trips)
**Priority**: P3

**Solution**:
```graphql
# Single query for multiple data sources
query DashboardData {
  agentMemory {
    entries(limit: 50) {
      id
      agent
      scope
      timestamp
    }
  }
  metrics {
    cpu
    memory
  }
  cascadeTree {
    tiers {
      key
      label
      entries
    }
  }
}
```

**Expected Improvement**: -70% API calls, -40% network latency

### C5. Implement Real-Time Optimizations
**Effort**: 3 days
**Impact**: LOW (incremental improvement)
**Priority**: P3

**Solution**:
```typescript
// Optimize SSE connection
class OptimizedEventSource {
  private eventSource: EventSource;
  private buffer: any[] = [];
  private flushTimer: ReturnType<typeof setInterval>;

  constructor(url: string) {
    this.eventSource = new EventSource(url);

    // Buffer events and flush in batches
    this.eventSource.onmessage = (e) => {
      this.buffer.push(JSON.parse(e.data));

      if (this.buffer.length >= 10) {
        this.flush();
      }
    };

    this.flushTimer = setInterval(() => this.flush(), 1000);
  }

  flush() {
    if (this.buffer.length > 0) {
      this.processBatch(this.buffer);
      this.buffer = [];
    }
  }

  processBatch(events: any[]) {
    // Process all events at once
    // Single UI update instead of 50 individual updates
  }
}
```

**Expected Improvement**: -60% UI updates during high activity

---

## Implementation Priority Matrix

| Solution | Effort | Impact | Priority | Timeline |
|----------|--------|--------|----------|----------|
| A1. Request Timeouts | 2h | HIGH | P0 | Day 1 |
| A2. Skeleton Screens | 4h | HIGH | P0 | Day 1 |
| B1. Lazy Components | 2d | HIGH | P0 | Week 1 |
| B2. Code Splitting | 1d | HIGH | P0 | Week 1 |
| B3. Progressive Loading | 2d | HIGH | P0 | Week 1 |
| A4. JSON Optimization | 2h | MEDIUM | P1 | Day 2 |
| A5. Memory Cache | 3h | MEDIUM | P1 | Day 2 |
| B4. Service Worker | 3d | HIGH | P1 | Week 2 |
| B5. Virtual Scrolling | 1d | MEDIUM | P1 | Week 2 |
| C1. Web Workers | 3d | MEDIUM | P2 | Week 3 |
| C2. IndexedDB | 4d | MEDIUM | P2 | Week 3-4 |
| C3. SSR | 1w | MEDIUM | P2 | Week 4 |
| C4. GraphQL | 1w | MEDIUM | P3 | Week 5 |
| C5. SSE Optimization | 3d | LOW | P3 | Week 5 |

## Expected Cumulative Improvement

| Phase | Solutions | Load Time | Improvement |
|-------|-----------|-----------|-------------|
| Current | - | 8,000ms | - |
| After Quick Wins | A1-A5 | 4,500ms | -44% |
| After Arch Changes | + B1-B5 | 1,500ms | -81% |
| After Advanced | + C1-C5 | 800ms | -90% |

**Target**: <2,000ms (75% reduction from current)
**Stretch**: <1,000ms (87.5% reduction from current)
