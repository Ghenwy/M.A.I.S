# Technical Excellence Anti-Patterns — MAIS+ v2.1

## AP-TECH-001: Function with CCN > 15
**Severity**: critical
**Description**: Cyclomatic Complexity Number >15 indicates a function with too many possible execution paths. Extremely difficult to test, maintain, and understand. A bug predictor.
**Bad example**:
```javascript
function processOrder(order) {
  if (!order) return null;
  if (order.type === 'express') {
    if (order.country === 'ES') { ... }
    else if (order.country === 'FR') { ... }
    // 12 más ramas...
  } else if (order.type === 'standard') {
    // 8 más ramas...
  }
  // CCN: 22 — CRITICAL
}
```
**Good example**:
```javascript
// Extraer funciones por responsabilidad
const expressShipping = (order) => calculateExpress(order); // CCN: 3
const standardShipping = (order) => calculateStandard(order); // CCN: 4
const shippingStrategies = { express: expressShipping, standard: standardShipping };
function processOrder(order) {
  if (!order) return null;
  return shippingStrategies[order.type]?.(order) ?? defaultShipping(order); // CCN: 3
}
```
**Detection**: `npx eslint --rule 'complexity: ["error", 15]' src/`
**Action**: critical — blocks merge, mandatory refactor

## AP-TECH-002: Module with > 650 LOC
**Severity**: major
**Description**: Modules with >650 non-blank lines have multiple responsibilities (SRP violation). They are difficult to understand, test, and have a high probability of merge conflicts.
**Bad example**:
```
UserService.ts: 1200 lines (handles auth, profile, permissions, notifications, billing)
```
**Good example**:
```
UserAuthService.ts: ~200 lines (solo autenticacion)
UserProfileService.ts: ~180 lines (solo perfil)
UserPermissionsService.ts: ~150 lines (solo permisos)
```
**Detection**: `wc -l src/**/*.ts | sort -rn | head -20` — identify modules >650 LOC
**Action**: major — extraction plan in next sprint

## AP-TECH-003: Architectural decision without ADR
**Severity**: major
**Description**: Important architectural decisions (choosing a framework, changing a database, adopting a pattern) without ADR become team 'folklore'. When the author leaves, the context is lost.
**Bad example**:
```
# Commit message: switch from REST to GraphQL
# Sin ADR, sin contexto, sin alternativas consideradas
```
**Good example**:
```
# ADR-007: Switch from REST to GraphQL
Context: Multiple clients (web, mobile) with different data needs causing overfetching
Decision: Adopt Apollo GraphQL
Alternatives considered: REST + BFF, JSON:API, tRPC
Consequences: Learning curve, tooling investment, improved client flexibility
```
**Detection**: PRs with architectural changes without ADR reference in description
**Action**: major — request ADR in code review before merge

## AP-TECH-004: `any` in TypeScript > 15% of module
**Severity**: major
**Description**: Excess `any` nullifies the TypeScript type system guarantees, allowing runtime errors that should be caught at compilation.
**Bad example**:
```typescript
function processData(data: any): any { // any pierde todas las garantias
  const result: any = transformData(data);
  return result.value as any; // cast innecesario
}
```
**Good example**:
```typescript
interface InputData { id: number; name: string; }
interface OutputData { id: number; displayName: string; }
function processData(data: InputData): OutputData {
  return { id: data.id, displayName: data.name.toUpperCase() };
}
```
**Detection**: `grep -c ": any\|as any\|<any>" src/module.ts` / total_lines * 0.15
**Action**: major — CI check: tsc --strict with no more than N any occurrences

## AP-TECH-005: Stack proposed without prior benchmark
**Severity**: major
**Description**: Adopting a new technology or performance pattern without benchmarks is a risk. Third-party benchmarks do not reflect the project's specific workload.
**Bad example**:
```
Propuesta: migrar a Bun porque "es 3x mas rapido que Node"
// Sin medir el workload actual, sin benchmark en el proyecto
```
**Good example**:
```
Propuesta: migrar a Bun
Benchmark realizado: [fecha]
  - Endpoint /api/orders: 1200 req/s (Node) vs 2100 req/s (Bun) en nuestro workload
  - Memory: 180MB (Node) vs 145MB (Bun) bajo carga equivalente
  - Herramienta: autocannon con 100 conexiones concurrentes, 30s
  - Hardware: mismo servidor de staging
Decision: adoptar Bun (75% mejora en throughput verificada)
```
**Detection**: review in PRs of 'stack change': request benchmarks section in description
**Action**: major — stack proposal without benchmark returned to complete measurement

---
*MAIS+ Framework v2.1 | Technical Excellence Anti-Patterns*
