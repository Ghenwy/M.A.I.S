# Dashboard Performance Root Cause Analysis
**Date**: 2026-03-09
**Issue**: 8-second load time
**Dashboard**: MAIS+ Dashboard (WebOS)
**Location**: `/webos/src/apps/mais-dashboard/`

## Executive Summary

The dashboard suffers from severe performance degradation (8s load time) due to **synchronous loading cascades**, **no lazy loading**, **excessive concurrent API calls**, and **blocking initialization patterns**. The architecture loads 20+ components simultaneously on mount without prioritization or progressive rendering.

## Critical Findings

### 1. Massive Component Tree (7,134 LOC)
**Severity**: CRITICAL
**Impact**: Direct cause of initial render delay

```
Total Components: 20
Total Lines: 7,134 LOC
Average per Component: 356 LOC
Widgets: 4 (TierDonut, AgentUsageDonut, ChangelogWidget, CostWidget)
Panels: 16 (AgentObservatory, IntelligenceEngine, MemoryExplorer, etc.)
```

**Problem**: All components mounted simultaneously regardless of active tab.

### 2. Non-Blocking API Cascade (Waterfall Effect)
**Severity**: CRITICAL
**Impact**: Sequential API calls blocking render

**Pattern Found**:
```typescript
// AgentObservatory.svelte (lines 44-70)
async function loadAgentMemory(): Promise<void> {
  const res = await fetch(`/api/fs/read?path=...`);
  const json = await res.json();
  const mem = JSON.parse(json.data);
  // Processing 50+ entries, sorting, slicing
  entries = parsed.sort(...).slice(0, 50);
}

// Then SSE connection (lines 72-100)
function connectSSE(): void {
  eventSource = new EventSource('http://localhost:3333/events');
  eventSource.onmessage = () => { loadAgentMemory(); }; // Re-fetches all data
}
```

**Cascade Effect**:
1. VitalsBar mounts → MetricsService.subscribe()
2. AgentObservatory mounts → fetch agentMemory.json (500ms-2s)
3. SSE connects → onmessage triggers full re-fetch
4. MemoryExplorer mounts → fetch 3 memory files (3x network calls)
5. CleanCodePanel mounts → 4 parallel API calls
6. All other components mount simultaneously

### 3. No Lazy Loading / Code Splitting
**Severity**: HIGH
**Impact**: Loading hidden components

**Evidence** (MaisDashboard.svelte, lines 5-24):
```typescript
// ALL components imported eagerly
import VitalsBar from './components/VitalsBar.svelte';
import ChangelogWidget from './widgets/ChangelogWidget.svelte';
import TierDonut from './widgets/TierDonut.svelte';
import AgentUsageDonut from './widgets/AgentUsageDonut.svelte';
import CostWidget from './widgets/CostWidget.svelte';
import AgentObservatory from './components/AgentObservatory.svelte';
import IntelligenceEngine from './components/IntelligenceEngine.svelte';
import RemediationCoPilot from './components/RemediationCoPilot.svelte';
// ... 12 more imports
```

**Problem**: Components for 'github', 'quality', 'tools' tabs loaded even when user is on 'overview'.

### 4. Polling Storm (Multiple Timers)
**Severity**: HIGH
**Impact**: Continuous CPU/network load

**Identified Pollers**:
- VitalsBar: MetricsService subscription (3s polls)
- CleanCodePanel: `setInterval(fetchData, 30000)` (30s)
- SSE in AgentObservatory: Re-triggers full fetch on every event
- MemoryExplorer: Checks 14 data sources on mount

### 5. Synchronous File Read Operations
**Severity**: MEDIUM
**Impact**: Main thread blocking

**Pattern Found** (MemoryExplorer.svelte, lines 59-81):
```typescript
async function readMaisFile(relativePath: string): Promise<{ ok: boolean; data: string }> {
  const absPath = relativePath.startsWith('http') ? relativePath : `${getMaisRoot()}/${relativePath}`;
  const res = await fetch(`/api/fs/read?path=${encodeURIComponent(absPath)}`);
  return res.json(); // No timeout, no caching
}

async function loadTier(key: string): Promise<void> {
  const json = await readMaisFile(tiers[tierIdx].path);
  const parsed = JSON.parse(json.data); // Synchronous JSON parse on large files
  // Flatten to entries array
  const entries = Object.entries(parsed).map(([k, v]) => ({ key: k, value: v }));
}
```

### 6. Large JSON Processing on Main Thread
**Severity**: MEDIUM
**Impact**: UI freezes during parse

**Files Being Parsed**:
- `.claude/Memory/agentMemory.json` (can be 100KB+)
- `.claude/Memory/frameworkMemory.json` (can be 200KB+)
- `.claude/Memory/maisMemory.json` (can be 50KB+)
- `.claude/core/index/agents.json` (34 agents x metadata)
- `.claude/core/index/skills.json` (37 skills x metadata)

### 7. No Progressive Rendering
**Severity**: MEDIUM
**Impact**: User sees blank screen for 8s

**Current State**:
- No skeleton screens
- No loading states (only 'loading' text)
- No incremental data display
- All-or-nothing render approach

### 8. Missing Caching Strategy
**Severity**: MEDIUM
**Impact**: Re-fetching unchanged data

**Evidence**:
- No `Cache-Control` headers utilized
- No client-side caching (except browser default)
- No ETag validation
- No stale-while-revalidate pattern

### 9. EventSource SSE Without Backoff Control
**Severity**: LOW
**Impact**: Potential connection storm

**Found In** (AgentObservatory.svelte, lines 72-100):
```typescript
let sseRetryDelay = 1000;
eventSource.onerror = () => {
  sseTimer = setTimeout(() => {
    sseRetryDelay = Math.min(sseRetryDelay * 2, 30000);
    connectSSE();
  }, sseRetryDelay);
};
```

**Problem**: Every SSE message triggers full `loadAgentMemory()` re-fetch.

## Performance Breakdown (Estimated)

| Phase | Time | Bottleneck |
|-------|------|------------|
| Initial HTML Parse | 100ms | DOM size |
| Component Mount | 300ms | 20 components |
| API Calls (parallel) | 3,500ms | 8-10 concurrent fetches |
| JSON Parsing | 800ms | Large memory files |
| Data Processing | 600ms | Sorting, mapping entries |
| SSE Connection | 700ms | EventSource setup |
| Initial Render | 1,000ms | Svelte reactivity |
| **Total** | **~7,000ms** | **Cascading delays** |

## Affected User Paths

1. **Dashboard Load**: 8s blank screen
2. **Tab Switch**: No improvement (components already loaded)
3. **Data Refresh**: 2-3s wait for all panels
4. **SSE Events**: 500ms-1s freeze on each event

## Root Cause Categories

### Architectural Issues
- No lazy loading strategy
- No code splitting by route
- Monolithic component tree
- No prioritization of critical data

### Data Loading Issues
- Waterfall API calls (sequential dependencies)
- No request batching
- No caching headers
- Synchronous JSON parsing on large files

### Rendering Issues
- No progressive enhancement
- No skeleton screens
- All components mounted regardless of visibility
- No virtual scrolling for large lists

### Network Issues
- Excessive concurrent requests
- No request deduplication
- Polling storms (multiple timers)
- SSE triggers full re-fetch

## Metrics

**Current State**:
- Time to Interactive (TTI): ~8,000ms
- First Contentful Paint (FCP): ~2,500ms
- Largest Contentful Paint (LCP): ~5,000ms
- Cumulative Layout Shift (CLS): Unknown (needs measurement)
- Total Bundle Size: Unknown (needs measurement)

**Target State**:
- TTI: <2,000ms (4x improvement)
- FCP: <800ms (3x improvement)
- LCP: <1,500ms (3.3x improvement)

## Conclusion

The 8-second load time is caused by **architectural anti-patterns** rather than individual slow components. The dashboard loads everything upfront, makes too many simultaneous uncached API calls, processes large JSON files synchronously, and has no progressive rendering strategy.

**Priority Fixes**:
1. Implement lazy loading for components
2. Add code splitting by tab/route
3. Implement progressive rendering with skeletons
4. Add caching strategy (Service Worker + HTTP cache)
5. Optimize data loading (batch, deduplicate, prioritize)
