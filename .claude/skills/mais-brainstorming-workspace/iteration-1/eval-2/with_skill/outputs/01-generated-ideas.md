# Dashboard Performance Solutions - Generated Ideas

**Method**: SCAMPER (7 letters = 7 ideas)
**Date**: 2026-03-09
**Target**: Reduce load time from 8s to <2s

---

## IDEA 1: SUBSTITUTE - Async File I/O for Sync Blocking

**Concept**: Replace all `fs.readFileSync()` calls with `fs.promises` to unblock event loop

**Why**:
- Current blocking I/O freezes event loop for 3-4 seconds
- Async I/O allows parallel file reading and non-blocking metrics collection
- Node.js `fs.promises` is built-in (no dependency cost)

**Implementation**:
1. Refactor `MetricsCollector.collect()` to `async collect()`
2. Replace `fs.readFileSync()` with `fs.promises.readFile()`
3. Replace `fs.statSync()` with `fs.promises.stat()`
4. Update `handleMetricsAPI()` to await async collect
5. Use `Promise.all()` to parallel-read 3 memory files

**Code Pattern**:
```javascript
// BEFORE (blocking):
const data = fs.readFileSync(filePath, 'utf8');

// AFTER (non-blocking):
const data = await fs.promises.readFile(filePath, 'utf8');
```

**Improvements**:
- **TTFB**: 4s -> <500ms (87.5% reduction)
- **Concurrency**: Multiple clients no longer block each other
- **CPU**: Event loop remains responsive during I/O

**Advantages**:
- Zero dependency cost (Node.js built-in)
- Maintains code structure (minimal refactoring)
- Enables parallel file reading (3 files simultaneously)

**Risks | Mitigation**:
- **Risk**: Async errors harder to debug -> **Mitigation**: Add try-catch with detailed error logging
- **Risk**: Breaking change for TUI dashboard -> **Mitigation**: Keep sync version for TUI, async for web

**Alternatives**:
- **Worker Threads**: Offload to separate thread (overkill for I/O-bound task)
- **libuv pooling**: Already automatic in Node.js async I/O

**Feasibility**: 9/10 | **MAIS+ Score**: 92/100

---

## IDEA 2: COMBINE - Metrics Caching Layer with TTL

**Concept**: Add in-memory cache with 5-second TTL to avoid recalculating unchanged metrics

**Why**:
- Current: metrics recalculated from scratch every request (1000ms interval)
- Memory files don't change that frequently (agentMemory changes on task completion)
- Cache serves stale data for 5s, then refreshes (acceptable for monitoring dashboard)

**Implementation**:
1. Create `MetricsCache` class with Map-based storage
2. Add `get(key, ttl)` method: return cached if < TTL
3. Add `set(key, value)` method: store with timestamp
4. Wrap `MetricsCollector.collect()` with cache check
5. Cache key: `metrics_${lastModifiedTime}` (invalidate on file change)

**Code Pattern**:
```javascript
class MetricsCache {
  constructor() {
    this.cache = new Map();
  }

  get(key, ttlMs = 5000) {
    const entry = this.cache.get(key);
    if (!entry) return null;

    const age = Date.now() - entry.timestamp;
    if (age > ttlMs) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  set(key, data) {
    this.cache.set(key, { data, timestamp: Date.now() });
  }
}
```

**Improvements**:
- **Response Time**: <100ms for cached requests (98% reduction)
- **CPU**: 80% reduction (skip file I/O on cache hit)
- **Server Load**: Can handle 5x more concurrent clients

**Advantages**:
- Minimal memory footprint (cache only metrics JSON, ~10KB)
- Simple TTL-based invalidation (no file watchers needed)
- Gradual refresh: clients always see fresh-ish data

**Risks | Mitigation**:
- **Risk**: Stale data shown for 5s -> **Mitigation**: Add "last updated" timestamp to UI
- **Risk**: Cache memory leak -> **Mitigation**: Limit cache size to 100 entries, auto-evict old

**Alternatives**:
- **File Watcher (chokidar)**: Invalidate on file change (more complex, 20MB dep)
- **Redis Cache**: External cache (overkill for local dashboard)

**Feasibility**: 8/10 | **MAIS+ Score**: 88/100

---

## IDEA 3: ADAPT - Streaming HTML with Critical CSS Inline

**Concept**: Stream HTML in chunks with critical CSS inline, defer non-critical styles

**Why**:
- Current: 622-line HTML file sent as one chunk (browser waits for full HTML)
- Streaming allows progressive rendering (user sees header immediately)
- Critical CSS inline avoids render-blocking requests

**Implementation**:
1. Extract critical CSS (above-fold styles) to inline in `<head>`
2. Move non-critical CSS to separate file (defer load)
3. Use `res.write()` to stream HTML chunks (header first, then body)
4. Add `<link rel="preload">` hints for CSS/JS
5. Minify HTML using `html-minifier-terser` (optional)

**Code Pattern**:
```javascript
function serveStreamingHTML(res) {
  // Chunk 1: Header + Critical CSS
  res.write(`<!DOCTYPE html><html><head>...critical CSS...</head>`);

  // Chunk 2: Body start
  res.write(`<body><header>...</header>`);

  // Chunk 3: Main content
  res.write(`<main>...</main>`);

  // Chunk 4: Footer + End
  res.end(`</body></html>`);
}
```

**Improvements**:
- **First Paint**: 8s -> <500ms (user sees something immediately)
- **Perceived Performance**: 93% improvement (progressive rendering)
- **Actual Load**: 8s -> 3s (critical path optimization)

**Advantages**:
- Zero external dependencies (HTML streaming built into Node.js http)
- Backward compatible (browser receives normal HTML)
- Works on slow networks (progressive enhancement)

**Risks | Mitigation**:
- **Risk**: Streaming breaks if error mid-stream -> **Mitigation**: Wrap in try-catch, send error chunk
- **Risk**: Flash of unstyled content -> **Mitigation**: Keep critical CSS inline (首屏)

**Alternatives**:
- **HTTP/2 Server Push**: Push CSS before HTML (requires HTTPS setup)
- **Prerendering**: Generate static HTML snapshot (complex for dynamic dashboard)

**Feasibility**: 7/10 | **MAIS+ Score**: 85/100

---

## IDEA 4: MODIFY - Incremental Metrics Updates (Diff-based SSE)

**Concept**: Send only changed fields via SSE instead of full metrics payload every second

**Why**:
- Current: Broadcast entire metrics object (all memory files + system stats) every 1000ms
- Most metrics don't change every second (system info static, memory files change on task completion)
- Diff-based updates reduce bandwidth by 80-90%

**Implementation**:
1. Store `lastMetrics` state in memory
2. On each broadcast cycle, calculate diff: `changed = shallowDiff(current, last)`
3. Send only changed fields via SSE: `event: update\ndata: {"changedField": newValue}`
4. Client-side: merge patches into local state
5. Full refresh every 60s to prevent drift

**Code Pattern**:
```javascript
function broadcastDiff(metrics) {
  const changes = {};

  for (const [key, value] of Object.entries(metrics)) {
    if (!deepEqual(value, lastMetrics[key])) {
      changes[key] = value;
    }
  }

  if (Object.keys(changes).length > 0) {
    broadcast('update', changes);
  }

  lastMetrics = metrics;
}
```

**Improvements**:
- **Bandwidth**: 50KB/s -> 5KB/s (90% reduction)
- **Client CPU**: 80% less JSON parsing (smaller payloads)
- **Mobile**: 10x better performance on slow connections

**Advantages**:
- Clients only process what changed
- Reduces SSE message queue pressure
- Scales to 100+ concurrent clients

**Risks | Mitigation**:
- **Risk**: Client state drifts if misses update -> **Mitigation**: Full refresh every 60s
- **Risk**: Complex diff logic bugs -> **Mitigation**: Use `lodash.isEqual` for reliable comparison

**Alternatives**:
- **WebSocket Binary**: Use MessagePack instead of JSON (35% smaller, but more complex)
- **GraphQL Subscriptions**: Query-only-what-you-need (overkill, adds Apollo dep)

**Feasibility**: 8/10 | **MAIS+ Score**: 87/100

---

## IDEA 5: PUT TO OTHER USE - TUI Dashboard as Metrics Precompute Service

**Concept**: Repurpose TUI dashboard to precompute metrics in background, web dashboard reads cache

**Why**:
- TUI dashboard already polls `progress_executor.json` every 500ms
- Running TUI creates metrics in memory while monitoring executor
- Web dashboard can reuse TUI's computed metrics instead of recalculating

**Implementation**:
1. Extract TUI's progress loading logic to shared module: `shared/metrics-precompute.js`
2. Create background service that runs even when TUI not visible
3. Precompute metrics every 1s, store in memory (or temp file)
4. Web dashboard reads precomputed metrics (skip file I/O)
5. Use IPC (EventEmitter) to communicate between services

**Architecture**:
```
TUI Dashboard --> MetricsPrecompute --> Shared Memory <-- Web Dashboard
                      ^                              |
                      |------------------------------|
```

**Improvements**:
- **Web Load Time**: 8s -> <1s (reads from shared memory)
- **CPU**: Zero duplicate work (metrics computed once)
- **Consistency**: TUI and web show identical data

**Advantages**:
- Reuses existing TUI infrastructure (minimal new code)
- Single source of truth for metrics
- Enables future features (metrics history, replay)

**Risks | Mitigation**:
- **Risk**: Background service dies, web breaks -> **Mitigation**: Web falls back to direct collect if service down
- **Risk**: Memory overhead of 2 services -> **Mitigation**: Metrics cache limited to 10KB

**Alternatives**:
- **Separate Metrics Daemon**: Standalone service (adds complexity)
- **Database**: Store metrics in SQLite (overkill, file I/O still required)

**Feasibility**: 6/10 | **MAIS+ Score**: 78/100

---

## IDEA 6: ELIMINATE - Framework Directory Scanning

**Concept**: Remove recursive `.claude/Framework` scan, only read specific known files

**Why**:
- Current: `MetricsCollector` walks entire Framework directory (96MB)
- Evidence shows only 3 specific files needed: `progress_executor.json`, cascade cache, research evidence
- Recursive scan wastes 1-2s reading irrelevant files

**Implementation**:
1. Remove `findProgressFile()` recursive search (lines 229-260 in tui-dashboard.js)
2. Hardcode known file paths (executor progress, cascade cache, metrics)
3. Add config option for custom file paths (if user wants to monitor other files)
4. Fail fast if required files missing (instead of searching)
5. Document in README: "Dashboard reads these 3 files"

**Code Pattern**:
```javascript
// BEFORE (search):
const candidates = [
  path.join(claudeDir, 'Framework/commands/mais_executor/progress_executor.json'),
  path.join(projectRoot, '.claude/Framework/commands/mais_executor/progress_executor.json'),
  // ... 5 more candidates
];

// AFTER (direct):
const PROGRESS_FILE = path.join(projectRoot, '.claude/Framework/commands/mais_executor/progress_executor.json');
```

**Improvements**:
- **Startup Time**: 8s -> 6s (remove 2s scan)
- **Code Complexity**: 30 lines removed (maintainability)
- **Error Messages**: Clearer ("file not found at X" vs "search failed")

**Advantages**:
- Simpler code (no candidate loop)
- Faster (zero directory traversal)
- Explicit dependencies (known files)

**Risks | Mitigation**:
- **Risk**: Breaks if user moves Framework dir -> **Mitigation**: Add `MAIS_FRAMEWORK_PATH` env var override
- **Risk**: Hardcoded paths fragile -> **Mitigation**: Validate paths on startup, fail fast with clear error

**Alternatives**:
- **Config-based paths**: JSON config with file list (flexible but more complex)
- **Auto-discovery cache**: Cache discovered paths on first run (still has initial scan cost)

**Feasibility**: 9/10 | **MAIS+ Score**: 90/100

---

## IDEA 7: REVERSE - Client-Side Polling Instead of Server SSE

**Concept**: Reverse architecture: client polls `/api/metrics` every 5s instead of server pushing via SSE

**Why**:
- Current: Server broadcasts to 50 clients every 1s (50 msg/sec even if idle)
- Most users don't need sub-second updates (monitoring dashboard is informational)
- Client polling reduces server CPU (broadcast only when client requests)

**Implementation**:
1. Remove SSE endpoint (`/events`)
2. Add caching layer (see Idea 2) to `/api/metrics`
3. Update client-side JS to `fetch('/api/metrics')` every 5s
4. Add exponential backoff on error (5s -> 10s -> 20s)
5. Keep SSE as opt-in for real-time mode (query param `?sse=1`)

**Code Pattern**:
```javascript
// CLIENT (browser):
setInterval(async () => {
  const metrics = await fetch('/api/metrics').then(r => r.json());
  updateUI(metrics);
}, 5000);

// SERVER (Node.js):
app.get('/api/metrics', async (req, res) => {
  const cached = cache.get('metrics', 5000);
  if (cached) return res.json(cached);

  const fresh = await collector.collect();
  cache.set('metrics', fresh);
  res.json(fresh);
});
```

**Improvements**:
- **Server CPU**: 90% reduction (no 1000ms broadcast loop)
- **Bandwidth**: 80% reduction (5 requests/client/min vs 60)
- **Battery**: Client polling pauses when tab inactive (browser optimization)

**Advantages**:
- Simpler server code (no SSE client management)
- Better scalability (1000+ clients possible)
- Standard HTTP (works with proxies, CDN caching)

**Risks | Mitigation**:
- **Risk**: Less real-time -> **Mitigation**: Keep SSE opt-in for power users
- **Risk**: Thundering herd on restart -> **Mitigation**: Jitter poll intervals by ±1s

**Alternatives**:
- **WebPush**: Server pushes when data changes (complex for local dashboard)
- **GraphQL Subscriptions**: Efficient but overkill for this use case

**Feasibility**: 8/10 | **MAIS+ Score**: 82/100

---

*7 Ideas Generated - Ready for Ranking Phase*
