# QA Anti-Patterns — MAIS+ v2.1

## AP-QA-001: Trivial assert
**Severity**: critical
**Description**: Assertions que siempre pasan no validan nada. Inflan las metricas de coverage sin proporcionar valor real y dan falsa confianza en la calidad del codigo.
**Bad example**:
```javascript
it('should work', () => {
  expect(true).toBe(true); // invalido
  expect(1).toBeDefined(); // invalido
  const result = processData(input);
  expect(result).toBeDefined(); // demasiado debil
});
```
**Good example**:
```javascript
it('should return transformed data with correct keys', () => {
  const result = processData({ id: 1, name: 'test' });
  expect(result.id).toBe(1);
  expect(result.displayName).toBe('TEST'); // assertion real del comportamiento
});
```
**Detection**: `grep -rn "expect(true)\|expect(false)\|expect(1).toBeDefined\|expect(result).toBeDefined" tests/`
**Action**: critical — bloquea merge, requiere assertions reales

## AP-QA-002: Snapshot tests en logica de negocio
**Severity**: major
**Description**: Snapshots para logica de negocio crean tests fragiles que fallan con cualquier cambio de formato, obligan a actualizar el snapshot en lugar de entender el cambio, y oscurecen la intencion del test.
**Bad example**:
```javascript
it('should calculate discount', () => {
  const result = calculateDiscount(100, 0.2);
  expect(result).toMatchSnapshot(); // un numero deberia tener assertion directa
});
```
**Good example**:
```javascript
it('should apply 20% discount to price', () => {
  expect(calculateDiscount(100, 0.2)).toBe(80);
  expect(calculateDiscount(50, 0.1)).toBe(45);
});
```
**Detection**: `grep -rn "toMatchSnapshot\|toMatchInlineSnapshot" tests/` en archivos de logica
**Action**: major — usar snapshots solo para UI rendering, no para valores calculados

## AP-QA-003: Estado mutable compartido entre tests
**Severity**: critical
**Description**: Variables globales o estado compartido entre tests causa order-dependence y flakiness. Un test que pasa solo si se ejecuta despues de otro es un bug.
**Bad example**:
```javascript
let db = createDatabase(); // compartido entre todos los tests
describe('UserService', () => {
  it('creates user', () => { db.insert(user); }); // modifica el estado compartido
  it('finds user', () => { db.find(user.id); }); // depende del test anterior
});
```
**Good example**:
```javascript
describe('UserService', () => {
  let db;
  beforeEach(() => { db = createDatabase(); }); // fresco en cada test
  afterEach(() => { db.clear(); }); // limpieza
});
```
**Detection**: variables declaradas fuera de describe() con mutaciones dentro de it()
**Action**: critical — causa flakiness, bloquea merge

## AP-QA-004: Tests que dependen de orden de ejecucion
**Severity**: major
**Description**: Tests que solo pasan en un orden especifico indican estado compartido implicito. Estos tests se rompen al paralelizar o al cambiar el orden de ejecucion.
**Bad example**:
```javascript
// test_1 crea el recurso, test_2 lo usa, test_3 lo borra
// si se ejecutan en otro orden, todos fallan
```
**Good example**:
```javascript
// Cada test es self-contained: crea, usa y limpia su propio estado
```
**Detection**: ejecutar tests en orden aleatorio (`--randomize` en Jest) y verificar que pasan
**Action**: major — fix antes de merge a main

## AP-QA-005: Flaky test en main branch
**Severity**: critical
**Description**: Un test que falla intermitentemente erosiona la confianza en el CI, lleva a ignorar fallos reales, y bloquea el pipeline de manera no determinista.
**Bad example**:
```javascript
it('should complete within timeout', async () => {
  // Depende del tiempo de respuesta de un servicio externo real
  const result = await fetch('https://api.external.com/data');
  expect(result.status).toBe(200);
});
```
**Good example**:
```javascript
it('should handle API response', async () => {
  mockFetch.mockResolvedValue({ status: 200, data: { id: 1 } });
  const result = await apiClient.getData();
  expect(result.id).toBe(1);
});
```
**Detection**: ejecutar suite 3 veces y verificar que el mismo test falla en ejecuciones distintas
**Action**: critical — zero tolerance en main branch, fix inmediato o skip con tracking issue

---
*MAIS+ Framework v2.1 | QA Anti-Patterns*
