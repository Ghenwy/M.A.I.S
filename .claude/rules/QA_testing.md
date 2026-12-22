---
description: QA testing rules for scope matrix gates (PoC/MVP/Production), minimum coverage gates, excellence targets, test pyramid distribution, mocks, flaky test zero tolerance, and a11y requirements
paths:
  - "**/*.{test,spec}.*"
  - "**/{__tests__,test,tests,e2e}/**"
  - "**/{vitest,playwright}.config.*"
  - "agent-lab/scenarios/**"
---
# QA Testing Rules -- MAIS+

## Scope Matrix QA Gates
- PoC:        LINT + BUILD + SMOKE + UNIT (core modules).
- MVP:        + UNIT (all critical modules).
- MVP+:       + E2E + VISUAL (if UI present).
- Production: + MANUAL + LOG + A11Y (if UI present).
- Enterprise: same as Production.

## Coverage Gates and Excellence (source: testing.yaml)
- Minimum gate: lines >= 40%, branches >= 25%, mutation >= 10%, flaky = 0.
- Excellence target for critical modules or non-trivial changes: lines >= 70%, branches >= 50%, mutation >= 20%.
- Coverage alone is not quality. Excellence = deterministic tests + error paths + mutation + contract validation.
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
- Contracts for public APIs, queues, and adapters: test them explicitly when present.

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
*MAIS+ Framework | QA Testing Rules | Verified: 2026-12-14*
