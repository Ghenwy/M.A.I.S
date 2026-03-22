# Test Pyramid Analysis -- webos/

**Tool**: mais-quality-tools v3.1 -- Tool 5 (Pyramid Analyzer)
**Target**: webos/
**Date**: 2026-03-20
**Total test files**: 165

---

## Classification Summary

| Layer | Count | Actual % | Target % | Delta |
|-------|-------|----------|----------|-------|
| Unit | 126 | 76% | 70% | +6% |
| Integration | 6 | 4% | 20% | -16% |
| E2E | 33 | 20% | 10% | +10% |
| **Total** | **165** | **100%** | **100%** | -- |

---

## Health Score

**Health**: 68 / 100 (100 - |76-70| - |4-20| - |20-10| = 100 - 6 - 16 - 10 = 68)

**Status**: ICE_CREAM (deviation = 32, exceeds 30 threshold)

The pyramid has an ice-cream-cone shape: unit tests are adequate but integration tests are critically underrepresented, while E2E tests are overweight at 2x the target ratio.

---

## Layer Breakdown

### Unit Tests (126 files -- 76%)

Located across `src/` subdirectories in `__tests__/` folders. Key areas:

| Area | Files | Notes |
|------|-------|-------|
| maistack/components | 16 | Well-tested UI layer |
| maistack/domain | 20 | Domain logic + state management |
| services | 13 | Singleton services (Audio, CSRF, Theme, etc.) |
| wm (window manager) | 7 | Drag, Resize, Snap, ZIndex, StateStore |
| server plugins | 8 | Vite plugin unit tests |
| server/capabilities | 9 | Capability handler tests |
| vfs (virtual filesystem) | 5 | Adapter tests (Memory, LS, IDB, Server) |
| shell | 7 | TopPanel, Dock, Wallpaper, Desktop |
| apps (calc, editor, etc.) | 11 | Built-in app logic tests |
| api | 4 | Token routes tests |
| acceptance | 5 | Classified as unit by algorithm, semantically ATDD |
| chaos | 2 | Chaos engineering tests |
| other (lib, middleware, utils) | 5 | Various utilities |

**Note**: 5 files in `src/__tests__/acceptance/` are classified as unit by the algorithm (no `integration` or `e2e` path marker) but are semantically acceptance/ATDD tests. Similarly, `animation-motion-integration.test.ts` lacks the path marker for integration classification. These misclassifications slightly inflate the unit count.

### Integration Tests (6 files -- 4%)

| File | Domain |
|------|--------|
| token-routes-snapshot-integration.test.ts | API integration |
| token-routes-audit-integration.test.ts | API integration |
| token-capabilities-mappers.test.ts | API (in `/api/` path) |
| token-routes.test.ts | API (in `/api/` path) |
| queue-processor.integration.test.ts | Server queue processing |
| adapters.integration.test.ts | MaiStack provider adapters |

**CRITICAL GAP**: At 4% vs 20% target, integration testing is severely lacking. Server capabilities (12 modules), IPC event flows, VFS adapter composition, and service-to-API boundaries have zero dedicated integration tests.

### E2E Tests (33 files -- 20%)

All Playwright-based, located in `webos/e2e/` (31 files) plus 2 inside `src/`:

| Category | Files | Examples |
|----------|-------|---------|
| MaiStack features | 12 | maistack-api, chat, copy, edit, export, git, health, permissions, pipeline, sessions, themes, context |
| A11y / keyboard | 5 | keyboard-navigation (3 variants), color-contrast, screen-reader |
| Dashboard / UI | 4 | dashboard-full, apps, apps-exploration, desktop-features |
| Audit | 3 | github-audit, audit-full, plan-analytics |
| Infrastructure | 5 | webos, server-backend, performance, security, window-management |
| GitHub | 2 | github-api, github-audit |
| Agent Studio | 1 | agent-studio-panel |
| Internal E2E | 1 | src/__tests__/e2e/example-dashboard-workflow.test.ts |

**CONCERN**: 3 keyboard navigation E2E files (keyboard-navigation.spec.ts, keyboard-navigation-simple.spec.ts, keyboard-minimal.spec.ts) appear to test overlapping functionality at different granularity levels. This is a duplication signal.

---

## Recommendations

1. **[P0] Increase integration test coverage**: Target 20% (currently 4%). Priority areas:
   - VFS adapter composition (Memory -> LocalStorage -> IDB -> Server fallback chain)
   - Server capability handler integration (12 modules with zero integration tests)
   - Service bus interaction chains (e.g., Theme -> Bus -> Wallpaper -> Settings)
   - Shell boot sequence orchestration

2. **[P1] Reduce E2E duplication**: Consolidate the 3 keyboard navigation E2E suites into 1. Merge overlapping E2E scenarios for maistack features.

3. **[P2] Reclassify acceptance tests**: Move `src/__tests__/acceptance/` tests to a clearly named integration or acceptance directory so the pyramid classifier captures them correctly.

4. **[P2] Convert E2E to unit/integration where feasible**: Several E2E tests (server-backend, github-api) test API behavior that could be validated faster with integration tests.

---

## Error Codes

- Status: ICE_CREAM (deviation 32 > 30)
- No `QT-PYRAMID-INVERTED` triggered (unit% 76 > e2e% 20)
- `QT-COVERAGE-LOW` risk: integration layer at 4% may cause blind spots in coverage

---

*mais-quality-tools v3.1 | Tool 5 | Pyramid Analyzer | webos/*
