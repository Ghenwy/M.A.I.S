# Test Pyramid Analysis -- webos/

**Tool**: mais-quality-tools Tool 5 (Pyramid Analyzer)
**Target**: webos/ (Vite 6 + TypeScript 5.6 + Svelte 5 subproject)
**Date**: 2026-03-20
**Total test files**: 165
**Total test blocks (it/test)**: 2,413
**Total test LOC**: 40,080

---

## Pyramid Distribution

| Layer | Files | % Actual | % Target | Delta |
|-------|-------|----------|----------|-------|
| Unit | 118 | 71.5% | 70% | +1.5% |
| Integration | 14 | 8.5% | 20% | -11.5% |
| E2E | 33 | 20.0% | 10% | +10.0% |
| **Total** | **165** | **100%** | **100%** | |

### Health Score

```
deviation = |71.5 - 70| + |8.5 - 20| + |20.0 - 10| = 1.5 + 11.5 + 10.0 = 23.0
health    = max(0, 100 - 23) = 77
status    = ICE_CREAM (deviation 23 > threshold for HEALTHY but < 30 borderline)
```

**Health: 77/100 -- ICE_CREAM (borderline)**

The pyramid is bottom-heavy in unit tests (good) but has a significantly oversized E2E layer (20% vs 10% target) and an undersized integration layer (8.5% vs 20% target). This creates an "ice cream cone" anti-pattern where expensive E2E tests compensate for missing integration tests.

---

## Classification Details

### E2E (33 files)

All files under `e2e/` (31) + `src/apps/maistack/e2e/maistack.spec.ts` (1) + `src/__tests__/e2e/example-dashboard-workflow.test.ts` (1).

Notable: E2E directory contains 31 Playwright spec files. Several test the same functionality at different granularities:

| Overlap cluster | Files | Concern |
|-----------------|-------|---------|
| Keyboard navigation | `keyboard-minimal.spec.ts`, `keyboard-navigation-simple.spec.ts`, `keyboard-navigation.spec.ts` | 3 files testing the same domain at same layer |
| MaiStack features | 12 files (`maistack-api`, `maistack-chat`, `maistack-context`, `maistack-copy`, `maistack-edit`, `maistack-export`, `maistack-git`, `maistack-health`, `maistack-permissions`, `maistack-pipeline`, `maistack-sessions`, `maistack-themes`) | Fine-grained E2E splitting -- could be consolidated |

### Integration (14 files)

Classified by path pattern (`/acceptance/`, `/chaos/`, `/api/`, `/integration/`):

- 5 acceptance tests (`src/__tests__/acceptance/`)
- 2 chaos tests (`src/__tests__/chaos/`)
- 4 API route tests (`src/api/__tests__/`)
- 1 adapter integration (`adapters.integration.test.ts`)
- 1 queue processor integration (`queue-processor.integration.test.ts`)
- 1 audit acceptance (`mais-audit/__tests__/acceptance/`)

### Unit (118 files)

Well-distributed across all domains:
- `apps/maistack/` -- 30 files (largest app surface)
- `server/` -- 18 files (Vite plugins + capabilities)
- `services/` -- 13 files
- `wm/` -- 7 files
- `vfs/` -- 5 files
- `shell/` -- 7 files
- Others -- 38 files

---

## Classification Notes (Tool 5 Accuracy)

The Tool 5 algorithm uses filename/path regex matching. The following files deserve manual review:

1. **`animation-motion-atdd.test.ts`** -- classified as unit (no path/name trigger) but contains ATDD acceptance-level static analysis tests. Should arguably be integration.
2. **`animation-motion-integration.test.ts`** -- classified as unit (no `/integration/` segment) but file name contains "integration" (dash-delimited, not dot-delimited). Should be integration.
3. **`dashboard-api.test.ts`** -- in `mais-dashboard/__tests__/`, classified as unit. Tests API calls but mocks them, so unit classification is correct.
4. **`token-routes.test.ts`** (in `src/api/__tests__/`) -- classified as integration by `/api/` path. Tests Express routes with mocked middleware -- borderline unit/integration.

---

## Key Findings

1. **E2E layer is 2x the target** (20% vs 10%). 33 E2E files for a desktop-in-browser app is high. The 3 keyboard navigation E2E files alone are redundant.

2. **Integration layer is 0.4x the target** (8.5% vs 20%). Critical gap: no integration tests for server capabilities (12 modules), VFS adapter interop, or WindowManager+EventBus coordination.

3. **The E2E/integration imbalance inflates CI time** without proportional confidence gain. Many E2E tests (e.g., `maistack-themes.spec.ts`, `maistack-permissions.spec.ts`) test behavior that could be covered faster at the integration or unit level.

4. **Pyramid health at 77 is borderline acceptable** but indicates structural debt. The project would benefit from converting 10-15 E2E tests to integration-level tests.

---

## Recommendations

| Priority | Action | Impact |
|----------|--------|--------|
| P1 | Consolidate 3 keyboard E2E specs into 1 | Remove 2 redundant files, reduce E2E count |
| P1 | Add integration tests for server capabilities (12 modules, 0 integration tests) | +12 integration files, close the gap |
| P2 | Downgrade `maistack-themes`, `maistack-permissions`, `maistack-context` E2E to integration tests (they test single-domain behavior) | -3 E2E, +3 integration |
| P2 | Add VFS adapter interop integration tests (currently each adapter tested in isolation only) | +1-2 integration files |
| P3 | Reclassify `animation-motion-atdd.test.ts` and `animation-motion-integration.test.ts` by moving to proper directories | Accurate pyramid metrics |

---

*Tool 5 (Pyramid Analyzer) | mais-quality-tools v3.0*
