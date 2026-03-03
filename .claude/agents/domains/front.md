# Domain Pack: Frontend — MAIS+ v2.1

## Stack Core
React 18+ / Vue 3 / Angular 17+ | TypeScript strict | Vite / Next.js | Tailwind CSS v4

## React Patterns
- Composition pattern: prefer compound components over prop drilling
- Custom hooks para logic reutilizable: useXxx naming convention
- Context solo para state compartido cross-tree (>4 niveles)
- Suspense + lazy() obligatorio en code-splitting por ruta
- React.memo y useMemo para listas grandes y handlers estables como props

## Bundle Budgets (RCT-BUNDLE-001)
- Per route: <=700 KB JS (gzipped <200KB), <=200 KB CSS-in-JS
- Images: WebP/AVIF con width+height declarados, no layout shift
- Core Web Vitals targets: LCP <2.5s, FID <100ms, CLS <0.1

## Tailwind CSS v4 Conventions
- Design tokens via @theme: solo variables CSS del brandbook MAIS+
- No hardcoded colors/spacing fuera de @theme tokens (AP-FRONT-004 violation)
- Dark mode: prefers-color-scheme + class="dark" toggle

## Component Anti-patterns (referencia)
- ver front-anti-patterns.md para lista completa
- Critical: innerHTML directa (AP-FRONT-001), bundle sin code-splitting (AP-FRONT-005)

## A11y Standards (WCAG 2.1 AA)
- Semantic HTML: button, nav, main, article, form, dialog correctos
- aria-* solo cuando semantic HTML es insuficiente
- Focus visible: outline nunca eliminado, skip-to-main presente
- Color contrast ratio: >=4.5:1 texto normal, >=3:1 texto grande
- Keyboard navigation: tab order logico, Escape cierra modales

## Vitest/Jest Patterns
- describe('ComponentName') + it('should [behavior] when [condition]')
- render() de @testing-library/react, no enzyme
- userEvent sobre fireEvent para interacciones
- No snapshot en logica de negocio

## Fonts MAIS+ Brandbook
- Clash Display, Satoshi, Cormorant Garamond, DM Sans
- PROHIBIDO: Inter, Roboto, Arial, system-ui como fuente principal

---
*MAIS+ Framework v2.1 | Domain Pack: Frontend*
