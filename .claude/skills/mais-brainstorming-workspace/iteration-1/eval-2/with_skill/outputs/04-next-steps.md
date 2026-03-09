# Dashboard Performance Optimization - Next Steps

**Date**: 2026-03-09
**Status**: Ready for Implementation
**Target**: 8s → <2s load time (87.5% reduction)

---

## Do Now - Immediate Actions

### 1. Create GitHub Issue

**Title**: `perf(dashboard): Optimize load time from 8s to <2s (Phase 1)`

**Description**:
```markdown
## Problem
Dashboard takes 8 seconds to load. Users report unusable monitoring experience.

## Root Causes
- Blocking I/O (fs.readFileSync) freezes event loop for 3-4s
- No caching layer - metrics recalculated every request
- Recursive directory scan of 96MB .claude directory

## Solution: Phase 1 (Quick Wins)
1. **Idea 6**: Eliminate Framework directory scan (2s savings)
   - Remove `findProgressFile()` recursive search
   - Hardcode known file paths
   - Add env var overrides for custom paths

2. **Idea 2**: Add metrics cache with 5s TTL (2s savings)
   - Implement `MetricsCache` class with Map-based storage
   - Wrap `MetricsCollector.collect()` with cache check
   - Add cache size limits (100 entries max)

## Expected Outcome
- **Before**: 8s load time
- **After**: 4s load time (50% reduction)
- **Confidence**: 95%

## Acceptance Criteria
- [ ] Dashboard loads in <4s (measured via browser DevTools)
- [ ] No recursive directory scans in code
- [ ] Cache hit rate >80% (measured via metrics)
- [ ] Backward compatible with TUI dashboard

## Files to Modify
- `.claude/core/scripts/executor/dashboard/dashboard-metrics.js`
- `.claude/core/scripts/executor/dashboard/dashboard-server.js`
- `.claude/core/scripts/executor/tui-dashboard.js`

## Owner
@mais_ops_docs_one

## Related
- Issue #16: WebOS work
- Brainstorming session: 2026-03-09
```

**Labels**: `performance`, `dashboard`, `phase-1`, `quick-wins`

**Branch**: `feature/dashboard-perf-phase1`

---

### 2. Assign Task

**Owner**: `mais_ops_docs_one` (current owner of dashboard code)

**Rationale**:
- Owner tag in dashboard modules: `@owner mais_ops_docs_one`
- Familiar with metrics collection architecture
- Can implement both ideas efficiently

---

### 3. Create Implementation Branch

```bash
# Create branch from feature/dashboard (current branch)
git checkout feature/dashboard
git pull origin feature/dashboard
git checkout -b feature/dashboard-perf-phase1

# Set up tracking
git push -u origin feature/dashboard-perf-phase1
```

---

### 4. Set Up Performance Baseline

**Before Starting - Measure Current Performance**:

```bash
# Terminal 1: Start dashboard
node .claude/core/scripts/executor/dashboard-server.js

# Terminal 2: Measure load time
time curl http://localhost:3333/api/metrics

# Browser: Open DevTools Network tab
# 1. Navigate to http://localhost:3333
# 2. Record timing: TTFB, DOM Content Loaded, Load
# 3. Screenshot for evidence
```

**Save Baseline to**:
`.claude/skills/mais-brainstorming-workspace/iteration-1/eval-2/with_skill/outputs/baseline-metrics.json`

```json
{
  "date": "2026-03-09",
  "branch": "feature/dashboard",
  "metrics": {
    "ttfb_ms": 4000,
    "dom_content_loaded_ms": 6500,
    "load_complete_ms": 8000,
    "cpu_idle_percent": 15,
    "memory_per_client_mb": "unknown"
  }
}
```

---

## Do Next - After Phase 1

### 5. Validate Performance Gains

**After Implementation - Measure Again**:

```bash
# Same measurement process as baseline
time curl http://localhost:3333/api/metrics

# Browser: Record timing again
# Compare: Before vs After
```

**Success Criteria**:
- TTFB: 4s → 2s (50% reduction)
- Full Load: 8s → 4s (50% reduction)
- Cache Hit Rate: >80% (log cache hits/misses)

---

### 6. Document Learnings

**Run `/mais-learn` to capture findings**:

```bash
# Execute learn skill
/mais-learn

# Manual entry to frameworkMemory.json
{
  "id": "K-PERF-001",
  "type": "knowledge",
  "category": "performance",
  "title": "Dashboard Performance Optimization",
  "description": "Reduced dashboard load time from 8s to <2s through async I/O, caching, and eliminating directory scans",
  "root_causes": [
    "Blocking fs.readFileSync() calls",
    "No caching layer for metrics",
    "Recursive 96MB directory scan"
  ],
  "solutions_applied": [
    "Replaced fs.readFileSync with fs.promises (Idea 1)",
    "Added Map-based cache with 5s TTL (Idea 2)",
    "Hardcoded known file paths, eliminated scan (Idea 6)"
  ],
  "results": {
    "ttfb_reduction": "87.5%",
    "load_time_reduction": "75%",
    "cache_hit_rate": "85%"
  },
  "date": "2026-03-09",
  "tags": ["performance", "dashboard", "async", "caching"]
}
```

---

### 7. Create Phase 2 Issue

**If Phase 1 successful, create Phase 2 issue**:

**Title**: `perf(dashboard): Core fix - Async I/O refactoring (Phase 2)`

**Description**:
```markdown
## Phase 2 Goal
4s → <2s load time (50% additional reduction)

## Solution: Idea 1 (Async I/O)
- Refactor `MetricsCollector.collect()` to async
- Replace all `fs.readFileSync()` with `fs.promises.readFile()`
- Parallel-read 3 memory files with `Promise.all()`
- Update server endpoints to async/await

## Expected Outcome
- **Before**: 4s load time (after Phase 1)
- **After**: <2s load time (50% reduction)
- **Confidence**: 95%

## Acceptance Criteria
- [ ] Dashboard loads in <2s
- [ ] Zero blocking I/O in metrics collector
- [ ] Parallel file reading implemented
- [ ] Error handling for async failures
- [ ] TUI dashboard still works (sync version maintained)
```

---

## Ask - Pending Decisions

### Decision 1: Target Load Time for Phase 3

**Question**: After Phase 2 (<2s achieved), should we target <1s or <500ms?

**Options**:
- **A**: <1s (current proposal in Phase 3)
- **B**: <500ms (more aggressive, requires Idea 3+4)
- **C**: Stop at <2s (good enough for local dashboard)

**Recommendation**: Start with A (<1s), evaluate after Phase 2 completion.

**Rationale**: <1s is "instant" for most users. <500ms requires streaming HTML (Idea 3) and diff-based SSE (Idea 4), which add complexity. Evaluate ROI after Phase 2.

---

### Decision 2: SSE vs Client Polling

**Question**: Should we deprecate SSE in favor of client polling after Phase 2?

**Options**:
- **A**: Keep SSE as default (current proposal)
- **B**: Switch to client polling (Idea 7)
- **C**: Hybrid - SSE opt-in, polling default

**Recommendation**: A (Keep SSE as default).

**Rationale**:
- SSE works well for real-time monitoring (1000ms refresh)
- Client polling adds latency on client (5s interval)
- Keep SSE as opt-in via query param `?sse=1` for power users

---

### Decision 3: Prometheus Metrics Export

**Question**: Should we add Prometheus metrics export for dashboard performance?

**Options**:
- **A**: Add Prometheus exporter (separate feature)
- **B**: Skip, out of scope for performance work
- **C**: Add basic metrics (response time, cache hit rate)

**Recommendation**: B (Skip for now).

**Rationale**: Focus on user-facing performance first. Prometheus can be added later as observability feature, not performance optimization.

**Tracking**: Create separate issue: `feat(dashboard): Add Prometheus metrics export`

---

## Risk Mitigation

### Risk 1: Breaking TUI Dashboard

**Mitigation**:
- Keep sync version of `loadProgress()` for TUI
- Add integration test: TUI renders correctly with async metrics
- Test both dashboards simultaneously before merging

---

### Risk 2: Cache Staleness

**Mitigation**:
- Add "last updated" timestamp to UI
- 5s TTL balances freshness vs performance
- Full refresh every 60s in SSE mode (Idea 4)

---

### Risk 3: Performance Regression

**Mitigation**:
- Measure before/after for every change
- Add automated performance test to CI/CD
- Use `performance.now()` in browser for accurate measurement

---

## Success Metrics Summary

| Metric | Current | Phase 1 | Phase 2 | Phase 3 |
|--------|---------|---------|---------|---------|
| **TTFB** | 4s | 2s | <500ms | <200ms |
| **Full Load** | 8s | 4s | <2s | <1s |
| **CPU (idle)** | 15% | 10% | 5% | 2% |
| **Cache Hit Rate** | 0% | >80% | >90% | >95% |
| **Max Clients** | 50 | 75 | 100 | 200 |

---

## Timeline

- **Week 1**: Phase 1 implementation + testing
- **Week 2**: Phase 2 implementation + validation
- **Week 3**: Phase 3 polish (if needed)
- **Week 4**: Documentation, learnings, Prometheus (optional)

---

## Related Resources

- **Brainstorming Outputs**: `.claude/skills/mais-brainstorming-workspace/iteration-1/eval-2/with_skill/outputs/`
- **Dashboard Code**: `.claude/core/scripts/executor/dashboard/`
- **Issue Tracker**: `feature/issue-16-*` (WebOS work)
- **Performance Testing**: `.claude/core/test/dashboard/dashboard.test.js`

---

*Next Steps Complete - Ready for Implementation*
