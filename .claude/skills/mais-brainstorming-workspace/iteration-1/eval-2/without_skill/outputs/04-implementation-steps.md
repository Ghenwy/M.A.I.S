# Implementation Steps
**Date**: 2026-03-09
**Target**: Reduce dashboard load time from 8s to <2s

## Phase 1: Quick Wins (Days 1-2)
**Goal**: 44% reduction (8s → 4.5s)

### Step 1.1: Add Request Timeouts (2 hours)
**File**: Create `/webos/src/services/FetchTimeoutService.ts`

```typescript
// FetchTimeoutService.ts
export interface FetchOptions extends RequestInit {
  timeout?: number;
}

export async function fetchWithTimeout(
  url: string,
  options: FetchOptions = {}
): Promise<Response> {
  const { timeout = 5000, ...fetchOptions } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Request timeout after ${timeout}ms: ${url}`);
    }
    throw error;
  }
}

export async function fetchJsonWithTimeout<T>(
  url: string,
  options: FetchOptions = {}
): Promise<T> {
  const response = await fetchWithTimeout(url, options);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  return response.json() as Promise<T>;
}
```

**Update Files** (12 components):
```bash
# In each component, replace fetch() with fetchWithTimeout()
# Components to update:
- webos/src/apps/mais-dashboard/components/AgentObservatory.svelte
- webos/src/apps/mais-dashboard/components/MemoryExplorer.svelte
- webos/src/apps/mais-dashboard/components/CleanCodePanel.svelte
- webos/src/apps/mais-dashboard/components/TelegramPanel.svelte
- webos/src/apps/mais-dashboard/components/AgentHeatmap.svelte
- webos/src/apps/mais-dashboard/components/CascadeTree.svelte
- webos/src/apps/mais-dashboard/components/RemediationCoPilot.svelte
- webos/src/apps/mais-dashboard/components/SessionIntelligence.svelte
- webos/src/apps/mais-dashboard/components/GithubPanel.svelte
- webos/src/apps/mais-dashboard/components/VitalsBar.svelte
- webos/src/apps/mais-dashboard/components/IntelligenceEngine.svelte
- webos/src/apps/mais-dashboard/components/UsageEconomics.svelte
```

**Verification**:
```bash
# Test timeout behavior
node -e "
fetch('http://localhost:3333/api/slow-endpoint')
  .then(r => console.log('OK'))
  .catch(e => console.log('TIMEOUT:', e.message))
"
```

---

### Step 1.2: Add Skeleton Screens (4 hours)
**File**: Create `/webos/src/apps/mais-dashboard/components/Skeleton.svelte`

```svelte
<!-- Skeleton.svelte -->
<script lang="ts">
  interface Props {
    type?: 'card' | 'list' | 'chart' | 'widget';
    count?: number;
    height?: string;
  }

  const { type = 'card', count = 1, height = '120px' }: Props = $props();
</script>

<div class="skeleton-container" aria-hidden="true" aria-busy="true">
  {#each Array(count) as _}
    <div class="skeleton-item skeleton-{type}" style="height: {height}">
      <div class="skeleton-shimmer"></div>
    </div>
  {/each}
</div>

<style>
  .skeleton-container {
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-3);
    pointer-events: none;
  }

  .skeleton-item {
    background: var(--db-border-sub);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
    position: relative;
  }

  .skeleton-card {
    width: 100%;
  }

  .skeleton-list {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    padding: var(--mais-space-3);
  }

  .skeleton-chart {
    height: 200px;
  }

  .skeleton-widget {
    width: 100%;
    height: 150px;
  }

  .skeleton-shimmer {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(
      90deg,
      transparent 0%,
      rgba(255, 255, 255, 0.05) 20%,
      rgba(255, 255, 255, 0.1) 60%,
      transparent 100%
    );
    background-size: 200% 100%;
    animation: shimmer 1.5s infinite;
  }

  @keyframes shimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    .skeleton-shimmer {
      animation: none;
      background: rgba(255, 255, 255, 0.05);
    }
  }
</style>
```

**Update Components** (6 priority components):
```svelte
<!-- Add to each component -->
<script>
  import Skeleton from './Skeleton.svelte';
  let loadState = $state('loading');
</script>

{#if loadState === 'loading'}
  <Skeleton type="card" count={3} />
{:else if loadState === 'loaded'}
  <!-- existing content -->
{/if}
```

**Verification**:
```bash
# Open dashboard, verify skeletons appear immediately
# Measure time to skeleton vs time to content
```

---

### Step 1.3: Optimize JSON Parsing (2 hours)
**File**: Create `/webos/src/services/JsonParser.ts`

```typescript
// JsonParser.ts
export async function parseJsonStreaming<T>(
  jsonString: string,
  chunkSize = 50000
): Promise<T> {
  const chunks = jsonString.match(new RegExp(`.{1,${chunkSize}}`, 'g')) || [];

  if (chunks.length <= 1) {
    return JSON.parse(jsonString) as T;
  }

  let result = '';
  for (const chunk of chunks) {
    result += chunk;
    // Yield to main thread
    await new Promise(resolve => setTimeout(resolve, 0));
  }

  return JSON.parse(result) as T;
}

export function parseJsonSync<T>(jsonString: string): T {
  return JSON.parse(jsonString) as T;
}

// Worker-based parsing for large files
export async function parseJsonInWorker<T>(
  jsonString: string,
  threshold = 1024 * 100 // 100KB
): Promise<T> {
  if (jsonString.length < threshold) {
    return parseJsonSync(jsonString);
  }

  return new Promise((resolve, reject) => {
    const worker = new Worker(
      URL.createObjectURL(
        new Blob([
          `
            self.onmessage = (e) => {
              try {
                const result = JSON.parse(e.data);
                self.postMessage({ success: true, result });
              } catch (error) {
                self.postMessage({ success: false, error: error.message });
              }
            };
          `
        ], { type: 'application/javascript' })
      )
    );

    worker.onmessage = (e) => {
      if (e.data.success) {
        resolve(e.data.result as T);
      } else {
        reject(new Error(e.data.error));
      }
      worker.terminate();
    };

    worker.onerror = (error) => {
      reject(error);
      worker.terminate();
    };

    worker.postMessage(jsonString);
  });
}
```

**Update Components**:
```typescript
// In components that parse large JSON
import { parseJsonInWorker } from '../../../services/JsonParser';

// Replace JSON.parse()
const parsed = await parseJsonInWorker<AgentMemoryJSON>(json.data);
```

**Verification**:
```bash
# Test with large JSON file (1MB+)
# Measure main thread blocking time
```

---

### Step 1.4: Add Simple Memory Cache (3 hours)
**File**: Create `/webos/src/services/DataCache.ts`

```typescript
// DataCache.ts
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  etag?: string;
}

export class DataCache {
  private cache = new Map<string, CacheEntry<unknown>>();
  private defaultTTL = 30000; // 30 seconds

  async get<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl = this.defaultTTL
  ): Promise<T> {
    const cached = this.cache.get(key);

    if (cached && Date.now() - cached.timestamp < ttl) {
      return cached.data as T;
    }

    const data = await fetcher();
    this.set(key, data);
    return data;
  }

  set<T>(key: string, data: T, ttl = this.defaultTTL): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    });

    // Auto-expire after TTL
    setTimeout(() => {
      this.cache.delete(key);
    }, ttl);
  }

  has(key: string): boolean {
    const cached = this.cache.get(key);
    if (!cached) return false;

    const age = Date.now() - cached.timestamp;
    return age < this.defaultTTL;
  }

  clear(): void {
    this.cache.clear();
  }

  clearPattern(pattern: RegExp): void {
    for (const key of this.cache.keys()) {
      if (pattern.test(key)) {
        this.cache.delete(key);
      }
    }
  }

  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }
}

// Singleton instance
export const dashboardCache = new DataCache();
```

**Update Components**:
```typescript
// In data-loading components
import { dashboardCache } from '../../../services/DataCache';

// Wrap fetch calls
const data = await dashboardCache.get(
  'agent-memory',
  () => fetchAgentMemory(),
  30000 // 30 second TTL
);
```

**Verification**:
```bash
# Load dashboard twice
# Second load should be instant
# Check cache stats in console
```

---

## Phase 2: Architectural Changes (Days 3-10)
**Goal**: 81% reduction (8s → 1.5s)

### Step 2.1: Implement Lazy Component Loading (2 days)
**File**: Update `/webos/src/apps/mais-dashboard/MaisDashboard.svelte`

```typescript
// Before (eager imports)
import AgentObservatory from './components/AgentObservatory.svelte';
import MemoryExplorer from './components/MemoryExplorer.svelte';
// ... 18 more imports

// After (lazy imports)
const componentLoaders = {
  overview: {
    main: () => import('./components/AgentObservatory.svelte'),
    side: [
      () => import('./widgets/TierDonut.svelte'),
      () => import('./widgets/AgentUsageDonut.svelte'),
      () => import('./widgets/ChangelogWidget.svelte'),
      () => import('./widgets/CostWidget.svelte'),
    ],
  },
  memory: {
    main: () => import('./components/MemoryExplorer.svelte'),
    secondary: [
      () => import('./components/CascadeTree.svelte'),
      () => import('./components/UsageEconomics.svelte'),
    ],
  },
  // ... other tabs
};

// Load on demand
let activeComponents = $state<{
  main: any | null;
  side: any[];
}>({ main: null, side: [] });

$effect(async () => {
  const loaders = componentLoaders[activePanel];
  if (!loaders) return;

  // Load main component
  const mainModule = await loaders.main();
  activeComponents.main = mainModule.default;

  // Load side components in parallel
  if (loaders.side) {
    const sideModules = await Promise.all(
      loaders.side.map(l => l().then(m => m.default))
    );
    activeComponents.side = sideModules;
  }
});
```

**Update Template**:
```svelte
{#if activeComponents.main}
  <svelte:component this={activeComponents.main} {bus} />
{/if}

{#each activeComponents.side as SideComp}
  <svelte:component this={SideComp} {bus} />
{/each}
```

**Verification**:
```bash
# Check Network tab in DevTools
# Verify only active tab components load
# Measure bundle size reduction
```

---

### Step 2.2: Implement Code Splitting by Tab (1 day)
**File**: Update `/webos/vite.config.ts`

```typescript
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Dashboard overview tab
          if (id.includes('/mais-dashboard/components/AgentObservatory')) {
            return 'dashboard-overview';
          }
          if (id.includes('/mais-dashboard/widgets/TierDonut') ||
              id.includes('/mais-dashboard/widgets/AgentUsageDonut') ||
              id.includes('/mais-dashboard/widgets/ChangelogWidget') ||
              id.includes('/mais-dashboard/widgets/CostWidget')) {
            return 'dashboard-overview-widgets';
          }

          // Dashboard memory tab
          if (id.includes('/mais-dashboard/components/MemoryExplorer') ||
              id.includes('/mais-dashboard/components/CascadeTree') ||
              id.includes('/mais-dashboard/components/UsageEconomics')) {
            return 'dashboard-memory';
          }

          // Dashboard agents tab
          if (id.includes('/mais-dashboard/components/AgentHeatmap') ||
              id.includes('/mais-dashboard/components/TimelineGantt')) {
            return 'dashboard-agents';
          }

          // Dashboard intelligence tab
          if (id.includes('/mais-dashboard/components/IntelligenceEngine') ||
              id.includes('/mais-dashboard/components/RemediationCoPilot') ||
              id.includes('/mais-dashboard/components/SessionIntelligence')) {
            return 'dashboard-intelligence';
          }

          // Dashboard quality tab
          if (id.includes('/mais-dashboard/components/CleanCodePanel')) {
            return 'dashboard-quality';
          }

          // Dashboard tools tab
          if (id.includes('/mais-dashboard/components/TerminalOverlay') ||
              id.includes('/mais-dashboard/components/TelegramPanel')) {
            return 'dashboard-tools';
          }

          // Dashboard github tab
          if (id.includes('/mais-dashboard/components/GithubPanel')) {
            return 'dashboard-github';
          }

          // Vendor chunks
          if (id.includes('node_modules')) {
            return 'vendor';
          }
        },
      },
    },
  },
});
```

**Verification**:
```bash
# Build and check dist/ folder
# Verify separate chunks created
# Measure initial bundle size
npm run build
du -sh dist/assets/*.js
```

---

### Step 2.3: Implement Progressive Data Loading (2 days)
**File**: Create `/webos/src/services/ProgressiveLoader.ts`

```typescript
// ProgressiveLoader.ts
type LoadStage = 'critical' | 'important' | 'nice-to-have' | 'background';

interface LoadTask {
  stage: LoadStage;
  loader: () => Promise<unknown>;
  onUpdate: (data: unknown) => void;
  priority: number;
}

export class ProgressiveLoader {
  private queue: LoadTask[] = [];
  private loadedStages = new Set<LoadStage>();

  add(task: LoadTask): void {
    this.queue.push(task);
    this.queue.sort((a, b) => b.priority - a.priority);
  }

  async loadAll(): Promise<void> {
    // Stage 1: Critical (show immediately)
    await this.loadStage('critical');

    // Stage 2: Important (next frame)
    await this.nextFrame();
    await this.loadStage('important');

    // Stage 3: Nice-to-have (on idle)
    if (typeof requestIdleCallback !== 'undefined') {
      requestIdleCallback(() => this.loadStage('nice-to-have'));
    } else {
      setTimeout(() => this.loadStage('nice-to-have'), 100);
    }

    // Stage 4: Background (delayed)
    setTimeout(() => this.loadStage('background'), 2000);
  }

  private async loadStage(stage: LoadStage): Promise<void> {
    if (this.loadedStages.has(stage)) return;

    const tasks = this.queue.filter(t => t.stage === stage);
    await Promise.all(
      tasks.map(async (task) => {
        try {
          const data = await task.loader();
          task.onUpdate(data);
        } catch (error) {
          console.error(`Failed to load ${stage} task:`, error);
        }
      })
    );

    this.loadedStages.add(stage);
  }

  private nextFrame(): Promise<void> {
    return new Promise(resolve => requestAnimationFrame(resolve));
  }
}

// Singleton
export const progressiveLoader = new ProgressiveLoader();
```

**Update Components**:
```typescript
// In MaisDashboard.svelte
import { progressiveLoader } from '../../services/ProgressiveLoader';

onMount(() => {
  // Register load tasks
  progressiveLoader.add({
    stage: 'critical',
    priority: 100,
    loader: () => fetch('/api/system/vitals').then(r => r.json()),
    onUpdate: (data) => { vitals = data; },
  });

  progressiveLoader.add({
    stage: 'important',
    priority: 90,
    loader: () => fetchAgentMemory(),
    onUpdate: (data) => { agentData = data; },
  });

  progressiveLoader.add({
    stage: 'nice-to-have',
    priority: 50,
    loader: () => fetchFrameworkMemory(),
    onUpdate: (data) => { frameworkData = data; },
  });

  progressiveLoader.loadAll();
});
```

**Verification**:
```bash
# Measure time to each stage
# Verify progressive rendering
# Check console for stage logs
```

---

### Step 2.4: Implement Service Worker Caching (3 days)
**File**: Create `/webos/public/sw-dashboard.js`

```javascript
// sw-dashboard.js
const CACHE_VERSION = 'v1';
const CACHE_NAME = `mais-dashboard-${CACHE_VERSION};

const STATIC_CACHE_URLS = [
  '/api/fs/read?path=agentMemory.json',
  '/api/fs/read?path=frameworkMemory.json',
  '/api/fs/read?path=maisMemory.json',
];

const DYNAMIC_CACHE_PATTERN = /\/api\/fs\/read\?path=/;

self.addEventListener('install', (event) => {
  console.log('[SW] Install');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching static URLs');
      return cache.addAll(STATIC_CACHE_URLS.map(url => new Request(url)));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('[SW] Activate');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter(name => name.startsWith('mais-dashboard-') && name !== CACHE_NAME)
          .map(name => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only cache API calls
  if (!DYNAMIC_CACHE_PATTERN.test(url.pathname)) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      // Return cached version immediately (network first for fresh data)
      const fetchPromise = fetch(request).then((response) => {
        // Cache successful responses
        if (response.status === 200) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseClone);
          });
        }
        return response;
      });

      // Return cached immediately, update in background
      return cached || fetchPromise;
    })
  );
});
```

**Register Service Worker**:
```typescript
// In main app entry
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw-dashboard.js')
    .then(reg => console.log('[SW] Registered'))
    .catch(err => console.error('[SW] Failed', err));
}
```

**Verification**:
```bash
# Check Service Worker is registered
# Load dashboard, check Cache API
# Verify offline functionality
```

---

### Step 2.5: Implement Virtual Scrolling (1 day)
**File**: Install and configure virtual scrolling

```bash
npm install svelte-virtual-list
```

**Update Components** (AgentObservatory, MemoryExplorer):
```svelte
<script>
  import { VirtualList } from 'svelte-virtual-list';

  // Instead of rendering all entries
  let entries = $state<AgentEntry[]>([]); // Can be 1000+

  // Virtual list handles rendering only visible
</script>

<VirtualList
  items={entries}
  let:item
  itemHeight={80}
  viewportHeight={400}
>
  <div class="agent-entry">
    <!-- Render single item -->
  </div>
</VirtualList>
```

**Verification**:
```bash
# Load dashboard with 100+ entries
# Verify smooth scrolling
# Check render performance in Profiler
```

---

## Phase 3: Advanced Optimizations (Days 11-30)
**Goal**: 90% reduction (8s → 0.8s)

### Step 3.1: Implement Web Workers (3 days)
**File**: Create `/webos/src/workers/data-processor.worker.ts`

```typescript
// data-processor.worker.ts
self.addEventListener('message', (e) => {
  const { type, data } = e.data;

  switch (type) {
    case 'parse-json':
      try {
        const result = JSON.parse(data);
        self.postMessage({ type: 'parse-complete', result });
      } catch (error) {
        self.postMessage({ type: 'parse-error', error: error.message });
      }
      break;

    case 'sort-entries':
      try {
        const result = data.sort((a: any, b: any) =>
          b.timestamp.localeCompare(a.timestamp)
        );
        self.postMessage({ type: 'sort-complete', result });
      } catch (error) {
        self.postMessage({ type: 'sort-error', error: error.message });
      }
      break;

    case 'filter-entries':
      try {
        const { entries, query } = data;
        const result = entries.filter((e: any) =>
          e.agent.toLowerCase().includes(query.toLowerCase()) ||
          e.scope.toLowerCase().includes(query.toLowerCase())
        );
        self.postMessage({ type: 'filter-complete', result });
      } catch (error) {
        self.postMessage({ type: 'filter-error', error: error.message });
      }
      break;
  }
});
```

**Use Worker in Components**:
```typescript
// AgentObservatory.svelte
import DataWorker from '../../../workers/data-processor.worker?worker';

let worker: Worker;

onMount(() => {
  worker = new DataWorker();

  worker.onmessage = (e) => {
    const { type, result } = e.data;
    if (type === 'parse-complete') {
      entries = result;
      loadState = 'loaded';
    }
  };

  // Send large data to worker
  worker.postMessage({
    type: 'parse-json',
    data: largeJsonString,
  });
});

onDestroy(() => {
  worker?.terminate();
});
```

**Verification**:
```bash
# Monitor main thread blocking time
# Verify UI remains responsive during processing
# Test with large datasets (10MB+)
```

---

### Step 3.2: Implement IndexedDB Storage (4 days)
**File**: Create `/webos/src/services/IndexedDBStorage.ts`

```typescript
// IndexedDBStorage.ts
const DB_NAME = 'mais-dashboard';
const DB_VERSION = 1;

const STORES = {
  agentMemory: 'agentMemory',
  frameworkMemory: 'frameworkMemory',
  metrics: 'metrics',
  cache: 'cache',
} as const;

export class IndexedDBStorage {
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create object stores
        if (!db.objectStoreNames.contains(STORES.agentMemory)) {
          db.createObjectStore(STORES.agentMemory, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.frameworkMemory)) {
          db.createObjectStore(STORES.frameworkMemory, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.metrics)) {
          const metricsStore = db.createObjectStore(STORES.metrics, { keyPath: 'timestamp' });
          metricsStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.cache)) {
          const cacheStore = db.createObjectStore(STORES.cache, { keyPath: 'url' });
          cacheStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  }

  async get<T>(storeName: string, key: string): Promise<T | null> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(key);

      request.onsuccess = () => resolve(request.result as T | null);
      request.onerror = () => reject(request.error);
    });
  }

  async set<T>(storeName: string, data: T & { id?: string; url?: string; timestamp?: number }): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);

      // Add timestamp if not present
      const record = { ...data, timestamp: Date.now() };
      const request = store.put(record);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async clear(storeName: string): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.clear();

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
}

// Singleton
export const idbStorage = new IndexedDBStorage();
```

**Use IndexedDB in Components**:
```typescript
// AgentObservatory.svelte
import { idbStorage } from '../../../services/IndexedDBStorage';

async function loadAgentMemory(): Promise<void> {
  try {
    // Try IndexedDB first
    const cached = await idbStorage.get<AgentEntry[]>('agentMemory', 'latest');

    if (cached && Date.now() - (cached.timestamp || 0) < 60000) {
      entries = cached.data;
      loadState = 'loaded';
      return;
    }

    // Fetch from server
    const res = await fetch(`/api/fs/read?path=${encodeURIComponent(getMemoryPath())}`);
    const json = await res.json();
    const data = parseAgentMemory(json.data);

    // Store in IndexedDB
    await idbStorage.set('agentMemory', { id: 'latest', data, timestamp: Date.now() });

    entries = data;
    loadState = 'loaded';
  } catch (e) {
    error = e instanceof Error ? e.message : 'Read error';
    loadState = 'error';
  }
}
```

**Verification**:
```bash
# Check IndexedDB in DevTools
# Verify data persists across reloads
# Test with quota limits
```

---

## Testing & Verification

### Performance Metrics
```typescript
// Add to each phase
console.time('dashboard-load');
window.addEventListener('load', () => {
  console.timeEnd('dashboard-load');
});

// Performance API
const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
console.log('DOM Loaded:', perfData.domContentLoadedEventEnd - perfData.fetchStart);
console.log('Full Load:', perfData.loadEventEnd - perfData.fetchStart);
```

### Regression Tests
```bash
# Run after each phase
npm run test
npm run lighthouse
```

## Rollback Plan
Each step is independent and can be reverted:
1. Revert specific commit
2. Remove new files
3. Restore original imports
4. Clear cache/Service Worker

## Success Criteria
- Phase 1: Load time <4.5s (44% improvement)
- Phase 2: Load time <1.5s (81% improvement)
- Phase 3: Load time <0.8s (90% improvement)
- Target: Load time <2s (75% improvement)
