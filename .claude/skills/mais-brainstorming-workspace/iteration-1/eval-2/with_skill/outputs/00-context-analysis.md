# Dashboard Performance Analysis - Context Matrix

**Date**: 2026-03-09
**Method**: 5 Whys + SCAMPER (Performance bottleneck diagnosis)
**Objective**: Reduce dashboard load time from 8s to <2s

---

## PHASE 0: Deep Context Analysis

### Project State Review

**Recent Commits** (Last 10):
- `c177b41` feat(learning): add auto-learn + metrics modules v2.4.1
- `71b2bab` feat(operativa): enhance memory system with quality gates v2.3.0
- `cd4cfc0` fix(cleancode): remediate 17 audit findings + a11y fixes
- `d26545c` feat(webos): enterprise-grade hardening
- `3857458` fix(webos): resolve dashboard health score + audio autoplay
- `26b7e97` feat(verify): add deep verification script using Playwright

**Dashboard Architecture**:
- **Server**: Node.js HTTP + SSE (Server-Sent Events)
- **Location**: `.claude/core/scripts/executor/dashboard/`
- **Files**: 7 modules (server, events, state, metrics, rules, web HTML, TUI)
- **Refresh Rate**: 1000ms (SSE broadcasts every second)

**Framework Scale**:
- **Total .claude size**: 96MB
- **JS files**: 891 files
- **Memory files**: 15 files (136KB total)
- **Largest memory file**: `maisMemory.json` (23KB)

---

### Problem Statement

**Symptom**: Dashboard takes 8 seconds to load

**Who suffers**: Users monitoring MAIS+ Framework operations via http://localhost:3333

**Impact**: High - Real-time monitoring becomes unusable, users wait 8s before seeing any data

---

### 5 Whys Root Cause Analysis

**WHY 1**: Why does dashboard take 8s to load?
- **Answer**: Server collects metrics from entire .claude directory before responding

**WHY 2**: Why does server collect entire .claude before responding?
- **Answer**: `MetricsCollector.collect()` reads 3 memory files + scans Framework directory synchronously

**WHY 3**: Why are files read synchronously?
- **Answer**: `fs.readFileSync()` and `fs.statSync()` block event loop (lines 98, 172, 212 in dashboard-metrics.js)

**WHY 4**: Why are there 3 memory files + Framework scan on every request?
- **Answer**: No caching layer - metrics recalculated from scratch on every `/api/metrics` call

**WHY 5**: Why no caching layer?
- **Answer**: Dashboard designed for real-time freshness (1000ms refresh) without incremental updates

---

### Root Causes Identified

| Category | Root Cause | Impact | Evidence |
|----------|------------|--------|----------|
| **I/O Blocking** | `fs.readFileSync()` in metrics collector blocks event loop | 3-4s delay | Lines 98, 172, 212 in dashboard-metrics.js |
| **No Caching** | Metrics recalculated on every request | 2-3s wasted | `collect()` called every 1000ms (line 238) |
| **Full Scan** | Scans entire 96MB .claude directory | 1-2s overhead | `MetricsCollector` walks Framework tree |
| **SSE Overhead** | Broadcasting to all clients even if no data changed | Unnecessary CPU | Line 238: broadcasts every 1000ms |
| **Large HTML** | 622-line inline HTML with embedded CSS | 500ms parse | dashboard-web.html size |

---

### Technical Constraints

| Constraint | Limitation | Impact |
|------------|------------|--------|
| **Node.js Event Loop** | Blocking I/O freezes all requests | Must use async/promise-based fs |
| **Memory Limits** | 96MB .claude directory | Cannot load everything into RAM |
| **Real-time Requirement** | Users expect <1s updates | Caching must be smart (TTL-based) |
| **SSE Architecture** | 50 max clients | Scale limited but acceptable for local use |
| **No External Dependencies** | Pure Node.js, no Redis/memcached | Must use in-memory caching |

---

### MAIS+ Lens Assessment

**Roadmap Fit**: High - Dashboard is core observability tool for framework operations

**Incremental vs Transformational**:
- **Incremental**: Add caching, async I/O, optimize HTML (recommended)
- **Transformational**: Rewrite as React SPA + WebSocket (overkill for local dashboard)

**Quality Gates Impact**:
- Performance must not break monitoring accuracy
- Caching must respect data freshness (memory files change frequently)
- Must maintain backward compatibility with TUI dashboard

---

### Key Metrics to Improve

| Metric | Current | Target | Priority |
|--------|---------|--------|----------|
| **Time to First Byte (TTFB)** | ~4s | <500ms | P0 |
| **Full Page Load** | 8s | <2s | P0 |
| **SSE Update Latency** | 1000ms | <200ms | P1 |
| **Memory per Client** | Unknown | <50MB | P2 |
| **Max Concurrent Clients** | 50 | 100 | P2 |

---

*Context Analysis Complete - Ready for Ideation Phase*
