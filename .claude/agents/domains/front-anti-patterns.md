# Frontend Anti-Patterns — MAIS+ v2.1

## AP-FRONT-001: innerHTML directa sin sanitizar
**Severity**: critical
**Description**: Asignar innerHTML= directamente con contenido de usuario expone XSS attacks. Cualquier script inyectado se ejecuta en el contexto de la pagina.
**Bad example**:
```javascript
element.innerHTML = userComment; // PELIGROSO
div.innerHTML = `<span>${data.name}</span>`; // PELIGROSO si data.name es input externo
```
**Good example**:
```javascript
element.textContent = userComment; // seguro para texto plano
import DOMPurify from 'dompurify';
element.innerHTML = DOMPurify.sanitize(richContent); // seguro para HTML controlado
```
**Detection**: `grep -r "innerHTML\s*=" src/ | grep -v DOMPurify | grep -v textContent`
**Action**: critical — bloquea merge

## AP-FRONT-002: Prop drilling > 4 niveles sin Context
**Severity**: major
**Description**: Pasar props a traves de 5+ niveles de componentes intermedios que no usan los datos crea acoplamiento y dificulta el mantenimiento.
**Bad example**:
```jsx
<App user={user}><Layout user={user}><Page user={user}><Card user={user}><Avatar user={user}/></Card></Page></Layout></App>
```
**Good example**:
```jsx
const UserContext = createContext(null);
// Provider en raiz, useContext en Avatar directamente
```
**Detection**: revisar profundidad de prop chains en code review
**Action**: major — warning, requiere refactor en siguiente sprint

## AP-FRONT-003: useEffect con deps vacias pero con side effects
**Severity**: major
**Description**: useEffect(() => {...}, []) que usa valores del scope externo sin declararlos en deps crea bugs de stale closure y comportamiento inconsistente.
**Bad example**:
```javascript
useEffect(() => {
  fetchData(userId); // userId no esta en deps
}, []); // solo corre en mount, ignora cambios en userId
```
**Good example**:
```javascript
useEffect(() => {
  fetchData(userId);
}, [userId]); // re-corre cuando userId cambia
```
**Detection**: eslint react-hooks/exhaustive-deps activo
**Action**: major — CI falla con lint error

## AP-FRONT-004: Hardcoded colors fuera de design tokens
**Severity**: major
**Description**: Valores de color hardcodeados (#fff, rgb(255,0,0)) fuera del sistema de tokens rompen la consistencia del design system y dificultan el dark mode.
**Bad example**:
```css
.card { background: #ffffff; color: #1a1a1a; }
.button { background: #1E90FF; } /* aunque sea el brand color */
```
**Good example**:
```css
.card { background: var(--color-surface); color: var(--color-text-primary); }
.button { background: var(--mais-blue); }
```
**Detection**: `grep -r "color:\s*#\|background:\s*#\|rgba\|rgb(" src/` excl. tokens file
**Action**: major — bloquea PR en code review

## AP-FRONT-005: Bundle sin code-splitting por ruta
**Severity**: major
**Description**: Cargar todo el JS de la aplicacion en el bundle inicial aumenta el TTI y afecta Core Web Vitals, especialmente en mobile con conexiones lentas.
**Bad example**:
```javascript
import Dashboard from './Dashboard';
import Settings from './Settings';
import Reports from './Reports';
// Todo en el bundle inicial
```
**Good example**:
```javascript
const Dashboard = lazy(() => import('./Dashboard'));
const Settings = lazy(() => import('./Settings'));
// Cada ruta es un chunk separado bajo Suspense
```
**Detection**: bundle analyzer (vite-bundle-visualizer): chunks >700KB sin lazy
**Action**: major — medir con lighthouse antes y despues

---
*MAIS+ Framework v2.1 | Frontend Anti-Patterns*
