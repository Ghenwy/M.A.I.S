# Pyramid Analysis -- Tool 5 (mais-quality-tools v2.1)

**Target**: webos/ (subproject)
**Date**: 2026-03-20
**Tool**: Pyramid Analyzer (Tool 5 from SKILL.md)

---

## Classification Algorithm

Per Tool 5 logic, each test file is classified as:
- **e2e**: matches `/(e2e|playwright|cypress)/` in path OR `\.(e2e|playwright|cypress)\.` in filename
- **integration**: matches `/(integration|api)/` in path OR `\.(integration|api)\.` in filename
- **unit**: everything else (default bucket)

---

## Results

```json
{
  "total": 165,
  "actual": {
    "unit": 76,
    "integration": 4,
    "e2e": 20
  },
  "target": {
    "unit": 70,
    "integration": 20,
    "e2e": 10
  },
  "health": 68,
  "status": "ICE_CREAM"
}
```

### Raw Counts

| Type | Count | Actual % | Target % | Delta |
|------|-------|----------|----------|-------|
| unit | 126 | 76% | 70% | +6% |
| integration | 6 | 4% | 20% | -16% |
| e2e | 33 | 20% | 10% | +10% |

### Health Score

- Deviation = |76-70| + |4-20| + |20-10| = 6 + 16 + 10 = 32
- Health = max(0, 100 - 32) = **68**
- Status: **ICE_CREAM** (deviation > 30, but e2e% < unit%, so not INVERTED)

---

## Gate: WARN

Health score 68 is below 80 (PASS threshold). The pyramid is distorted:

1. **Integration layer severely underpopulated (4% vs target 20%)**: Only 6 integration tests exist:
   - `src/api/__tests__/token-routes-audit-integration.test.ts`
   - `src/api/__tests__/token-routes-snapshot-integration.test.ts`
   - `src/api/__tests__/token-capabilities-mappers.test.ts`
   - `src/api/__tests__/token-routes.test.ts`
   - `src/apps/maistack/providers/__tests__/adapters.integration.test.ts`
   - `src/server/__tests__/queue-processor.integration.test.ts`

2. **E2E layer bloated (20% vs target 10%)**: 33 e2e tests across `webos/e2e/` and 1 under `src/apps/maistack/e2e/`. Includes multiple overlapping keyboard navigation suites (see duplicate-tests.md).

3. **Unit layer acceptable but contains misclassified tests**: Some tests in the "unit" bucket are actually acceptance-level (e.g., `src/__tests__/acceptance/` directory with 5 tests) or chaos-engineering tests (`src/__tests__/chaos/` with 2 tests). The Tool 5 algorithm classifies these as unit because they lack the `integration` or `e2e` path markers.

---

## File Inventory by Type

### E2E (33 files)
```
e2e/agent-studio-panel.spec.ts
e2e/apps-exploration.spec.ts
e2e/apps.spec.ts
e2e/audit-full.spec.ts
e2e/color-contrast.spec.ts
e2e/dashboard-full.spec.ts
e2e/desktop-features.spec.ts
e2e/github-api.spec.ts
e2e/github-audit.spec.ts
e2e/keyboard-minimal.spec.ts
e2e/keyboard-navigation-simple.spec.ts
e2e/keyboard-navigation.spec.ts
e2e/maistack-api.spec.ts
e2e/maistack-chat.spec.ts
e2e/maistack-context.spec.ts
e2e/maistack-copy.spec.ts
e2e/maistack-edit.spec.ts
e2e/maistack-export.spec.ts
e2e/maistack-git.spec.ts
e2e/maistack-health.spec.ts
e2e/maistack-permissions.spec.ts
e2e/maistack-pipeline.spec.ts
e2e/maistack-sessions.spec.ts
e2e/maistack-themes.spec.ts
e2e/performance.spec.ts
e2e/plan-analytics.spec.ts
e2e/screen-reader.spec.ts
e2e/security.spec.ts
e2e/server-backend.spec.ts
e2e/webos.spec.ts
e2e/window-management.spec.ts
src/apps/maistack/e2e/maistack.spec.ts
src/__tests__/e2e/example-dashboard-workflow.test.ts
```

### Integration (6 files)
```
src/api/__tests__/token-capabilities-mappers.test.ts
src/api/__tests__/token-routes-audit-integration.test.ts
src/api/__tests__/token-routes-snapshot-integration.test.ts
src/api/__tests__/token-routes.test.ts
src/apps/maistack/providers/__tests__/adapters.integration.test.ts
src/server/__tests__/queue-processor.integration.test.ts
```

### Unit (126 files)
(full listing omitted for brevity -- all remaining test files under src/)

---

## Next Steps (per skill workflow step 6)

1. **HIGH**: Add integration tests for server capabilities. 12 capability modules exist under `src/server/capabilities/` but most have unit tests only. Integration tests against the actual HTTP handlers would fill the gap.
2. **HIGH**: Add integration tests for VFS adapters (ServerAdapter, IDBAdapter) testing actual storage round-trips.
3. **MEDIUM**: Consolidate the 3 overlapping keyboard navigation E2E files (see duplicate-tests.md).
4. **MEDIUM**: Reclassify acceptance tests (`src/__tests__/acceptance/`) -- these are closer to integration tests and should be placed in an `integration/` directory to improve pyramid accuracy.
5. **LOW**: Consider whether all 14 maistack-specific E2E files are justified or if some can be replaced by faster integration tests.

---

*mais-quality-tools v2.1 | Tool 5 (Pyramid Analyzer) | webos/ | 2026-03-20*
