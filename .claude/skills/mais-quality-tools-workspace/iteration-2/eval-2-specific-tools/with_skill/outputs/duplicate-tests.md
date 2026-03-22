# Duplicate Test Finder Report -- webos/

**Tool**: mais-quality-tools v3.1 -- Tool 8 (Duplicate Test Finder)
**Target**: webos/
**Date**: 2026-03-20
**Threshold**: 80% token-level similarity (Jaccard on whitespace-split tokens)

---

## Summary

| Metric | Value |
|--------|-------|
| Total test files scanned | 165 |
| Total test blocks extracted | 2,290 |
| Duplicate pairs (>= 80% similarity) | 1,250 |
| Cross-file duplicate pairs | 42 |
| Same-file duplicate pairs | 1,208 |
| Estimated coverage inflation | MODERATE -- primarily from boilerplate-heavy mock patterns, not substantive logic duplication |

---

## Cross-File Duplicates (42 pairs -- highest concern)

Cross-file duplicates are the primary indicator of coverage inflation: the same assertions exercising the same code paths from different test files.

### Cluster 1: VFS Adapter Tests (9 pairs, 80-100% similarity)

**Files**: `LocalStorageAdapter.test.ts` + `IDBAdapter.test.ts` + `MemoryAdapter.test.ts`

| Test A | Test B | Sim |
|--------|--------|-----|
| LocalStorageAdapter::should return true when localStorage is available | IDBAdapter::should return true when IDB is available | 100% |
| LocalStorageAdapter::should return true when localStorage is available | MemoryAdapter::should return true when write/read/delete cycle succeeds | 100% |
| IDBAdapter::should return true when IDB is available | MemoryAdapter::should return true when write/read/delete cycle succeeds | 100% |
| LocalStorageAdapter::should return NOT_FOUND error for missing path | IDBAdapter::should return NOT_FOUND for missing path | 86% |
| LocalStorageAdapter::should return empty array when no items match prefix | IDBAdapter::should return empty array when no entries match prefix | 86% |
| LocalStorageAdapter::should return ok:true even when deleting non-existent path | IDBAdapter::should return ok:true when deleting non-existent path | 83% |
| LocalStorageAdapter::should return ok:true even when deleting non-existent path | MemoryAdapter::should return ok:true even when deleting a non-existent path | 83% |
| IDBAdapter::should return ok:true when deleting non-existent path | MemoryAdapter::should return ok:true even when deleting a non-existent path | 83% |
| LocalStorageAdapter::should overwrite existing file on second write | IDBAdapter::should overwrite existing entry on second write | 80% |

**Assessment**: LEGITIMATE DUPLICATION. These 3 adapters implement the same VFS contract (VfsAdapter interface). The test bodies are structurally identical because they test the same interface contract against different backends. This is a valid testing pattern (contract testing), but the nearly-identical assertion bodies inflate unit coverage metrics because write/read/delete/list/exists paths are counted 3x.

**Recommendation**: Extract a shared `VfsAdapterContractSuite(factory)` test helper. Each adapter test imports and runs the shared suite with its own factory function. This preserves contract validation while eliminating ~20 duplicate test bodies.

### Cluster 2: API Route Tests vs Server Plugin Tests (14 pairs, 85-88%)

**Files**: `token-routes.test.ts` + `vite-fs-plugin.test.ts`

| Test A | Test B | Sim |
|--------|--------|-----|
| preserves audit-status stub mode and non-wildcard CORS policy | should pass through non-API routes to next middleware | 88% |
| returns method not allowed for POST on usage-trends | should pass through non-API routes to next middleware | 88% |
| (2 token-routes tests x 6 vite-fs-plugin tests) | various middleware/route tests | 85% |

**Assessment**: FALSE POSITIVE (structural similarity). These tests share the same Express mock/supertest pattern (create mock request, call middleware, assert response) but test completely different routes and assertions. The high similarity comes from boilerplate setup code (mock req/res/next objects), not from testing the same logic. 14 pairs from just 2 source tests vs 6 target tests is a combinatorial artifact.

**Recommendation**: No action needed. The test bodies are structurally similar but semantically distinct.

### Cluster 3: Server Plugin Pass-Through Tests (6 pairs, 81%)

**Files**: `vite-fs-plugin.test.ts` + `vite-github-plugin.test.ts`

**Assessment**: FALSE POSITIVE. Same pattern as Cluster 2 -- shared middleware mock boilerplate.

### Cluster 4: Keyboard Navigation E2E (1 pair, 92%)

**Files**: `keyboard-navigation-simple.spec.ts` + `keyboard-minimal.spec.ts`

| Test A | Test B | Sim |
|--------|--------|-----|
| Arrow keys should not crash the system | Arrow keys should not crash | 92% |

**Assessment**: TRUE DUPLICATION. These files test the same functionality (arrow keys + crash detection). The "simple" and "minimal" variants appear to be iterative simplifications that were never consolidated. Combined with `keyboard-navigation.spec.ts` (the full version), there are 3 files testing keyboard navigation at E2E level.

**Recommendation**: Merge `keyboard-minimal.spec.ts` and `keyboard-navigation-simple.spec.ts` into a single file. Retain `keyboard-navigation.spec.ts` as the comprehensive suite only if it covers scenarios not in the merged file.

### Cluster 5: Audit Adapter Tests (4 pairs, 80%)

**Files**: `SecurityAdapter.test.ts` + `QualityAdapter.test.ts`

**Assessment**: PARTIAL FALSE POSITIVE. Both adapters have similar zero-fallback and shell-injection-rejection patterns because they share a common adapter architecture. The test logic is similar but the adapters under test are different modules.

### Cluster 6: Misc Cross-File (8 pairs, 80-85%)

| Files | Sim | Assessment |
|-------|-----|-----------|
| EventBus.test.ts + rate-limiter.test.ts | 86% | FALSE POSITIVE -- shared error-handling assertion pattern |
| token-routes-audit-integration + token-routes-snapshot-integration | 85% | PARTIAL -- shared HTTP integration boilerplate |
| server-backend.spec.ts + webos.spec.ts | 84% | PARTIAL -- overlapping boot detection E2E |
| LauncherService.test.ts + NotificationService.test.ts | 82% | LEGITIMATE -- identical subscribe-and-immediate-callback pattern |
| dashboard-full.spec.ts + window-management.spec.ts | 81% | LEGITIMATE -- overlapping dock-click-opens-window E2E |
| maistack-pipeline.spec.ts + maistack-health.spec.ts | 80% | PARTIAL -- similar sidebar tab activation patterns |
| ProjectHealthPanel.test.ts + useProjectHealth.test.ts | 80% | PARTIAL -- component and hook testing same data shape |

---

## Same-File Duplicates (1,208 pairs -- boilerplate concern)

Same-file duplicates primarily indicate repetitive mock setup patterns, not coverage inflation.

### Top Offenders

| File | Pairs | Test Count | LOC | Root Cause |
|------|-------|-----------|-----|------------|
| ShellGitAdapter.test.ts | 452 | 63 | 1,120 | Every test repeats fetchWithCsrf mock chain (mockResolvedValueOnce x2-3) |
| rate-limiter.test.ts | 81 | -- | -- | Repeated Express mock req/res setup |
| dashboard-api.test.ts | 58 | -- | -- | Repeated API fetch mock patterns |
| system-info/service.test.ts | 38 | -- | -- | Repeated system call mock patterns |
| audit-workflow.test.ts | 29 | -- | -- | Repeated workflow step mocks |
| github-audit.spec.ts | 25 | -- | -- | Repeated Playwright navigation patterns |

**Assessment**: The 452 pairs in ShellGitAdapter.test.ts is the most extreme case. Each test re-creates the same `fetchWithCsrf` mock chain with minor variations. This does not inflate coverage (same file tests same module), but it bloats the test file to 1,120 LOC and makes maintenance costly.

**Recommendation**: Extract shared mock factories:
```typescript
function mockGitShellResponse(responses: Array<{ stdout: string; exitCode?: number }>) {
  const mock = fetchWithCsrf as ReturnType<typeof vi.fn>;
  for (const r of responses) {
    mock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ stdout: r.stdout, stderr: '', exitCode: r.exitCode ?? 0 }),
    } as Response);
  }
  return mock;
}
```

This pattern would reduce ShellGitAdapter.test.ts by ~400 LOC and eliminate most of the 452 pairs.

---

## Coverage Inflation Assessment

| Category | Pairs | Real Inflation? | Impact |
|----------|-------|----------------|--------|
| VFS adapter contract tests | 9 | YES -- same interface paths counted 3x | MODERATE |
| Keyboard navigation E2E x3 | 1+ (files) | YES -- same UI paths tested 3 times | LOW-MODERATE |
| API/middleware mock patterns | 20 | NO -- structural similarity, different code paths | NONE |
| Service subscribe patterns | 2 | PARTIAL -- similar patterns in different services | LOW |
| E2E boot/dock tests | 2 | PARTIAL -- overlapping happy path | LOW |

**Overall verdict**: The webos test suite has **moderate duplication that is inflating coverage**, primarily through:
1. VFS adapter tests covering the same contract 3x (unit layer)
2. 3 overlapping keyboard navigation E2E suites (E2E layer)
3. Overlapping E2E scenarios for dock/window operations

The majority of the 1,250 flagged pairs (96.6%) are same-file boilerplate repetition that does NOT inflate coverage but does increase maintenance cost.

---

## Action Items (Priority Order)

1. **[P0]** Extract shared `VfsAdapterContractSuite` -- eliminates 9 cross-file duplicates, reduces inflated coverage by ~15-20 test bodies
2. **[P1]** Merge keyboard-minimal + keyboard-navigation-simple into one E2E file -- eliminates 1 redundant E2E file
3. **[P1]** Extract `mockGitShellResponse()` factory in ShellGitAdapter.test.ts -- eliminates ~400 LOC, reduces 452 same-file pairs to near zero
4. **[P2]** Extract shared Express mock helpers for server plugin tests -- reduces boilerplate across rate-limiter, vite-fs-plugin, vite-github-plugin tests
5. **[P2]** Review overlapping E2E scenarios: server-backend vs webos, dashboard-full vs window-management

---

*mais-quality-tools v3.1 | Tool 8 | Duplicate Test Finder | webos/*
