# Dashboard Performance Brainstorming - 8-Second Load Time

## PHASE 0: Deep Context Analysis

### Commits Reviewed
- `488d82e test(dashboard): harden N-02 WCAG assertions post-audit-remediation`
- `aaaf56d fix(dashboard): audit remediation -- 35 findings across 4 sprints`
- Recent dashboard work: audit fixes, accessibility improvements

### Problem Identified
**REAL Problem**: Dashboard takes 8 seconds to load. Users report performance issues.

**Who Suffers**: Developers using MAIS+ Framework who need real-time metrics monitoring.

**Impact**: Poor UX, productivity loss, frustration, potential abandonment of dashboard tool.

### Constraints
- Technical: Node.js HTTP server, SSE (Server-Sent Events), vanilla JS frontend
- Stack: No heavy frameworks (vanilla HTML/CSS/JS), no build tools
- Dependencies: Must read from 3 memory files (frameworkMemory.json: 142KB, maisMemory.json: 356KB, agentMemory.json: 8KB)

### Root Cause Analysis (5 Whys)

1. **Why 8 seconds?** -> Initial metrics collection takes time
2. **Why slow collection?** -> Reading and parsing large JSON files synchronously
3. **Why large files?** -> frameworkMemory.json (142KB) + maisMemory.json (356KB) = ~500KB total
4. **Why parsing all at once?** -> MetricsCollector reads all files on every collect() call
5. **Why every call?** -> No caching, no lazy loading, synchronous fs operations

### MAIS+ Lens
- **Incremental**: Optimize existing system without complete rewrite
- **Transformational**: Consider architectural changes for long-term scalability

---

## PHASE 1: Method Selection

**Selected Method**: **5 Whys + SCAMPER Hybrid**

- 5 Whys for root cause identification (completed above)
- SCAMPER for generating diverse solution alternatives

---

## PHASE 2: Generated Ideas (7)

---

### 1. [S] Substitute: Lazy-Loaded Metrics with Streaming

**Concept**: Replace synchronous full-load with progressive streaming of metrics.

**Why**: Instead of blocking on all metrics, stream data as it becomes available. Users see partial results immediately.

**Implementation**:
- Step 1: Split MetricsCollector.collect() into independent collectors (memory, agents, commands, performance)
- Step 2: Use async/await with Promise.all() for parallel collection
- Step 3: Emit incremental SSE events as each collector completes

**Improvements**:
- Memory: Collect only memory metrics first (smallest payload)
- Caching: Add 5-second cache with stale-while-revalidate pattern

**Advantages**:
- Perceived performance: Users see first metrics within 500ms
- Actual performance: Parallel I/O reduces total time
- Resilience: One slow collector doesn't block others

**Risks | Mitigation**:
- Race conditions -> Use immutable data snapshots per collection cycle
- Memory overhead -> Implement circular buffer for metrics history (max 60 entries)

**Alternatives**:
- Approach A: Full streaming with WebSocket (more complex, bi-directional not needed)
- Approach B: Server-side caching with Redis (adds external dependency)

**Feasibility**: 8/10 | **MAIS+ Score**: 82/100

---

### 2. [C] Combine: Memory File Index + Lazy Detail Loading

**Concept**: Create lightweight index files that track entry counts and sizes; load full content on-demand.

**Why**: Current system reads full JSON files even when only counts/summaries are needed for dashboard display.

**Implementation**:
- Step 1: Generate `.index.json` files alongside each memory file (entry count, size, last modified)
- Step 2: Dashboard loads indexes first (~1KB each vs 500KB full)
- Step 3: Click-to-expand loads full entry details via API call

**Improvements**:
- Index generation: Hook into memory-bank-writer.js to update indexes on write
- Compression: Use gzip for index files (typically 70% reduction)

**Advantages**:
- 50-100x faster initial load (1KB vs 500KB)
- Preserves full functionality for detail views
- Minimal code changes

**Risks | Mitigation**:
- Index staleness -> Regenerate on every write, add checksum validation
- Extra file maintenance -> Automate with file watchers

**Alternatives**:
- Approach A: Database (SQLite) instead of files (more complex migration)
- Approach B: In-memory index maintained by server process (state management complexity)

**Feasibility**: 7/10 | **MAIS+ Score**: 78/100

---

### 3. [A] Adapt: Adopt .toon Format for Active Memory

**Concept**: Use the existing .toon compressed format instead of JSON for memory files.

**Why**: Project already has .toon files (frameworkMemory.toon: 98KB vs .json: 142KB = 31% savings). maisMemory.toon would be ~245KB vs 356KB.

**Implementation**:
- Step 1: Modify MetricsCollector to read .toon files when available
- Step 2: Use existing toon-manager.js for decompression
- Step 3: Fall back to .json if .toon missing

**Improvements**:
- Compression: Implement LZ4 or zstd for even better ratios (50-60% savings)
- Selective decompression: Only decompress needed sections

**Advantages**:
- Immediate 30-40% size reduction
- Uses existing infrastructure
- No breaking changes

**Risks | Mitigation**:
- CPU overhead for decompression -> Decompression is faster than I/O savings
- Format compatibility -> Keep both formats, validate on startup

**Alternatives**:
- Approach A: Binary protocol (MessagePack) - similar gains, different tooling
- Approach B: Delta encoding - complex implementation, good for incremental updates

**Feasibility**: 9/10 | **MAIS+ Score**: 85/100

---

### 4. [M] Modify: Implement Metrics Caching Layer

**Concept**: Add in-memory cache with TTL (Time To Live) to avoid repeated file reads.

**Why**: Dashboard refreshes every 1 second but memory files change rarely. Re-reading same data is wasteful.

**Implementation**:
- Step 1: Create MetricsCache class with TTL (default 5s)
- Step 2: Wrap MetricsCollector methods with cache checks
- Step 3: Implement stale-while-revalidate: return cached immediately, update in background

**Improvements**:
- Invalidation: File watcher triggers cache invalidation on memory file changes
- Warm-up: Pre-populate cache on server start

**Advantages**:
- 1000x faster for cached reads (memory vs disk)
- Simple implementation (20-30 lines)
- Transparent to existing code

**Risks | Mitigation**:
- Stale data -> TTL + file watcher ensures freshness
- Memory leak -> Implement LRU eviction, max cache size

**Alternatives**:
- Approach A: External cache (Redis/Memcached) - overkill for single-server
- Approach B: Browser-side caching (localStorage) - adds client complexity

**Feasibility**: 9/10 | **MAIS+ Score**: 88/100

---

### 5. [P] Put to Other Use: Web Worker for JSON Parsing

**Concept**: Offload JSON parsing to a Web Worker to avoid blocking the main thread.

**Why**: Large JSON parsing (500KB) blocks the main thread, making UI unresponsive during load.

**Implementation**:
- Step 1: Create metrics-worker.js Web Worker
- Step 2: Move JSON.parse() calls to worker
- Step 3: Use postMessage() to return parsed objects

**Improvements**:
- Chunked parsing: Split large files into chunks for incremental processing
- SharedArrayBuffer: Use for zero-copy data transfer (requires COOP/COEP headers)

**Advantages**:
- Main thread remains responsive
- Parallel processing possible
- No server changes needed

**Risks | Mitigation**:
- Browser compatibility -> Feature detection, fallback to main thread
- PostMessage overhead -> Structured clone is fast for JSON objects

**Alternatives**:
- Approach A: WASM JSON parser (simdjson) - faster but more complex
- Approach B: Server-side parsing with binary protocol - requires protocol change

**Feasibility**: 6/10 | **MAIS+ Score**: 65/100

---

### 6. [E] Eliminate: Remove Unused Metrics

**Concept**: Audit and remove metrics that are never displayed or used.

**Why**: MetricsCollector gathers extensive data (process.memoryUsage, cpuUsage, etc.) but dashboard may not display all of it.

**Implementation**:
- Step 1: Audit dashboard HTML to identify displayed metrics
- Step 2: Profile which metrics are actually accessed
- Step 3: Remove collection for unused metrics or make lazy

**Improvements**:
- Selective collection: Add `collectMetrics(types)` parameter
- On-demand: Only collect detailed metrics when specific tab/view is active

**Advantages**:
- Reduced I/O and processing time
- Cleaner codebase
- Lower memory footprint

**Risks | Mitigation**:
- Breaking existing consumers -> API versioning, deprecation notice
- Future needs -> Keep collectors but make optional

**Alternatives**:
- Approach A: Feature flags for metrics collection
- Approach B: Configurable metrics profile (minimal/standard/full)

**Feasibility**: 7/10 | **MAIS+ Score**: 72/100

---

### 7. [R] Reverse: Start with Empty Dashboard

**Concept**: Show empty dashboard immediately, populate via SSE events progressively.

**Why**: Current implementation sends full initial state in one SSE event, causing delay.

**Implementation**:
- Step 1: Remove initial state payload from SSE init event
- Step 2: Send skeleton/empty metrics immediately
- Step 3: Stream each metric category as separate events (memory, agents, commands, performance)

**Improvements**:
- Optimistic UI: Show loading placeholders with expected data types
- Progressive reveal: Animate metrics as they arrive

**Advantages**:
- Perceived load time drops to <500ms
- Users see progress immediately
- Better error handling (partial failures don't break entire dashboard)

**Risks | Mitigation**:
- UI flicker -> Smooth transitions with CSS
- Incomplete state -> Show indicators for pending data

**Alternatives**:
- Approach A: Pre-rendered skeleton HTML (SSR-style)
- Approach B: Client-side mock data while loading

**Feasibility**: 8/10 | **MAIS+ Score**: 80/100

---

## PHASE 3: Compare and Rank

| Idea | Feasibility | Impact | Unique | MAIS+ Fit | Score |
|------|-------------|--------|--------|-----------|-------|
| 4. Metrics Caching Layer | 9/10 | High | No | High | **88** |
| 3. Adopt .toon Format | 9/10 | Medium | Yes | High | **85** |
| 1. Lazy-Loaded Streaming | 8/10 | High | No | High | **82** |
| 7. Start Empty Dashboard | 8/10 | High | No | High | **80** |
| 2. Memory File Index | 7/10 | High | Yes | Medium | **78** |
| 6. Remove Unused Metrics | 7/10 | Medium | No | High | **72** |
| 5. Web Worker Parsing | 6/10 | Medium | No | Medium | **65** |

### Scoring Formula Applied
- Feasibility (30%): Technical complexity + implementation time
- Impact (40%): How much it reduces the 8-second load time
- Unique (15%): Differentiation from common solutions
- MAIS+ Fit (15%): Alignment with framework quality standards

### Winner: **Idea 4 - Metrics Caching Layer** (Score: 88/100)

**Justification**: Highest feasibility (9/10) combined with high impact. Simplest implementation with largest immediate benefit. Can be combined with Idea 3 (.toon) for compound gains.

---

## PHASE 4: Mind Map

```mermaid
mindmap
  root((Dashboard Performance<br/>8s Load Time))
    RootCause[Root Cause: 500KB JSON Sync Read]
    Idea4[Idea 4: Metrics Cache<br/>Score: 88]
      sub4.1[TTL-based invalidation]
      sub4.2[Stale-while-revalidate]
      sub4.3[20-30 lines of code]
    Idea3[Idea 3: .toon Format<br/>Score: 85]
      sub3.1[30-40% size reduction]
      sub3.2[Existing infrastructure]
    Idea1[Idea 1: Lazy Streaming<br/>Score: 82]
      sub1.1[Parallel collection]
      sub1.2[Progressive SSE events]
    Idea7[Idea 7: Empty Start<br/>Score: 80]
      sub7.1[<500ms perceived load]
      sub7.2[Progressive reveal]
    Idea2[Idea 2: Index Files<br/>Score: 78]
      sub2.1[1KB vs 500KB initial]
      sub2.2[On-demand details]
    Idea6[Idea 6: Remove Unused<br/>Score: 72]
      sub6.1[Audit displayed metrics]
      sub6.2[Selective collection]
    Idea5[Idea 5: Web Worker<br/>Score: 65]
      sub5.1[Non-blocking parsing]
      sub5.2[Complexity tradeoff]

    classDef idea fill:#1E90FF,stroke:#0B0B45,color:#fff
    classDef cluster fill:#0B0B45,stroke:#fff,color:#1E90FF
```

---

## PHASE 5: Next Steps

### Do Now (Immediate Actions)
1. **Implement MetricsCache class** with 5-second TTL in dashboard-metrics.js
2. **Add file watcher** for memory files to invalidate cache on changes
3. **Measure baseline** - log current load times before and after

### Do Next (Research Required)
1. **Profile actual metrics usage** - which fields are displayed vs collected
2. **Benchmark .toon vs JSON** - measure decompression overhead
3. **Design streaming protocol** - define SSE event types for incremental updates

### Ask (Pending Decisions)
1. **Acceptable load time target?** - 2 seconds? 1 second? Sub-second?
2. **Stale data tolerance?** - How fresh must metrics be?
3. **Progressive enhancement?** - Show partial data or wait for complete?

---

## Recommended Implementation Order

**Phase 1 (Quick Win)**: Ideas 4 + 3 combined
- Add caching layer (~1 hour work)
- Switch to .toon format (~30 min work)
- **Expected result**: 3-4 second load time (50% improvement)

**Phase 2 (Medium Effort)**: Ideas 7 + 1 combined
- Implement streaming init (~2 hours work)
- Add progressive loading (~2 hours work)
- **Expected result**: <1 second perceived load time (87% improvement)

**Phase 3 (Long Term)**: Ideas 2 + 6 combined
- Add index files (~4 hours work)
- Audit and optimize metrics collection (~3 hours work)
- **Expected result**: <500ms actual load time (94% improvement)

---

*Generated by mais-brainstorming skill v3.1*
*Date: 2026-03-09*
