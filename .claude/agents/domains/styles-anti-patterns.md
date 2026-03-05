# Styles Anti-Patterns — MAIS+ v2.1

## AP-STY-001: Color hardcodeado fuera de design tokens
**Severity**: critical
**Description**: Valores de color hardcodeados fuera del sistema de tokens rompen la consistencia visual, dificultan el dark mode, y hacen imposible mantener el brandbook actualizado.
**Bad example**:
```css
.card { background: #ffffff; border: 1px solid #e2e8f0; }
.button { background: #1E90FF; } /* incluso si es el brand color */
```
```jsx
<div style={{ color: '#0B0B45', fontSize: 14 }} />
```
**Good example**:
```css
.card { background: var(--color-surface); border: 1px solid var(--color-border); }
.button { background: var(--mais-blue); }
```
**Detection**: `grep -rn "color:\s*#\|background:\s*#\|border.*#[0-9a-f]" src/` excl. tokens file
**Action**: critical — bloquea merge. Mover a token primero.

## AP-STY-002: Font-family no del brandbook
**Severity**: critical
**Description**: Usar tipografias no autorizadas (Inter, Roboto, Arial, system-ui) en lugar de las del brandbook MAIS+ (Clash Display, Satoshi, Cormorant Garamond, DM Sans) viola la identidad de marca.
**Bad example**:
```css
body { font-family: 'Inter', sans-serif; }
h1 { font-family: 'Roboto', Arial, sans-serif; }
```
**Good example**:
```css
body { font-family: var(--font-satoshi), sans-serif; }
h1 { font-family: var(--font-clash-display), sans-serif; }
```
**Detection**: `grep -rn "font-family" src/ | grep -iE "inter|roboto|arial|helvetica|system-ui"`
**Action**: critical — bloquea merge en production builds

## AP-STY-003: !important en CSS de componentes
**Severity**: major
**Description**: !important en estilos de componentes crea especificidad impossible de override, hace el debug de cascada CSS extremadamente dificil, y es señal de arquitectura CSS rota.
**Bad example**:
```css
.component-button {
  background: var(--mais-blue) !important;
  color: white !important;
}
```
**Good example**:
```css
/* Aumentar especificidad en lugar de usar !important */
.theme-default .component-button {
  background: var(--mais-blue);
  color: white;
}
/* O usar CSS layers (@layer) para control de cascada */
```
**Detection**: `grep -rn "!important" src/styles/` excl. reset CSS y tokens globales
**Action**: major — warning + documentar justificacion si inevitablemente necesario

## AP-STY-004: Dark mode sin validacion de contraste WCAG
**Severity**: major
**Description**: Implementar dark mode sin verificar ratios de contraste WCAG 2.1 AA puede resultar en texto ilegible y violaciones de accesibilidad. Los colores que funcionan en light mode frecuentemente fallan en dark.
**Bad example**:
```css
[data-theme="dark"] {
  --color-text: #888888; /* contraste ~3:1 sobre #000000 — insuficiente */
  --color-surface: #111111;
}
/* nunca verificado con herramienta de contraste */
```
**Good example**:
```css
[data-theme="dark"] {
  --color-text: #E2E8F0; /* contraste 12.6:1 sobre #111111 — WCAG AAA */
  --color-surface: #1A202C;
}
/* verificado con axe-core o lighthouse en modo dark */
```
**Detection**: revision manual con lighthouse en dark mode / axe-core automated scan
**Action**: major — dark mode requiere lighthouse a11y score >=90 en ambos modes

## AP-STY-005: Z-index hardcodeado sin sistema
**Severity**: minor
**Description**: Z-index valores numericos arbitrarios (z-index: 9999) crean conflictos entre componentes y hacen imposible predecir el stacking order sin inspeccionar el DOM.
**Bad example**:
```css
.modal { z-index: 9999; }
.dropdown { z-index: 100; }
.tooltip { z-index: 99999; } /* mas que el modal, no intencional */
```
**Good example**:
```css
/* Sistema de capas en tokens */
:root {
  --z-base: 0; --z-dropdown: 100; --z-sticky: 200;
  --z-modal-backdrop: 300; --z-modal: 400; --z-toast: 500; --z-tooltip: 600;
}
.modal { z-index: var(--z-modal); }
.tooltip { z-index: var(--z-tooltip); }
```
**Detection**: `grep -rn "z-index:\s*[0-9]" src/styles/` excl. tokens file
**Action**: minor — advisory, refactor al implementar feature de stacking nueva

---
*MAIS+ Framework v2.1 | Styles Anti-Patterns*
