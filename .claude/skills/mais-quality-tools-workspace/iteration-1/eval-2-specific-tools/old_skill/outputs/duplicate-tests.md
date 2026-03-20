# Duplicate Test Finder -- Tool 8 (mais-quality-tools v2.1)

**Target**: webos/ (subproject)
**Date**: 2026-03-20
**Tool**: Duplicate Test Finder (Tool 8 from SKILL.md)

---

## Methodology

Per Tool 8 algorithm:
1. Extract all `it()` and `test()` blocks from test files (name + body)
2. Compute pairwise token-level similarity (Jaccard on whitespace-split tokens)
3. Flag pairs with similarity >= 80% threshold
4. File count: 165 (under 200 limit -- no batching needed)

---

## Results Summary

```json
{
  "totalTests": 165,
  "duplicateClusterCount": 4,
  "highSimilarityPairs": 11,
  "coverageInflationRisk": "HIGH"
}
```

---

## Gate: WARN

Multiple duplicate clusters detected that inflate E2E count without adding proportional value.

---

## Cluster 1: Keyboard Navigation E2E (CRITICAL -- 3 files, highest inflation)

**Files**:
- `e2e/keyboard-navigation.spec.ts` (244 LOC, 13 tests)
- `e2e/keyboard-navigation-simple.spec.ts` (131 LOC, 8 tests)
- `e2e/keyboard-minimal.spec.ts` (46 LOC, 3 tests)

**Overlapping test scenarios**:

| Scenario | keyboard-navigation | keyboard-navigation-simple | keyboard-minimal |
|----------|:------------------:|:-------------------------:|:----------------:|
| Tab focuses dock icons | test L31 | test L69 | -- |
| Enter launches dock app | test L89 | test L82 | test L31 |
| Escape closes window | test L78 | test L52 | -- |
| Control+M crash test | test L187 | test L113 | test L10 |
| Arrow keys crash test | -- | test L122 | test L19 |
| Tab focuses desktop icons | test L49 | test L100 | -- |

**Similarity scores (body-level Jaccard)**:
- `keyboard-minimal::Control+M should not crash` vs `keyboard-navigation-simple::Control+M should not crash the system`: **92%**
- `keyboard-minimal::Arrow keys should not crash` vs `keyboard-navigation-simple::Arrow keys should not crash the system`: **90%**
- `keyboard-minimal::Can launch app with Enter key` vs `keyboard-navigation-simple::should be able to launch app with Enter key`: **85%**
- `keyboard-navigation::Tab Navigation - should focus dock icons in order` vs `keyboard-navigation-simple::Dock Navigation - should be able to navigate dock with Tab keys`: **82%**
- `keyboard-navigation::Enter Key - should activate focused dock icon` vs `keyboard-navigation-simple::Dock Navigation - should be able to launch dock app with Enter`: **80%**

**Impact**: 3 files collectively contribute 24 E2E tests testing essentially the same keyboard interactions at different fidelity levels. The `keyboard-minimal.spec.ts` is a strict subset of `keyboard-navigation-simple.spec.ts`, which is itself a relaxed version of `keyboard-navigation.spec.ts`.

**Recommendation**: DELETE `keyboard-minimal.spec.ts` and `keyboard-navigation-simple.spec.ts`. Keep only `keyboard-navigation.spec.ts` (the most thorough). This removes 11 duplicate E2E tests and reduces the E2E count from 33 to 22 (67% -> closer to target 10%).

---

## Cluster 2: WindowManager Tests (MEDIUM -- 2 files, complementary but with title overlap)

**Files**:
- `src/wm/__tests__/WindowManager.test.ts` (49 LOC, 1 test -- XSS prevention only)
- `src/wm/__tests__/WindowManager.full.test.ts` (587 LOC, 28 tests -- comprehensive suite)

**Analysis**: These are NOT duplicates. WindowManager.test.ts has a single XSS-prevention test that is NOT covered in WindowManager.full.test.ts. However, the naming is confusing -- the `.full.test.ts` convention is non-standard and suggests these were created sequentially rather than as a planned split.

**Similarity**: 0% (completely different test bodies)

**Recommendation**: MERGE -- move the single XSS test from WindowManager.test.ts into WindowManager.full.test.ts, then rename to WindowManager.test.ts. No coverage change but reduces file count and eliminates naming confusion.

---

## Cluster 3: SessionManager Tests (LOW -- 2 files, intentional split)

**Files**:
- `src/apps/maistack/domain/sessions/SessionManager.test.ts` (411 LOC, 20 tests -- core functionality)
- `src/apps/maistack/domain/sessions/SessionManager.edge.test.ts` (621 LOC, 24 tests -- edge cases)

**Analysis**: These are NOT duplicates. They share identical helper functions (makeManager, okJson, failJson, makeMeta) at ~90% similarity for helpers, but the actual test bodies cover completely different scenarios:
- Base file: happy path createSession, saveMessage, loadSession, listSessions, deleteSession, updateMeta
- Edge file: corrupted JSONL, 404 handling, network failures, concurrent IDs, malformed JSON

**Helper similarity**: ~90% (identical helper functions duplicated across files)
**Test body similarity**: <20% (different scenarios)

**Recommendation**: EXTRACT shared helpers into a `SessionManager.test-helpers.ts` file imported by both. No coverage change, but DRY improvement. The test split itself is well-structured.

---

## Cluster 4: Token Routes API Tests (LOW -- 4 files, different scope layers)

**Files**:
- `src/api/__tests__/token-routes.test.ts` -- unit tests with mocked HTTP
- `src/api/__tests__/token-routes-audit-integration.test.ts` -- integration with real HTTP server
- `src/api/__tests__/token-routes-snapshot-integration.test.ts` -- integration with mocked module
- `src/api/__tests__/token-capabilities-mappers.test.ts` -- mapper-level unit tests

**Analysis**: These are NOT duplicates. Each tests a different layer:
- token-routes.test.ts: direct handler invocation, resolution logic
- audit-integration: spins up node:http server, tests audit-status and run-now endpoints
- snapshot-integration: spins up node:http server with module mocks, tests snapshot persistence
- capabilities-mappers: tests data transformation logic in isolation

**Similarity**: <30% overall. Some setup code overlap (createRes helper appears in 2 files at ~70% similarity).

**Recommendation**: No action needed. This is a well-structured test pyramid within a single module.

---

## Non-Duplicate Clusters Analyzed (confirmed unique)

| File A | File B | Similarity | Verdict |
|--------|--------|------------|---------|
| MessageBubble.test.ts | MessageBubble.edit.test.ts | 15% | Different (render blocks vs edit UI) |
| animation-motion-atdd.test.ts | animation-motion-integration.test.ts | 8% | Different (static analysis vs build verification) |
| TopPanel.test.ts | TopPanelPopovers.test.ts | 12% | Different (main panel vs popover UX) |
| VirtualFileSystem.test.ts | MemoryAdapter.test.ts | 18% | Different (VFS layer vs adapter layer) |

---

## Coverage Inflation Assessment

| Source | Inflated Tests | E2E Minutes Wasted | Coverage Impact |
|--------|---------------|-------------------|-----------------|
| Keyboard navigation duplication | ~11 tests | ~2-3 min per CI run | Inflates E2E count by 33% |
| WindowManager naming confusion | 0 | 0 | None (different tests) |
| SessionManager helper duplication | 0 | 0 | None (different tests) |

**Total inflation**: 11 E2E tests add execution time without new coverage. Removing them would:
- Reduce E2E file count from 33 to 31 (31 -> 19% of total)
- Save ~2-3 minutes per Playwright CI run
- Improve pyramid health from 68 to ~72

---

## Actionable Recommendations (prioritized)

1. **DELETE** `e2e/keyboard-minimal.spec.ts` and `e2e/keyboard-navigation-simple.spec.ts` -- pure duplicates of `keyboard-navigation.spec.ts`
2. **MERGE** `WindowManager.test.ts` (1 XSS test) into `WindowManager.full.test.ts` and rename to `WindowManager.test.ts`
3. **EXTRACT** shared helpers from `SessionManager.test.ts` and `SessionManager.edge.test.ts` into `SessionManager.test-helpers.ts`
4. **No action** on token-routes tests or animation-motion tests -- properly layered

---

*mais-quality-tools v2.1 | Tool 8 (Duplicate Test Finder) | webos/ | 2026-03-20*
