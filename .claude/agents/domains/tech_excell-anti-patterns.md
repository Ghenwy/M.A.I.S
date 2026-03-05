# Technical Excellence Anti-Patterns — MAIS+ v2.1

## AP-TECH-001: Funcion con CCN > 15
**Severity**: critical
**Description**: Cyclomatic Complexity Number >15 indica una funcion con demasiados paths de ejecucion posibles. Es extremadamente dificil de testear, mantener, y entender. Predictor de bugs.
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
  // CCN: 22 — CRITICO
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
**Action**: critical — bloquea merge, refactor obligatorio

## AP-TECH-002: Modulo con > 650 LOC
**Severity**: major
**Description**: Modulos con >650 lineas no-blank tienen multiples responsabilidades (SRP violation). Son dificiles de entender, testear, y tienen alta probabilidad de merge conflicts.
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
**Detection**: `wc -l src/**/*.ts | sort -rn | head -20` — identificar modulos >650 LOC
**Action**: major — plan de extraccion en siguiente sprint

## AP-TECH-003: Decision arquitectural sin ADR
**Severity**: major
**Description**: Decisiones arquitecturales importantes (elegir un framework, cambiar una base de datos, adoptar un patron) sin ADR se vuelven "folklore" del equipo. Cuando el autor se va, el contexto se pierde.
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
**Detection**: PRs con cambios arquitecturales sin referencia a ADR en descripcion
**Action**: major — solicitar ADR en code review antes de merge

## AP-TECH-004: `any` en TypeScript > 15% del modulo
**Severity**: major
**Description**: Exceso de `any` anula las garantias del sistema de tipos TypeScript, permitiendo errores en tiempo de ejecucion que deberian detectarse en compilacion.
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
**Action**: major — CI check: tsc --strict sin more than N any occurrences

## AP-TECH-005: Stack propuesto sin benchmark previo
**Severity**: major
**Description**: Adoptar una nueva tecnologia o patron de performance sin benchmarks es un riesgo. Los benchmarks de terceros no reflejan el workload especifico del proyecto.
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
**Detection**: revision en PRs de "cambio de stack": solicitar seccion de benchmarks en descripcion
**Action**: major — propuesta de stack sin benchmark devuelta para completar medicion

---
*MAIS+ Framework v2.1 | Technical Excellence Anti-Patterns*
