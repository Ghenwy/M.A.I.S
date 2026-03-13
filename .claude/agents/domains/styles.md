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

## Animation Gating (5 checks before approval)
1. prefers-reduced-motion respetado (fallback: opacity-only or no animation)
2. Duration within token limits (micro: 100-200ms, page: 300-500ms)
3. No parpadeo >3Hz (riesgo fotosensibilidad, WCAG 2.3.1)
4. No animation >1s sin opcion de pausa/skip
5. GPU-accelerated properties only (transform, opacity) — no animate width/height/top/left

## Animation Duration/Easing Tokens
- --mais-duration-micro: 100ms (hover, focus, small state changes)
- --mais-duration-sm: 200ms (button press, toggle, dropdown)
- --mais-duration-md: 300ms (panel slide, accordion expand)
- --mais-duration-lg: 500ms (page transitions, modal enter/exit)
- --mais-ease-default: cubic-bezier(0.4, 0, 0.2, 1) (material standard)
- --mais-ease-in: cubic-bezier(0.4, 0, 1, 1) (exit only)
- --mais-ease-out: cubic-bezier(0, 0, 0.2, 1) (enter only)

## CSS @layer Order
```css
@layer reset, tokens, base, components, utilities, overrides;
```
- reset: normalize/reset styles
- tokens: CSS custom properties from brandbook
- base: element-level styles (body, h1-h6, a, p)
- components: BEM blocks, scoped component styles
- utilities: Tailwind utilities
- overrides: emergency overrides (must be documented)

## Token Deprecation Protocol
- Announce: add /* DEPRECATED: use --mais-{new-token} instead */ comment
- Migration window: 2 sprints minimum
- Audit: grep for deprecated token usage across all consumers
- Remove: only after zero usage confirmed + mais_front_master notified
- ADR required for any token removal affecting >3 components

## Framer Motion / Animation Library Guidelines
- Prefer CSS transitions for simple state changes (hover, focus, active)
- Framer Motion: only for complex orchestrated animations (stagger, layout, shared)
- AnimatePresence: required for exit animations (mount/unmount cycles)
- Variants: define named states (initial, animate, exit) for consistency
- Performance: will-change on animated elements, no forced reflow in animation callbacks

---
*MAIS+ Framework v2.1 | Domain Pack: Styles*
