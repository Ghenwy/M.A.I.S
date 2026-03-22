# Duplicate Test Finder -- webos/

**Tool**: mais-quality-tools Tool 8 (Duplicate Test Finder)
**Target**: webos/ (Vite 6 + TypeScript 5.6 + Svelte 5 subproject)
**Date**: 2026-03-20
**Algorithm**: Token-set Jaccard similarity >= 80% on test body text
**Guard**: 165 files (< 200 file O(n^2) limit)

---

## Summary

| Metric | Value |
|--------|-------|
| Total test files analyzed | 165 |
| Total test blocks (it/test) extracted | 2,290 (regex-based) |
| Duplicate pairs (>= 80% similarity) | 1,250 |
| Cross-file duplicate pairs | 42 |
| Same-file duplicate pairs | 1,208 |
| Duplication percentage | ~5.5% of all test blocks involved in cross-file duplication |

**Status: QT-DUPLICATE-THRESHOLD not triggered (165 < 200 files)**

---

## CRITICAL: Same-File Identical Test Bodies

These are the most severe findings -- tests within the same file that share 100% identical body code. They inflate coverage without adding any verification value.

### 1. ShellGitAdapter.test.ts -- 25 tests with duplicated bodies (CRITICAL)

**File**: `src/apps/maistack/providers/__tests__/ShellGitAdapter.test.ts`
**Total tests**: 61 | **Unique bodies**: ~36 | **Wasted**: ~25 tests

**Group A (15 tests share identical body)**:
All of these tests have the exact same mock setup + assertion pattern:
- `should return empty string when there is no diff`
- `should handle empty log output`
- `should handle empty branch list`
- `should commit with message only when no files provided`
- `should push to origin main by default`
- `should push to specified remote`
- `should push to specific remote and branch`
- `should pull from origin by default`
- `should pull from specified remote and branch`
- `should stage files using git add`
- `should unstage files using git restore --staged`
- `should create a new branch with git checkout -b`
- `should switch to an existing branch with git checkout`
- `should clear timeout on successful response`
- `should pass cwd to exec function in all git commands`

**Root cause**: Copy-paste test generation where the mock response (`{ok:true, json: {stdout:'', stderr:'', exitCode:0}}`) is identical across all 15 tests. The test names describe different behaviors, but the assertions do not actually verify different outcomes.

**Group B (7 tests share identical body)**:
- `should throw with generic message when stderr is empty` (x7 variants for each git command)
- Same mock setup, same assertion, only the describe-block context differs

**Group C (3 tests share identical body)**:
- `should throw when diff command fails`
- `should throw when git log command fails`
- `should throw when git branch command fails`

**Impact**: 25 out of 61 tests (~41%) are duplicates that inflate line/branch/function coverage metrics without verifying distinct behavior. If the mock returns different data for different git commands, the test bodies MUST assert on that data -- currently they do not.

### 2. ResizeController.test.ts -- 21 identical pairs

**File**: `src/wm/__tests__/ResizeController.test.ts`
Tests for different resize directions (n, s, e, w, ne, nw, se, sw) use identical assertion patterns. While the test setup varies by direction, the body similarity is high because the assertion structure (`expect(bounds.width).toBeGreaterThan(...)`) repeats.

**Verdict**: Moderate concern -- directional tests are legitimately different conceptually but could use a parameterized test (`it.each`) to eliminate body duplication.

### 3. Other notable same-file clusters

| File | Identical pairs | Root cause |
|------|----------------|------------|
| `e2e/plan-analytics.spec.ts` | 15 | Repetitive page.locator + toBeVisible patterns |
| `maistack/components/__tests__/PipelinePanel.test.ts` | 15 | Same mock-render-assert structure |
| `server/__tests__/vite-fs-plugin.test.ts` | 15 | Similar request/response mock patterns |
| `maistack/domain/sessions/SessionManager.test.ts` | 10 | Repetitive CRUD patterns |
| `server/__tests__/rate-limiter.test.ts` | 10 | Similar rate-limit check patterns |
| `shell/desktop/__tests__/DesktopConfigService.test.ts` | 10 | Config read/write repetition |
| `wm/__tests__/DragController.test.ts` | 9 | Direction-variant tests (same as Resize) |

---

## Cross-File Duplicates (42 pairs)

Cross-file duplicates are less frequent but indicate structural issues (shared test patterns not extracted into helpers).

### 1. token-routes.test.ts <-> vite-fs-plugin.test.ts (14 pairs, avg 85%)

**Files**:
- `src/api/__tests__/token-routes.test.ts`
- `src/server/__tests__/vite-fs-plugin.test.ts`

Both files test Express middleware with identical mock patterns (mock req/res/next, call handler, assert status code). The similarity comes from the shared test infrastructure pattern, not from testing the same behavior.

**Verdict**: Low concern -- different routes being tested, but the test helper pattern should be extracted into a shared fixture.

### 2. VFS Adapter Tests (IDB <-> LocalStorage <-> Memory) -- 9 pairs, avg 89%

**Files**:
- `src/vfs/__tests__/IDBAdapter.test.ts` (15 tests)
- `src/vfs/__tests__/LocalStorageAdapter.test.ts` (15 tests)
- `src/vfs/__tests__/MemoryAdapter.test.ts` (19 tests)

These implement the same `VfsAdapter` interface and have nearly identical test structures:
- `write + read roundtrip` (same in all 3)
- `delete non-existent path returns ok:true` (same in all 3)
- `probe returns true` (same in all 3)
- `binary data roundtrip` (same in all 3)
- `NOT_FOUND for missing path` (same in all 3)

100% similarity pairs:
- IDB `should return true when IDB is available` <-> LS `should return true when localStorage is available` <-> Memory `should return true when write/read/delete cycle succeeds`

**Verdict**: HIGH concern for coverage inflation. These tests exercise the same contract but through trivial adapter-specific wrappers. A shared `VfsAdapterContractSuite(adapterFactory)` function would eliminate ~30 duplicate test blocks across 3 files and make the contract explicit.

### 3. Keyboard E2E Files (1 pair, 92%)

- `e2e/keyboard-minimal.spec.ts` :: `Arrow keys should not crash`
- `e2e/keyboard-navigation-simple.spec.ts` :: `Arrow keys should not crash the system`

92% body similarity. Both press ArrowDown/ArrowUp/ArrowLeft/ArrowRight and assert `#os-desktop-icons` is visible.

**Verdict**: REDUNDANT. `keyboard-minimal.spec.ts` is a strict subset of `keyboard-navigation-simple.spec.ts`, which is itself a subset of `keyboard-navigation.spec.ts`. Only the most comprehensive file should exist.

### 4. Other cross-file pairs

| File pair | Pairs | Avg sim | Verdict |
|-----------|-------|---------|---------|
| `vite-fs-plugin.test.ts` <-> `vite-github-plugin.test.ts` | 6 | 81% | Shared middleware mock pattern -- extract helper |
| `QualityAdapter.test.ts` <-> `SecurityAdapter.test.ts` | 4 | 80% | Similar adapter test structure -- use shared contract |
| `EventBus.test.ts` <-> `rate-limiter.test.ts` | 2 | 86% | Coincidental -- different domains |
| `LauncherService.test.ts` <-> `NotificationService.test.ts` | 1 | 82% | Similar subscribe-then-callback pattern |
| `server-backend.spec.ts` <-> `webos.spec.ts` | 1 | 84% | Both test boot detection |
| `dashboard-full.spec.ts` <-> `window-management.spec.ts` | 1 | 81% | Both test dock icon click |

---

## Coverage Inflation Estimate

| Source | Duplicated tests | Estimated inflated coverage |
|--------|-----------------|---------------------------|
| ShellGitAdapter.test.ts identical bodies | 25 | ~1.2% lines (61 tests cover ~200 LOC of ShellGitAdapter.ts; 25 repeat the same paths) |
| VFS adapter contract duplication | ~15 | ~0.5% lines (same VfsAdapter interface paths hit 3x) |
| ResizeController/DragController direction copies | ~30 | ~0.3% lines (same resize/drag logic paths hit 8x) |
| Keyboard E2E redundancy | 2 files | Not applicable (E2E does not contribute to Vitest coverage) |
| **Total estimated inflation** | **~70 tests** | **~2% lines, ~3% branches** |

The inflation is moderate in absolute terms but concentrated in specific modules, which means those modules appear better-tested than they actually are.

---

## Recommendations

| Priority | Action | Files affected | Impact |
|----------|--------|---------------|--------|
| P0 | **Fix ShellGitAdapter.test.ts**: each test MUST assert on the specific git command invoked (check `fetchWithCsrf` was called with the correct command string) and on the specific parsed result. 25 tests currently assert nothing unique. | 1 file, 25 tests | Eliminate false sense of 41% test coverage |
| P1 | **Extract VFS adapter contract test suite**: create `VfsAdapterContractSuite.ts` that takes an adapter factory and runs the shared contract tests once. Each adapter file runs the suite + adapter-specific tests only. | 3 files | -30 duplicate tests, cleaner contract |
| P1 | **Delete `keyboard-minimal.spec.ts`**: strict subset of `keyboard-navigation-simple.spec.ts` | 1 file | -3 E2E tests |
| P2 | **Use `it.each` for directional tests** in ResizeController.test.ts and DragController.test.ts | 2 files | -30 duplicate bodies, same coverage |
| P2 | **Extract middleware mock helper** for vite-fs-plugin, vite-github-plugin, token-routes tests | 3 files | -20 similar setups |
| P3 | **Extract adapter test helpers** for QualityAdapter/SecurityAdapter | 2 files | -4 duplicate pairs |

---

## Appendix: Top 10 Files by Same-File 100% Identical Pairs

| File | Identical pairs | Total tests | Duplication ratio |
|------|----------------|-------------|-------------------|
| `ShellGitAdapter.test.ts` | 129 | 61 | 41% of tests are copies |
| `ResizeController.test.ts` | 21 | 25 | Direction variants |
| `plan-analytics.spec.ts` | 15 | 29 | Repetitive UI assertions |
| `PipelinePanel.test.ts` | 15 | 22 | Mock-render-assert |
| `vite-fs-plugin.test.ts` | 15 | 33 | Middleware patterns |
| `SessionManager.test.ts` | 10 | 27 | CRUD repetition |
| `rate-limiter.test.ts` | 10 | 22 | Rate check patterns |
| `DesktopConfigService.test.ts` | 10 | 19 | Config r/w repetition |
| `DragController.test.ts` | 9 | 22 | Direction variants |
| `SecurityAdapter.test.ts` | 7 | 15 | Shell validation patterns |

---

*Tool 8 (Duplicate Test Finder) | mais-quality-tools v3.0*
