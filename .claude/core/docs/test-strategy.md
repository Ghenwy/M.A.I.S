# MAIS+ Test Strategy v2.0

> Comprehensive testing framework for PoC to Enterprise scope. AI-first, deterministic, pyramid-aligned.

## Executive Summary

Test pyramid with 3 layers: Unit (60-70%) | Integration (20-30%) | E2E (10%). Coverage targets vary by module tier. Vitest for unit/integration, Playwright for E2E. CI parallelization via test sharding (3 dimensions). Zero-tolerance flaky test policy with automated quarantine.

---

## 1. Test Pyramid Architecture

### 1.1 Layer Definitions

**Unit Tests (60-70% of test count)**
- Scope: Pure functions, services, utilities
- Speed: < 100ms per test
- Infra: NONE (mocked time, DB, HTTP)
- Framework: Vitest
- Assertion: Single concern per test
- Location: `.test.ts` collocated with source or `src/__tests__/`

**Integration Tests (20-30% of test count)**
- Scope: API boundaries, DB integration, external service mocking
- Speed: 100ms - 2s per test
- Infra: REAL (testcontainers for DB/services) or SIMULATED (nock/msw for HTTP)
- Framework: Vitest + testcontainers (PostgreSQL, Redis)
- Assertion: Request/response contract + DB state post-Act
- Location: `.integration.test.ts` or `.int.test.ts`
- Mandatory: 1 SELECT per test post-Act (field-level assertions)
- Mandatory: Transaction rollback in afterEach (AP-QA-INT-001)

**E2E Tests (10% of test count)**
- Scope: Critical user journeys only (login, create resource, export)
- Speed: 2-5s per test
- Infra: Full stack (frontend + backend + real DB)
- Framework: Playwright
- Assertion: Visual + functional state changes
- Location: `e2e/*.spec.ts`
- Mandatory: Evidence (screenshot) on failure
- Mandatory: No flaky waits; use explicit navigation + polling

### 1.2 Coverage Targets by Module Tier

**Tier 1: Core Business Logic (Authentication, Token, API)**
```
Unit:       80% lines, 75% branches
Integration: 60% API boundaries
E2E:        3 critical paths (login, logout, token refresh)
```

**Tier 2: API Routes & Services (CRUD endpoints)**
```
Unit:       70% functions
Integration: 50% endpoint contracts
E2E:        2 user journeys per entity
```

**Tier 3: UI Components & Utils**
```
Unit:       60% lines (Svelte components harder to test)
Integration: 30% (if service-heavy)
E2E:        1 visual verification per major component
```

**Tier 4: Infrastructure & Config**
```
Unit:       50% (focus on critical paths)
Integration: Validate health checks only
E2E:        Smoke test (startup + main route)
```

---

## 2. Framework Selection & Configuration

### 2.1 Vitest (Unit + Integration)

**Why**: Fast, TypeScript-native, Snapshot-friendly, Parallelizes within process.

**Unit Test Config** (`webos/vitest.config.ts`):
```typescript
test: {
  include: ['src/**/*.test.ts'],
  exclude: ['e2e/**', 'node_modules/**'],
  environment: 'jsdom',       // DOM + globals
  globals: true,              // describe/it without imports
  testTimeout: 10_000,        // 10s per unit test
  isolationLevel: 'test',     // Fresh module state per test
  coverage: {
    provider: 'v8',
    lines: 60,
    branches: 25,
    functions: 60,
    statements: 60,
    all: false,               // Report only covered files
  },
  reporters: ['verbose', 'json'],
}
```

**Integration Test Config** (`webos/vitest.int.config.ts` — separate config):
```typescript
test: {
  include: ['src/**/*.integration.test.ts'],
  exclude: ['e2e/**'],
  environment: 'node',        // No DOM (server-side)
  globals: true,
  testTimeout: 30_000,        // 30s for DB/infra waits
  maxConcurrency: 1,          // Single-threaded (DB isolation)
  reporters: ['verbose', 'json'],
  coverage: {
    lines: 50,
    branches: 25,
    functions: 50,
    statements: 50,
  },
}
```

**Key Rule**: Integration tests run SERIALLY (testTimeout 30s, maxConcurrency: 1) because they use shared resources (DB transactions).

### 2.2 Playwright (E2E)

**Why**: Headless browser, cross-browser support, built-in waiting, network mocking.

**Config** (`webos/playwright.config.ts`):
```typescript
{
  testDir: './e2e',
  timeout: 30_000,
  retries: 0,                 // No auto-retry (flaky test detector will flag)
  workers: 4,                 // Parallel workers
  use: {
    baseURL: 'http://localhost:5173',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'Mobile', use: { ...devices['Pixel 5'] } },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 120_000,
  },
  reporter: [
    ['list'],
    ['json', { outputFile: 'e2e-results.json' }],
    ['html', { outputFolder: 'e2e-report', open: 'never' }],
  ],
}
```

### 2.3 Testcontainers (Real Infrastructure)

**When**: Integration tests require real DB, Redis, or other services.

**Setup** (`webos/src/__tests__/db.setup.ts`):
```typescript
import { GenericContainer, StartedTestContainer } from 'testcontainers';

let postgresContainer: StartedTestContainer;

export async function setupTestDB() {
  postgresContainer = await new GenericContainer('postgres:15')
    .withEnvironment('POSTGRES_PASSWORD', 'testpass')
    .withEnvironment('POSTGRES_DB', 'test_db')
    .withExposedPorts(5432)
    .start();

  const host = postgresContainer.getHost();
  const port = postgresContainer.getMappedPort(5432);
  return { host, port, connectionString: `postgresql://postgres:testpass@${host}:${port}/test_db` };
}

export async function teardownTestDB() {
  if (postgresContainer) {
    await postgresContainer.stop();
  }
}
```

---

## 3. Coverage Thresholds

### 3.1 Global Minimums

| Layer | Lines | Branches | Functions |
|-------|-------|----------|-----------|
| Unit | 60% | 25% | 60% |
| Integration | 50% | 20% | 50% |
| E2E | N/A | N/A | N/A |

### 3.2 Module-Specific (Tier-Based)

**See**: `.claude/core/config/coverage-thresholds.json` (generated per module)

**Enforcement**:
```bash
npm run test:coverage -- --coverage.lines=60 --coverage.branches=25
```

If coverage < threshold: CI blocks merge (COVERAGE_GAP escalated).

---

## 4. CI Parallelization Strategy

### 4.1 Sharding Dimensions

**Dimension 1: Test Type**
```
Shard 1: Unit Tests (vitest)              [10 workers]
Shard 2: Integration Tests (vitest --config vitest.int.config.ts)  [1 worker]
Shard 3: E2E Tests (playwright)           [4 workers]
```

**Dimension 2: Module (if unit tests > 50)**
```
Shard 1a: Unit tests (webos/src/api/*)
Shard 1b: Unit tests (webos/src/shell/*)
Shard 1c: Unit tests (webos/src/apps/*)
```

**Dimension 3: Test File (for large suites)**
```
Shard N: vitest --run src/**/*.test.ts --include='src/api/**'
```

### 4.2 GitHub Actions Workflow

**File**: `.github/workflows/test.yml`

```yaml
name: Test Suite

on: [push, pull_request]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run test:run -- --reporter=json --reporter=verbose
      - name: Report coverage
        run: npm run test:coverage
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: unit-test-results
          path: coverage/

  integration-tests:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: testpass
          POSTGRES_DB: test_db
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run test:int -- --reporter=json --reporter=verbose
        env:
          DATABASE_URL: postgresql://postgres:testpass@localhost:5432/test_db
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: integration-test-results
          path: test-results/

  e2e-tests:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        shard: [1, 2, 3, 4]
        shard-total: [4]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run test:e2e -- --shard=${{ matrix.shard }}/${{ matrix.shard-total }}
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: e2e-results-shard-${{ matrix.shard }}
          path: e2e-report/

  merge-results:
    needs: [unit-tests, integration-tests, e2e-tests]
    runs-on: ubuntu-latest
    if: always()
    steps:
      - uses: actions/download-artifact@v4
      - name: Check all passed
        run: |
          if ls *-results/; then
            echo "All test results downloaded"
          else
            echo "Missing test results"
            exit 1
          fi
```

---

## 5. Flaky Test Remediation Policy

### 5.1 Detection (Automated)

Run each test 5 times. If pass rate < 80%, classify as FLAKY.

```typescript
// .claude/core/scripts/detect-flaky.js
async function detectFlaky(testFile, runs = 5) {
  const results = [];
  for (let i = 0; i < runs; i++) {
    const result = await runTest(testFile);
    results.push(result.passed);
  }
  const passRate = results.filter(p => p).length / runs;
  return passRate < 0.8;
}
```

### 5.2 Quarantine (Automated)

Flaky tests automatically:
1. Renamed to `*.flaky.test.ts` (skipped in CI)
2. Added to `.claude/Framework/quarantine/flaky-tests.json`
3. Issue created: `label:flaky-test` + root cause analysis

### 5.3 Fix Protocol

**Step 1**: Diagnose root cause.
- Timeout issue? Add `waitFor()` or increase timeout.
- Network race? Mock or use explicit await.
- Timing issue? Use event-driven assertion, not sleep.
- Order dependency? Add `beforeEach()` setup.

**Step 2**: Apply fix (no arbitrary waits).
```typescript
// BAD
await new Promise(r => setTimeout(r, 1000));

// GOOD (Vitest waitFor)
await waitFor(() => expect(element).toBeVisible(), { timeout: 5000 });
```

**Step 3**: Re-run 5 times. If pass rate >= 95%, move back to main suite.

**Step 4**: Document in commit (root cause + fix).

### 5.4 Escalation

If a test:
- Cannot be diagnosed within 30 min → escalate to `mais_qa_one`
- Affects > 3 tests → escalate to `mais_qa_two` (architecture fix required)
- Is in critical path → escalate to `mais_qa_master` (SLA violation risk)

---

## 6. Scope Matrix Alignment

| Scope | Unit | Integration | E2E | Coverage (min) | Timeline |
|-------|------|-------------|-----|----------------|----------|
| PoC | 40% | 0% | Smoke | 40% lines | <2.5h |
| MVP | 60% | 10% | 1-2 paths | 60% lines | <5h |
| MVP+ | 65% | 20% | 3-5 paths | 70% lines | <8.3h |
| Production | 70% | 25% | 8+ paths | 80% lines | <20h |
| Enterprise | 70% | 30% | 15+ paths | 85% lines | <50h |

---

## 7. Test Data & Isolation

### 7.1 Unit Tests
No external data. Use factories (zod + faker) for mock objects.

### 7.2 Integration Tests
Use database transactions + rollback in afterEach (AP-QA-INT-001).

```typescript
describe('API boundaries', () => {
  let transaction: Knex.Transaction;

  beforeEach(async () => {
    transaction = await db.transaction();
  });

  afterEach(async () => {
    await transaction?.rollback();
  });

  it('should create user', async () => {
    const response = await request(app).post('/api/users');
    // Assert response + DB SELECT
    const user = await transaction('users').where({ id: response.body.id });
    expect(user[0].email).toBe('test@example.com');
  });
});
```

### 7.3 E2E Tests
Dedicated test user account. Clean up after each test via API DELETE.

```typescript
test('user login', async ({ page }) => {
  await page.goto('/login');
  await page.fill('[data-testid=email]', 'test@example.com');
  await page.fill('[data-testid=password]', 'password');
  await page.click('[data-testid=submit]');
  await page.waitForURL('/dashboard');
  expect(page.url()).toContain('/dashboard');

  // Cleanup
  await page.context().addInitScript(() => localStorage.clear());
});
```

---

## 8. Contract & Evidence

### 8.1 Before Writing Tests
1. Document endpoint: HTTP method, path, request schema, response schema.
2. Identify side effects: DB insert/update, events, external calls.
3. List test cases: happy path + error cases.

### 8.2 During Test Execution
- **Assertion**: 1 SELECT per integration test post-Act (field-level, not just row existence).
- **Mock verification**: nock.isDone() === true after each test.
- **Teardown**: Rollback confirmed, SELECT COUNT = 0 post-afterEach.

### 8.3 Test Output Format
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

---

## 9. Quick Reference

### Run Commands

```bash
# Unit tests
npm run test -- --reporter=verbose

# Integration tests (separate config, serial)
npm run test:int -- --config vitest.int.config.ts

# E2E tests
npm run test:e2e -- --shard=1/4

# Coverage report
npm run test:coverage

# Detect flaky tests (5 runs)
npm run test:flaky -- src/**/*.test.ts

# Check pyramid distribution
npm run test:pyramid -- --report
```

### Key Files

```
.claude/core/config/coverage-thresholds.json    # Per-module targets
.claude/core/config/test-pyramid.json           # Layer distribution
.claude/core/scripts/detect-flaky.js            # Flaky test detection
.claude/core/scripts/test-pyramid-analyzer.js   # Pyramid health check
.github/workflows/test.yml                      # CI configuration
```

---

## 10. Definition of Done

- [ ] Test pyramid configured (unit 60-70%, integration 20-30%, E2E 10%)
- [ ] Vitest unit config with 60% line threshold
- [ ] Vitest integration config with 30s timeout, serial execution
- [ ] Playwright E2E config with 4 workers, screenshot on failure
- [ ] Testcontainers setup for DB integration tests
- [ ] Coverage thresholds per module defined
- [ ] GitHub Actions CI workflow with test sharding (3 dimensions)
- [ ] Flaky test detection script + quarantine automation
- [ ] Test data isolation (transactions + rollback)
- [ ] Evidence collection (test output + DB assertions)
- [ ] Escalation matrix (30 min diagnosis → escalate)

---

*MAIS+ Test Strategy v2.0 | Comprehensive Testing Framework*
*Production-Ready Quality Gates with Evidence-Driven Remediation*
