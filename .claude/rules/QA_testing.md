---
description: QA testing rules for scope matrix gates (PoC/MVP/Production), test pyramid distribution, coverage thresholds (lines 40%, branch 25%), mocks, flaky test zero tolerance, and a11y testing requirements
---
# QA Testing Rules -- MAIS+ v10.3.2

## Scope Matrix QA Gates
- PoC:        LINT + BUILD + SMOKE + UNIT (core modules).
- MVP:        + UNIT (all critical modules).
- MVP+:       + E2E + VISUAL (if UI present).
- Production: + MANUAL + LOG + A11Y (if UI present).
- Enterprise: same as Production.

## Coverage Thresholds (source: testing.yaml)
- Lines coverage: min 40%. Target: 60%.
- Branch coverage: min 25%.
- Mutation score: min 10%.
- All SUCCESS_CRITERIA validated before marking task COMPLETED.

## Test Pyramid
- Distribution: unit 60-70% / integration 20-30% / E2E 10%.
- Unit: no network, no DB, no FS. Pure logic only.
- Integration: real or simulated infra/borders. Location: .claude/core/test/integration/
- E2E: critical user paths only. No happy-path-only coverage.
- Smoke: startup + main route. Run before every deploy.

## Test Quality
- Min 1 assertion per test. No trivial asserts: expect(true).toBe(true) FORBIDDEN (TST-TRIV-001).
- No snapshots on core business logic. Use field-specific assertions (TST-SNAP-001).
- No flaky tests: fix root cause before merging. Zero tolerance (TST-FLK-001).
- Each critical use case: must include at least one error/timeout path test.

## Naming and Structure
- BDD format: describe('context') + it('should behavior').
- Test files: collocated with source or in __tests__/ mirror directory.
- No shared mutable state between tests. Full isolation per test.

## Mocks and Doubles
- Mocks for external I/O only (network, DB, FS, time).
- Verify mock interactions (call count, args, order) when relevant.
- Integration tests: prefer real infra via testcontainers or local services.

## A11y Tests
- Required for all UI screens in MVP+ scope and above.
- Minimum coverage: keyboard navigation, ARIA roles, contrast ratios (TST-A11Y-001).

---
*MAIS+ Framework v10.3.2 | QA Testing Rules | Verified: 2026-03-05*