# Styles Anti-Patterns — MAIS+ v2.1

## AP-STY-001: Hardcoded color outside design tokens
**Severity**: critical
**Description**: Hardcoded color values outside the token system break visual consistency, make dark mode difficult, and make it impossible to keep the brandbook updated.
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
**Action**: critical — blocks merge. Move to token first.

## AP-STY-002: Font-family not from brandbook
**Severity**: critical
**Description**: Using unauthorized typefaces (Inter, Roboto, Arial, system-ui) instead of MAIS+ brandbook typefaces (Clash Display, Satoshi, Cormorant Garamond, DM Sans) violates brand identity.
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
**Action**: critical — blocks merge in production builds

## AP-STY-003: !important in component CSS
**Severity**: major
**Description**: !important in component styles creates specificity impossible to override, makes CSS cascade debugging extremely difficult, and signals broken CSS architecture.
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
**Detection**: `grep -rn "!important" src/styles/` excl. reset CSS and global tokens
**Action**: major — warning + document justification if unavoidably necessary

## AP-STY-004: Dark mode without WCAG contrast validation
**Severity**: major
**Description**: Implementing dark mode without verifying WCAG 2.1 AA contrast ratios can result in unreadable text and accessibility violations. Colors that work in light mode frequently fail in dark.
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
**Detection**: manual review with lighthouse in dark mode / axe-core automated scan
**Action**: major — dark mode requires lighthouse a11y score >=90 in both modes

## AP-STY-005: Hardcoded z-index without a system
**Severity**: minor
**Description**: Arbitrary numeric z-index values (z-index: 9999) create conflicts between components and make it impossible to predict the stacking order without inspecting the DOM.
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
**Action**: minor — advisory, refactor when implementing new stacking feature

---
*MAIS+ Framework v2.1 | Styles Anti-Patterns*
