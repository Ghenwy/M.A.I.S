# Security Anti-Patterns — MAIS+ v2.1

## AP-SEC-001: eval() con input de usuario
**Severity**: critical
**Description**: eval(), new Function(), exec() con input de usuario permiten Remote Code Execution (RCE). No hay sanitizacion suficientemente segura para estos patrones.
**Bad example**:
```javascript
eval(userInput); // RCE inmediato
new Function('return ' + userCode)(); // RCE
exec(`convert ${filename}`); // Command injection si filename no sanitizado
```
**Good example**:
```javascript
// No hay alternativa segura: redisenar para no requerir eval()
// Si necesitas ejecutar formulas: usar math.js o similar con sandbox
// Si necesitas ejecutar scripts: usar VM2 con permisos restringidos y timeout
```
**Detection**: `grep -rn "eval(\|new Function(\|exec(" src/ | grep -v "// safe\|test\|spec"`
**Action**: critical — bloquea merge, security review obligatorio, posible CVE

## AP-SEC-002: ssl_verify=False / certificate bypass
**Severity**: critical
**Description**: Deshabilitar verificacion SSL permite Man-in-The-Middle attacks. Frecuentemente introducido en desarrollo y olvidado en produccion.
**Bad example**:
```python
requests.get(url, verify=False) # CRITICO
```
```javascript
const agent = new https.Agent({ rejectUnauthorized: false }); // CRITICO
```
**Good example**:
```python
requests.get(url) # verifica por defecto
requests.get(url, verify='/path/to/ca-bundle.crt') # CA personalizada
```
**Detection**: `grep -rn "verify=False\|rejectUnauthorized.*false\|insecureHTTPParser" src/`
**Action**: critical — bloquea merge, si es necesario CA custom: documentar y justificar

## AP-SEC-003: Secrets en variables de entorno sin .gitignore
**Severity**: critical
**Description**: Archivos .env con valores reales subidos al repositorio exponen credenciales. Incluso si se eliminan luego, permanecen en el git history.
**Bad example**:
```bash
# .env en el repo sin .gitignore
DATABASE_URL=postgresql://user:password@prod-db.example.com/mydb
JWT_SECRET=super-secret-key-dont-share
```
**Good example**:
```bash
# .gitignore incluye: .env, .env.local, .env.production, settings.local.json
# settings.template.json en el repo con placeholders:
DATABASE_URL=postgresql://user:PLACEHOLDER@PLACEHOLDER/PLACEHOLDER
```
**Detection**: `git ls-files | grep ".env"` — cualquier .env en el index es el anti-pattern
**Action**: critical — revocar credenciales inmediatamente, purgar del git history con git-filter-repo

## AP-SEC-004: JWT sin expiracion configurada
**Severity**: critical
**Description**: JWTs sin exp (expiration) son tokens eternos: si son robados, son validos para siempre. No hay mecanismo de invalidacion posible.
**Bad example**:
```javascript
const token = jwt.sign({ userId: user.id }, secret); // sin exp
// Token valido indefinidamente si se roba
```
**Good example**:
```javascript
const token = jwt.sign({ userId: user.id }, secret, { expiresIn: '1h' });
const refreshToken = jwt.sign({ userId: user.id }, refreshSecret, { expiresIn: '7d' });
```
**Detection**: `grep -rn "jwt.sign(" src/ | grep -v expiresIn`
**Action**: critical — todos los tokens deben tener exp

## AP-SEC-005: CORS wildcard en produccion
**Severity**: major
**Description**: `Access-Control-Allow-Origin: *` permite que cualquier dominio haga requests autenticados a la API, facilitando CSRF y exfiltracion de datos.
**Bad example**:
```javascript
app.use(cors({ origin: '*' })); // permite todos los origenes
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*'); // wildcard
});
```
**Good example**:
```javascript
app.use(cors({
  origin: ['https://app.mais.dev', 'https://staging.mais.dev'],
  credentials: true
}));
```
**Detection**: `grep -rn "origin.*'\*'" src/` / `grep -rn "Allow-Origin.*\*" src/`
**Action**: major — en produccion: bloquea deploy. En desarrollo: warning

---
*MAIS+ Framework v2.1 | Security Anti-Patterns*
