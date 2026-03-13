# Domain Pack: QA — MAIS+ v2.1

## Test Pyramid Distribution
- Unit: 60-70% | no network, no DB, no FS — pure logic only
- Integration: 20-30% | real/simulated infra, system boundaries
- E2E: 10% | critical user paths only, Playwright preferred

## Coverage Thresholds (fuente: testing.yaml)
- Lines: min 40%, target 60%
- Branch: min 25%
- Mutation score: min 10%
- Todos los SUCCESS_CRITERIA validados antes de marcar COMPLETED

## BDD Format (OBLIGATORIO)
describe('context') + it('should [behavior] when [condition]')
AAA pattern: // Arrange — // Act — // Assert

## Test Quality Rules
- Min 1 assertion real por test (AP-QA-001: expect(true).toBe(true) PROHIBIDO)
- No snapshots en logica de negocio (AP-QA-002)
- No shared mutable state entre tests (AP-QA-003)
- No tests que dependen de orden de ejecucion (AP-QA-004)
- Zero flaky tests en main branch (AP-QA-005)

## Mocking Strategy
- Mocks SOLO para I/O externo: network, DB, filesystem, time
- Verificar mock interactions: call count, args, order
- Integration tests: prefer real infra via testcontainers o local services
- No mock de logica interna del modulo bajo test

## E2E con Playwright
- page.getByRole(), page.getByLabel() — no selectores CSS fragiles
- Before each: state limpio (fresh user, clear DB si necesario)
- Timeout por test: 30s. Si falla por timeout: investiga, no incrementes timeout
- Visual testing: solo para UI critica con threshold >=0.01

## Error Path Coverage
- Cada caso de uso critico: minimo 1 test de error/timeout path
- Test de 400/401/403/404/500 responses en APIs
- Circuit breaker / retry logic: siempre testeado con mock de fallo

## Test Isolation
- beforeEach/afterEach para setup y teardown
- No variables globales entre tests
- DB tests: transacciones rollback-on-cleanup

## BDD Enforcement Details
- describe: noun (component/module/function name)
- context/describe nested: prepositional phrase ("when logged in", "with invalid input")
- it: "should [verb] [expected outcome] when [condition]"
- Bad: it('works') / it('test 1') / it('should be correct')
- Good: it('should return 404 when user does not exist')
- AAA separation: blank line between Arrange, Act, Assert blocks

## Test Data Management
- Factories: faker.js / @faker-js/faker for realistic data generation
- Factory pattern: createUser({ overrides }) returns complete valid entity
- No hardcoded IDs, emails, or dates in test data (fragile, order-dependent)
- Fixtures: JSON files for complex structures, co-located with tests
- Sensitive data: NEVER use real PII in fixtures (AP-QA-006 violation)

## Mutation Score Governance
- Min threshold: 10% (baseline for critical modules)
- Target: 25% for core business logic
- Tools: stryker-mutator (JS/TS), mutmut (Python)
- Low mutation score indicates: tests pass but do not actually verify behavior
- Review: quarterly mutation score trend per domain

## E2E Timing Gate
- Max suite duration: 15min total. If exceeded: investigate, do not increase timeout
- Individual test timeout: 30s (Playwright default). Override only with documented reason
- Parallel execution: --workers=4 minimum for CI pipeline
- Flaky threshold: test failing >2% of runs = quarantine immediately
- CI gate: E2E suite must pass 3/3 consecutive runs before un-quarantine

## QA Governance Metrics (tracked monthly)
- Coverage trend: lines/branch/mutation per domain (must be non-decreasing)
- Flaky test count: target zero on main branch
- Pyramid balance: unit/integration/E2E ratio (alert if deviation >15 points)
- Test execution time: total suite duration trend (alert if >10% increase)
- Bug escape rate: production bugs found after QA pass (target: decreasing trend)

---
*MAIS+ Framework v2.1 | Domain Pack: QA*
