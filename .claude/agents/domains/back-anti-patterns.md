# Backend Anti-Patterns — MAIS+ v2.1

## AP-BACK-001: String concatenation en SQL
**Severity**: critical
**Description**: Concatenar input de usuario en queries SQL permite SQL injection, uno de los vectores de ataque mas criticos y comunes (OWASP A03).
**Bad example**:
```javascript
const query = `SELECT * FROM users WHERE id = ${userId}`; // CRITICO
db.query("SELECT * FROM products WHERE name = '" + name + "'"); // CRITICO
```
**Good example**:
```javascript
const query = 'SELECT * FROM users WHERE id = $1';
db.query(query, [userId]); // parametrizado
// O via ORM: User.findById(userId) // ORM protege automaticamente
```
**Detection**: `grep -rE "query\s*[+=]\s*['\`].*\$\{" src/` o similar
**Action**: critical — bloquea merge inmediatamente, security review obligatorio

## AP-BACK-002: Sin timeout en llamadas externas
**Severity**: critical
**Description**: HTTP calls sin timeout pueden bloquear el thread/worker indefinidamente, causando resource exhaustion y cascading failures cuando un servicio downstream es lento.
**Bad example**:
```javascript
const response = await fetch(externalUrl); // sin timeout
axios.get(url); // sin timeout configurado
```
**Good example**:
```javascript
const response = await fetch(externalUrl, {
  signal: AbortSignal.timeout(30000) // 30s timeout
});
axios.create({ timeout: 30000 }); // configurado en instancia
```
**Detection**: `grep -r "fetch(" src/ | grep -v timeout` / `grep -r "axios.get(" | grep -v timeout`
**Action**: critical — bloquea merge

## AP-BACK-003: Credenciales hardcodeadas en codigo fuente
**Severity**: critical
**Description**: Credenciales, tokens, o API keys en codigo fuente son expuestos en git history y repositorios, incluso si se eliminan despues.
**Bad example**:
```javascript
const DB_PASSWORD = "mypassword123"; // CRITICO
const API_KEY = "sk-abc123xyz"; // CRITICO
```
**Good example**:
```javascript
const DB_PASSWORD = process.env.DB_PASSWORD; // desde env var
// En settings.local.json (gitignored) para desarrollo local
```
**Detection**: `grep -rE "(password|secret|api_key|token)\s*=\s*['\"][^'\"]{8,}" src/`
**Action**: critical — revocar credencial inmediatamente, rotar y actualizar

## AP-BACK-004: Catch vacio
**Severity**: major
**Description**: `catch(e){}` o `except: pass` traga silenciosamente errores, haciendo imposible diagnosticar problemas en produccion y ocultando bugs.
**Bad example**:
```javascript
try {
  await processOrder(data);
} catch(e) {} // el error desaparece
```
**Good example**:
```javascript
try {
  await processOrder(data);
} catch(e) {
  logger.error({ err: e, correlationId }, 'Order processing failed');
  throw new ProcessingError('Order failed', { cause: e });
}
```
**Detection**: `grep -rn "catch\s*(e\|err\|error\)?\s*{}" src/` o `except:\s*pass`
**Action**: major — warning + comentario de code review requerido

## AP-BACK-005: Sin health endpoint en servicios
**Severity**: major
**Description**: Servicios sin /health endpoint no pueden ser monitoreados por load balancers, container orchestrators (k8s), o health checkers, impidiendo deteccion de fallos.
**Bad example**:
```javascript
// Solo rutas de negocio, sin /health ni /ready
app.get('/api/users', ...);
```
**Good example**:
```javascript
app.get('/health', (req, res) => {
  res.json({ status: 'ok', version: process.env.APP_VERSION, uptime: process.uptime() });
});
app.get('/ready', async (req, res) => {
  const dbOk = await checkDatabase();
  res.status(dbOk ? 200 : 503).json({ status: dbOk ? 'ready' : 'not_ready' });
});
```
**Detection**: `grep -r "app.get('/health'" src/` — ausencia = anti-pattern
**Action**: major — requerido antes de deploy a produccion

---
*MAIS+ Framework v2.1 | Backend Anti-Patterns*
