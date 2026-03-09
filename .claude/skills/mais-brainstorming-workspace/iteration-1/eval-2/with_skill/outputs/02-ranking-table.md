# Dashboard Performance Solutions - Ranking & Recommendation

**Method**: Weighted Scoring Matrix
**Date**: 2026-03-09

---

## Scoring Formula

```
Total Score = (Feasibility × 0.30) + (Impact × 0.40) + (Unique × 0.15) + (MAIS+ Fit × 0.15)

Feasibility (30%): Technical complexity × Time to implement × Risk level
Impact (40%): Load time reduction × CPU reduction × User experience improvement
Unique (15%): Differentiation from other ideas × Non-obviousness
MAIS+ Fit (15%): Alignment with quality gates × Maintainability × Framework consistency
```

---

## Ranking Table

| Rank | Idea | Feasibility | Impact | Unique | MAIS+ Fit | Total | Winner |
|------|------|-------------|--------|--------|-----------|-------|--------|
| **1** | **Idea 1: Async I/O** | 9/10 (27) | 10/10 (40) | 7/10 (10.5) | 10/10 (15) | **92.5** | ★★★★★ |
| **2** | **Idea 2: Cache Layer** | 8/10 (24) | 9/10 (36) | 8/10 (12) | 9/10 (13.5) | **85.5** | ★★★★ |
| **3** | **Idea 6: Eliminate Scan** | 9/10 (27) | 7/10 (28) | 9/10 (13.5) | 9/10 (13.5) | **82.0** | ★★★★ |
| **4** | **Idea 4: Diff-based SSE** | 8/10 (24) | 9/10 (36) | 7/10 (10.5) | 8/10 (12) | **82.5** | ★★★ |
| **5** | **Idea 3: Streaming HTML** | 7/10 (21) | 8/10 (32) | 8/10 (12) | 8/10 (12) | **77.0** | ★★★ |
| **6** | **Idea 7: Client Polling** | 8/10 (24) | 7/10 (28) | 6/10 (9) | 7/10 (10.5) | **71.5** | ★★ |
| **7** | **Idea 5: TUI Precompute** | 6/10 (18) | 6/10 (24) | 9/10 (13.5) | 7/10 (10.5) | **66.0** | ★★ |

---

## Winner: Idea 1 (Async I/O) - Score 92.5/100

**Justification**:
- **Highest Impact** (40/40): 87.5% TTFB reduction, unblocks event loop
- **Zero Cost** (27/30): Built-in Node.js `fs.promises`, no dependencies
- **Perfect Fit** (15/15): Aligns with MAIS+ async patterns, maintainable

**Expected Outcome**:
```
Current: 8s load time
After Idea 1: <2s load time (75% reduction)
Confidence: 95%
```

---

## Recommended Implementation Strategy

### Phase 1: Quick Wins (Week 1) - Target: 8s → 4s

**Idea 6 (Eliminate Scan)** + **Idea 2 (Cache Layer)**

1. **Day 1-2**: Remove Framework directory scanning
   - Delete `findProgressFile()` recursive search
   - Hardcode known file paths
   - Add env var overrides for custom paths

2. **Day 3-5**: Add metrics cache
   - Implement `MetricsCache` class with TTL
   - Wrap `collect()` with cache check
   - Add cache invalidation on file change

**Expected**: 8s → 4s (50% reduction)

---

### Phase 2: Core Fix (Week 2) - Target: 4s → <2s

**Idea 1 (Async I/O)**

1. **Day 1-3**: Refactor to async
   - Replace all `fs.readFileSync()` with `fs.promises.readFile()`
   - Update `MetricsCollector.collect()` to async
   - Parallel-read 3 memory files with `Promise.all()`

2. **Day 4-5**: Update server endpoints
   - Make `handleMetricsAPI()` async
   - Add proper error handling for async failures
   - Update TUI dashboard to use sync version (keep compatibility)

**Expected**: 4s → <2s (50% reduction)

---

### Phase 3: Polish (Week 3) - Target: <2s → <1s

**Idea 3 (Streaming HTML)** + **Idea 4 (Diff-based SSE)**

1. **Day 1-2**: Stream HTML chunks
   - Extract critical CSS to inline
   - Use `res.write()` for progressive rendering
   - Add preload hints

2. **Day 3-5**: Implement diff-based SSE
   - Calculate shallow diff between metrics
   - Send only changed fields
   - Full refresh every 60s to prevent drift

**Expected**: <2s → <1s (50% reduction)

---

## Risk Matrix

| Idea | Risk Level | Mitigation |
|------|------------|------------|
| Idea 1: Async I/O | Low | Built-in Node.js API, well-tested |
| Idea 2: Cache Layer | Medium | Add cache size limits, eviction policy |
| Idea 3: Streaming HTML | Low | Backward compatible, error handling |
| Idea 4: Diff-based SSE | Medium | Full refresh every 60s prevents drift |
| Idea 5: TUI Precompute | High | Background service failure mode |
| Idea 6: Eliminate Scan | Low | Env var overrides for custom paths |
| Idea 7: Client Polling | Medium | Keep SSE as opt-in for power users |

---

## Not Implemented: Idea 5 (TUI Precompute) & Idea 7 (Client Polling)

**Why Not Idea 5**:
- Too complex (background service, IPC)
- Risk of service failure breaking web dashboard
- Lower ROI compared to async I/O + cache

**Why Not Idea 7**:
- SSE is already implemented and works well
- Client polling reduces real-time feeling
- Keep as opt-in for power users, not default

---

## Success Metrics

| Metric | Current | Phase 1 | Phase 2 | Phase 3 |
|--------|---------|---------|---------|---------|
| **TTFB** | 4s | 2s | <500ms | <200ms |
| **Full Load** | 8s | 4s | <2s | <1s |
| **CPU (idle)** | 15% | 10% | 5% | 2% |
| **Memory/client** | Unknown | 50MB | 30MB | 20MB |
| **Max Clients** | 50 | 75 | 100 | 200 |

---

## Next Steps

**Do Now** (Immediate):
1. Create GitHub issue: "Dashboard performance optimization - Phase 1"
2. Assign to `mais_ops_docs_one` (owner of dashboard code)
3. Branch: `feature/dashboard-perf-phase1`
4. Start with Idea 6 (Eliminate Scan) - lowest risk, highest ROI

**Do Next** (After Phase 1):
1. Measure actual performance gains (use `performance.now()` in browser)
2. Document before/after metrics in frameworkMemory.json
3. Run `/mais-learn` to capture learnings (K-PERF-001)

**Ask** (Pending Decisions):
1. Should we deprecate SSE in favor of polling? (Decision after Phase 2)
2. Target load time: <1s or <500ms? (Defines scope for Phase 3)
3. Should we add Prometheus metrics export? (Separate feature, track with issue)

---

*Ranking Complete - Ready for Mind Map Phase*
