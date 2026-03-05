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

---
*MAIS+ Framework v2.1 | Domain Pack: QA*
