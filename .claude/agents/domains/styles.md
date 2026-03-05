# Domain Pack: Styles — MAIS+ v2.1

## MAIS+ Brandbook (fuente: .claude/core/brandBook/MAIS-brandbook.md)

### Product UI Tokens
- mais-navy: #0B0B45 (background primario oscuro)
- mais-blue: #1E90FF (accent/CTA principal)
- Tipografias AUTORIZADAS: Clash Display (headings), Satoshi (body), Cormorant Garamond (display/editorial), DM Sans (UI/labels)
- PROHIBIDO: Inter, Roboto, Arial, Helvetica como fuente principal

### Design Tokens Architecture
- CSS Custom Properties via @theme en Tailwind v4
- NUNCA hardcodear colores fuera de tokens (AP-STY-001 critical)
- NUNCA usar font-family no del brandbook (AP-STY-002 critical)
- Spacing scale: 4px base (0.25rem), escala: 4/8/12/16/24/32/48/64/96
- Border radius: sm=4px, md=8px, lg=12px, xl=16px, full=9999px

## CSS Architecture
- BEM para CSS vanilla: .block__element--modifier
- CSS-in-JS (emotion/styled-components): scopeado al componente, sin globals
- No !important en CSS de componentes (AP-STY-003 major)
- Z-index: sistema de capas nombradas — no hardcoded (AP-STY-005 minor)

### Z-Index System (referencia)
- base: 0 | dropdown: 100 | sticky: 200 | modal-backdrop: 300 | modal: 400 | toast: 500 | tooltip: 600

## Dark Mode QA
- Siempre testear en ambos modes antes de merge
- Contraste WCAG 2.1 AA en dark mode: >=4.5:1 para texto (AP-STY-004 major)
- prefers-color-scheme: respetado por defecto, toggle de clase opcional
- No asumir que dark mode "funciona" porque los tokens existen

## WCAG 2.1 AA Compliance
- Color contrast ratio: >=4.5:1 texto normal, >=3:1 texto grande (18pt/14pt bold)
- Herramientas: axe-core, lighthouse, contrast-ratio.com
- No transmitir informacion SOLO mediante color (usar icono + color + texto)
- Focus indicators: outline visible, no eliminado con outline: none sin reemplazo

## Animation & Motion
- prefers-reduced-motion: OBLIGATORIO respetar en todas las animaciones
- Timing: micro-interactions 100-200ms, page transitions 300-500ms
- No animaciones de mas de 1s sin pausa/skip option
- Parpadeo >3Hz: PROHIBIDO (riesgo fotosensibilidad)

## Stylelint Configuration
- stylelint-config-standard + stylelint-config-tailwindcss
- no-invalid-at-rules: error | color-no-invalid-hex: error
- declaration-no-important: warning (usar en MAIS+ tokens solamente si necesario)

---
*MAIS+ Framework v2.1 | Domain Pack: Styles*
