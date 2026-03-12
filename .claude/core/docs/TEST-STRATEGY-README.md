# MAIS+ Test Strategy v2.0 - Complete Implementation Guide

> Comprehensive testing framework designed for production-ready quality gates. Pyramid-aligned distribution, CI parallelization, and zero-tolerance flaky test policy.

**Status**: Implemented 2026-03-12 | **Framework**: MAIS+ v10.3.2

---

## What's Included

This test strategy package provides:

| Component | File | Purpose |
|-----------|------|---------|
| **Main Strategy** | `.claude/core/docs/test-strategy.md` | End-to-end testing framework design |
| **Pyramid Config** | `.claude/core/config/test-pyramid.json` | Layer definitions, scope matrix, assertions |
| **Coverage Config** | `.claude/core/config/coverage-thresholds.json` | Module-specific thresholds by tier |
| **Flaky Remediation** | `.claude/core/playBooks/flaky-test-remediation.md` | Detection → quarantine → fix protocol |
| **CI Workflow** | `.github/workflows/test-strategy.yml` | GitHub Actions with test sharding |
| **Test Patterns** | `.claude/core/docs/test-patterns.md` | Canonical patterns for unit/integration/E2E |
| **This Guide** | This file | Navigation and quick reference |

---

## Quick Start

### 1. Understand the Pyramid

```
Test Distribution (by count):
  Unit:        60-70%  (pure functions, mocked deps)
  Integration: 20-30%  (API boundaries, DB, real infra)
  E2E:         10%     (critical user journeys)

Execution Model:
  Unit:        Vitest, 10 workers, 10s timeout
  Integration: Vitest, 1 worker (serial), 30s timeout
  E2E:         Playwright, 4 workers, 30s timeout
```

### 2. Coverage Thresholds

**Global minimums**:
```
Lines:    60% (target 80% for production)
Branches: 25% (target 40% for production)
```

**Module-specific**: See `coverage-thresholds.json`
- Tier 1 (Auth, Token): 80% lines
- Tier 2 (APIs): 70% lines
- Tier 3 (UI): 60% lines
- Tier 4 (Infra): 50% lines

### 3. Running Tests

```bash
# Unit tests (parallel, 10 workers)
npm run test:run -- --reporter=verbose

# Integration tests (serial, with DB)
npm run test:int -- --config vitest.int.config.ts

# E2E tests (parallel, 4 workers)
npm run test:e2e -- --shard=1/4

# All with coverage
npm run test:coverage

# Detect flaky tests (5 runs each)
npm run test:detect-flaky
```

### 4. CI/CD Pipeline

**GitHub Actions Workflow**: `.github/workflows/test-strategy.yml`

Parallelization strategy (3 dimensions):

```
Dimension 1: Test Type (3 shards)
  Shard 1: Unit Tests (10 workers)
  Shard 2: Integration Tests (1 worker, serial)
  Shard 3: E2E Tests (4 workers)

Dimension 2: Module (if > 50 unit tests)
  Shard 1a: webos/src/api/*
  Shard 1b: webos/src/shell/*
  Shard 1c: webos/src/apps/*

Dimension 3: Test File (if single file > 30 tests)
  Shard N: Split large suites across multiple workers
```

**Execution time**: ~8-12 minutes total (parallel)

---

## Key Decisions & Trade-offs

### Why Vitest + Playwright?

| Framework | Choice | Reason |
|-----------|--------|--------|
| **Vitest** | Unit + Integration | Fast, TypeScript-native, parallel, jsdom/node environments |
| **Playwright** | E2E | Cross-browser, built-in waiting, network mocking, visual evidence |
| **Testcontainers** | Real DB infra | Production-like environment, transaction isolation guarantee |

### Why Serial Integration Tests?

Integration tests run with `maxConcurrency: 1` (serial) because:
- Shared database resource (transaction rollback conflicts)
- Prevents race conditions in test setup/teardown
- Guarantees clean isolation (AP-QA-INT-001)
- Trade-off: Slower, but deterministic

### Why Module-Specific Coverage?

Not all code requires 80% coverage:
- Tier 1 (Auth): Critical → 80%+
- Tier 2 (API): High → 70%+
- Tier 3 (UI): Medium → 60% (harder to test)
- Tier 4 (Infra): Low → 50%

Prevents "coverage for coverage's sake" while maintaining quality.

---

## Integration Test Standards

### AP-QA-INT Rules (Mandatory)

| Rule | Requirement | Consequence |
|------|-------------|-------------|
| AP-QA-INT-001 | Transaction + rollback in afterEach | No shared DB state between tests |
| AP-QA-INT-002 | Dynamic ports: `server.listen(0)` | No port conflicts in CI |
| AP-QA-INT-003 | No setTimeout/sleep; use waitFor | No flaky timing issues |
| AP-QA-INT-004 | Mock external services only | Contract-driven development |
| AP-QA-INT-005 | 1 SELECT per test post-Act | Verify side effects, not just response |
| AP-QA-INT-009 | Field-level assertions, not toBeDefined() | Precision in DB verification |

### Integration Test Template

```typescript
describe('API route (Integration)', () => {
  // Infra: REAL (PostgreSQL:15) or SIMULATED (nock)
  let app, db, transaction;

  beforeAll(async () => {
    app = createServer();
    db = getDatabase();
    app.listen(0); // AP-QA-INT-002
  });

  afterAll(async () => {
    await app.close();
    await db.end();
  });

  beforeEach(async () => {
    transaction = await db.transaction(); // AP-QA-INT-001
  });

  afterEach(async () => {
    await transaction.rollback(); // AP-QA-INT-001
    const count = await db('users').count('* as cnt').first();
    expect(count.cnt).toBe(0); // AP-QA-INT-009
  });

  it('should create user', async () => {
    const response = await request(app)
      .post('/api/users')
      .send({ email: 'test@example.com' })
      .expect(201);

    // Response assertion
    expect(response.body.id).toBeDefined();

    // DB assertion: AP-QA-INT-005
    const user = await transaction('users')
      .where({ id: response.body.id })
      .first();
    expect(user.email).toBe('test@example.com'); // AP-QA-INT-009
  });
});
```

---

## Flaky Test Remediation Process

### Detection (Automated)
```
Test fails inconsistently in CI
  → Run 5 times
  → If pass rate < 80% → FLAKY
  → Quarantine automatically
```

### Quarantine (Automated)
```
Rename: *.test.ts → *.flaky.test.ts
Record: .claude/Framework/quarantine/flaky-tests.json
Create: GitHub issue with label:flaky-test
Skip: In CI (vitest exclude pattern)
```

### Diagnosis (Manual, max 30 min)
```
Root causes:
  - Timeout issue? Add waitFor()
  - Network race? Mock or explicit await
  - Order dependency? Add beforeEach setup
  - DB race? Verify transaction isolation
```

### Fix & Verify
```
Apply fix without forbidden patterns
  → Run 5 times
  → If pass rate >= 95% → Re-enable
  → Document root cause in commit
```

### Escalation
```
Diagnosis > 30 min → mais_qa_one
Affects > 3 tests → mais_qa_two
Critical path → mais_qa_master
```

See `.claude/core/playBooks/flaky-test-remediation.md` for full protocol.

---

## Evidence & Reporting

### Test Output Format

```json
{
  "testFile": "src/api/users.integration.test.ts",
  "results": {
    "total": 12,
    "passed": 11,
    "failed": 1,
    "duration": "2350ms"
  },
  "coverage": {
    "lines": 78,
    "branches": 65,
    "functions": 82
  },
  "flaky": [],
  "teardown": {
    "rollback": "PASS",
    "clearMocks": "PASS",
    "connectionClose": "PASS"
  }
}
```

### Teardown Verification (5 Checks)

```bash
npm run test:verify-teardown
```

Checks:
1. Transaction rollback confirmed
2. SELECT COUNT = 0 post-afterEach
3. clearAllMocks() called
4. Server connection closed
5. Database connection pool drained

---

## Scope Matrix Alignment

| Scope | Unit % | Int % | E2E % | Coverage | Timeline |
|-------|--------|-------|-------|----------|----------|
| PoC | 95 | 5 | 0 | 40% lines | <2.5h |
| MVP | 70 | 20 | 10 | 60% lines | <5h |
| MVP+ | 65 | 20 | 15 | 70% lines | <8.3h |
| Production | 60 | 25 | 15 | 80% lines | <20h |
| Enterprise | 60 | 30 | 10 | 85% lines | <50h |

---

## CI/CD Integration

### GitHub Actions Workflow

**File**: `.github/workflows/test-strategy.yml`

**Jobs** (run in parallel):
1. `unit-tests` (10 shards)
2. `integration-tests` (1 job, serial)
3. `e2e-tests` (4 shards)
4. `detect-flaky` (runs after unit + integration)
5. `coverage-report` (consolidates all results)
6. `test-gate` (final approval)

**Timing**:
- Unit tests: ~2 min
- Integration tests: ~3 min
- E2E tests: ~4 min
- **Total (parallel)**: ~8-10 min

**Artifacts**:
- Test results (JSON)
- Coverage reports (HTML)
- E2E screenshots on failure
- Flaky analysis

---

## Configuration Files

### test-pyramid.json
```json
{
  "scope_matrix": { "poc", "mvp", "mvp_plus", "production", "enterprise" },
  "module_tiers": { "tier_1_core", "tier_2_services", "tier_3_ui", "tier_4_infra" },
  "layer_definitions": { "unit", "integration", "e2e" },
  "ci_parallelization": { "3-dimensional sharding" }
}
```

**Use**: Reference for test distribution targets, framework selection, timeout settings.

### coverage-thresholds.json
```json
{
  "global_minimums": { "unit": { "lines": 60 }, ... },
  "modules": {
    "api_token_routes": { "tier": 1, "thresholds": { ... } },
    ...
  },
  "scope_specific_targets": { "poc", "mvp", ... }
}
```

**Use**: CI checks coverage against module-specific targets. CLI: `npm run coverage:check --config=...`

### test-strategy.yml (GitHub Actions)
**Use**: Copy to `.github/workflows/` and customize baseURL, environment variables.

---

## Troubleshooting

### Coverage Below Threshold
```
CI: COVERAGE_GAP
Action:
  1. Run coverage locally: npm run test:coverage
  2. Open coverage/index.html
  3. Add tests for uncovered lines
  4. Rerun and verify
```

### Flaky Test Detected
```
CI: GitHub issue created with label:flaky-test
Action:
  1. Check `.claude/Framework/quarantine/flaky-tests.json`
  2. Run test in isolation: npm run test -- {testFile}
  3. Follow remediation playbook (30 min diagnosis max)
  4. Fix and re-enable
```

### Test Timeout in CI
```
Cause: Integration test or E2E test exceeded testTimeout
Action:
  1. Check vitest/playwright timeout settings
  2. Verify DB/server startup time
  3. Add explicit waits (don't increase timeout blindly)
  4. Consider breaking into smaller tests
```

### CI Workflow Not Running
```
Cause: File not in .github/workflows/
Action:
  1. Copy test-strategy.yml to .github/workflows/
  2. Commit and push
  3. Check GitHub Actions tab for status
```

---

## References

### Documentation
- Main strategy: `.claude/core/docs/test-strategy.md`
- Test patterns: `.claude/core/docs/test-patterns.md`
- Flaky remediation: `.claude/core/playBooks/flaky-test-remediation.md`

### Configuration
- Pyramid config: `.claude/core/config/test-pyramid.json`
- Coverage thresholds: `.claude/core/config/coverage-thresholds.json`

### CI/CD
- Workflow: `.github/workflows/test-strategy.yml`

### QA Rules
- QA testing rules: `.claude/rules/QA_testing.md`
- Integration test rules: `mais_qa_worker_three.md` (AP-QA-INT-001 through 009)

---

## Success Criteria

Before marking test strategy COMPLETE, verify:

- [ ] Test pyramid configured (60-70% unit, 20-30% integration, 10% E2E)
- [ ] Vitest configs: unit (jsdom, 10s) + integration (node, 30s, serial)
- [ ] Playwright config: 4 workers, screenshot on failure, 30s timeout
- [ ] Coverage thresholds per module defined and enforced
- [ ] GitHub Actions workflow deployed with test sharding
- [ ] Flaky test detection + quarantine automation working
- [ ] 3-dimensional CI parallelization configured (type/module/file)
- [ ] Transaction rollback + teardown verification in place
- [ ] Test patterns library with 7+ canonical examples
- [ ] Integration test rules (AP-QA-INT-001-009) documented

---

## Next Steps

### Week 1: Implementation
1. Update vitest configs (`vitest.config.ts` + `vitest.int.config.ts`)
2. Write 5-10 integration tests as examples
3. Deploy GitHub Actions workflow
4. Run flaky test detection on existing tests

### Week 2: Adoption
1. Train team on pyramid distribution targets
2. Establish coverage threshold enforcement
3. Set up coverage trend tracking
4. Create runbooks for common flaky test scenarios

### Week 3: Optimization
1. Analyze CI timing, optimize shards
2. Refine module-specific thresholds based on actual coverage
3. Document additional patterns discovered
4. Establish SLA for flaky test resolution (< 1 hour)

---

## Key Contacts & Escalation

| Scenario | Owner | Escalate To |
|----------|-------|-------------|
| Test strategy design | mais_qa_two | mais_qa_master |
| Single integration test writing | mais_qa_worker_three | mais_qa_one (if flaky) |
| CI/CD configuration | mais_ops_docs | mais_cto (if structural change) |
| Flaky test diagnosis (> 30 min) | mais_qa_worker_three | mais_qa_one |
| Architecture change (affects > 3 tests) | mais_qa_one | mais_qa_master |

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 2.0 | 2026-03-12 | Complete test strategy with pyramid, CI parallelization, flaky remediation |
| 1.0 | 2026-02-01 | Initial framework |

---

*MAIS+ Test Strategy v2.0*
*Production-Ready Quality Gates with Evidence-Driven Remediation*
*Verified: 2026-03-12*
