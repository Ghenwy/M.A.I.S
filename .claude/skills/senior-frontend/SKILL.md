---
name: senior-frontend
version: 2.0
description: Use when/Usar cuando you need a production frontend review for a11y, performance, and component health.
model: opus
color: blue
---

## IA-First Contract

| Aspecto | Valor |
|---------|-------|
| **Inputs** | codebase target, mode (a11y / performance / components / design-system), optional PR diff |
| **Outputs** | a11y-report.json, performance-report.json, component-health.json, design-system-audit.json |
| **Quality Gates** | LINT, BUILD, UNIT |
| **Error Codes** | FRONT-NO-SCOPE: scope not provided / FRONT-NO-EVIDENCE: no files to analyze / FRONT-A11Y-FAIL: accessibility threshold not met / FRONT-PERF-BUDGET: bundle size exceeded |

# Senior Frontend v2.0

Production-ready frontend toolkit with living architecture analysis, design system integration, performance profiling, and accessibility automation.

## ACTIVACION
- **Keywords**: frontend, react, nextjs, component, props, state, bundle, performance, accesibilidad, a11y, typescript
- **Triggers**: componente lento, bundle grande, re-render, accesibilidad, dead code, test generator, import organizer, componente repetitivo
- **Files**: `**/*.tsx`, `**/*.jsx`, `**/components/**`, `**/pages/**`, `package.json`, `tsconfig.json`
- **Commands**: `/mais_executor`, `/mais_analyst_debug`, `/mais_analyst_debug`

## REGLAS CRITICAS
- `FRNT-ARCH-NO-STRUCTURE`: No estructura detectable
- `FRNT-DEBT-GIANT-COMP`: >500 LOC o >10 props
- `FRNT-DEBT-PROP-DRILLING`: Prop drilling >3 niveles
- `FRNT-PERF-UNNECESSARY-RENDER`: Re-render innecesario
- `FRNT-PERF-BUNDLE-BLOAT`: Bundle >200KB (gzip)
- `FRNT-A11Y-CONTRAST-FAIL`: Contraste insuficiente
- `FRNT-A11Y-MISSING-ARIA`: ARIA label faltante
- `FRNT-DEAD-COMPONENT`: Componente sin imports
- `FRNT-IMPORT-CHAOS`: Imports no organizados

## WORKFLOW
**F1**: AST parsing + component graph → arquitectura viva
**F2**: Performance profiling (re-renders, bundle, layout thrash)
**F3**: A11y audit + dead code + test/story generation
**F4**: Scaffolder + import organizer + CI integration

## OUTPUT
```
.claude/Framework/DocContratos/Frontend/
- living-oracle.json (arquitectura viva)
- debt-tracker.json (deuda cuantificada)
- performance-report.json (cuellos botella)
- a11y-findings.json (violaciones WCAG)
- dead-code-report.json (componentes unused)
- test-coverage.json (tests generados)
- import-report.json (imports organizados)
```

---

## CAPACIDADES V2.0

### 1. Living Frontend Oracle (Component Architecture Runtime Analysis)

**QUE**: Mapa arquitectonico vivo desde AST + imports/refs + props flow. Componentes, boundaries, integraciones, debt detection. Evoluciona con cada cambio.

**USAR**: `/frontend-oracle <project>` → vistas Triage (30s), Standard (5min), Deep (on-demand). Detecta drift arquitectural.

**OUTPUT**: `living-oracle.json`, `architecture-triage.html`, `drift-report.json`

**CALIDAD**: >70% accuracy. 95% reduccion tiempo (6-30 hrs → 5-10 min). Soporta React, NextJS, TypeScript.

**ERRORS**:
- `FRNT-ORACLE-PARSE-FAIL`: Error parseando AST
- `FRNT-ORACLE-NO-STRUCTURE`: No hay estructura clara
- `FRNT-ORACLE-PROP-DRILLING`: Prop drilling detectado
- `FRNT-ORACLE-GIANT-COMPONENT`: >500 LOC o >10 props
- `FRNT-ORACLE-CIRCULAR-DEPS`: Dependencias circulares
- `FRNT-ORACLE-CONFIDENCE-LOW`: Confianza <60%

**UMBRALS**:
- Confidence: 60% (low), 80% (good), 95% (excellent)
- Max elementos triage: 25
- Timeout: 20min (<50k LOC)
- Drift threshold: 5% cambios significativos

---

### 2. Component Scaffolder (Design System Integration)

**QUE**: Generador de componentes que entiende design tokens del proyecto. Input: nombre + props → scaffold completo (TSX, tests, stories, styles) siguiendo cleanCode.

**USAR**: `/scaffold-component <name> [options]` → genera componente con types, tests, stories, styles. Usa tokens del design system.

**OUTPUT**: `ComponentName.tsx`, `ComponentName.test.tsx`, `ComponentName.stories.tsx`, `ComponentName.module.css`

**CALIDAD**: >90% codigo utilizable sin modificaciones. 10x mas rapido (30-60 min → 2-5 min).

**ERRORS**:
- `FRNT-SCAFF-NAME-INVALID`: Nombre invalido
- `FRNT-SCAFF-TOKENS-MISSING`: Design tokens no encontrados
- `FRNT-SCAFF-TEMPLATE-FAIL`: Error en template
- `FRNT-SCAFF-COMPILE-FAIL`: Codigo generado no compila
- `FRNT-SCAFF-OVERWRITE`: Componente ya existe

**UMBRALS**:
- Max props: 10 (warning), 15 (error)
- Template coverage: 95%+ scaffolding exitoso
- Compile rate: >95% debe compilar sin cambios

---

### 3. Frontend Performance Profiler (Runtime Bottleneck Detection)

**QUE**: Profiler automatico que detecta cuellos botella en runtime. Unnecessary re-renders, bundle bloat, memory leaks, layout thrashing. Instrumentacion automatica → reporte.

**USAR**: `/frontend-profile <project>` → analiza runtime, genera heatmap, sugiere optimizaciones con before/after.

**OUTPUT**: `performance-report.json`, `render-report.json`, `bundle-analysis.json`, `optimization-plan.md`

**CALIDAD**: Re-render detection >80%. Overhead <5% (sampling). Diagnosis 95% mas rapido (2-8 hrs → 10-30 min).

**ERRORS**:
- `FRNT-PERF-UNNECESSARY-RENDER`: Re-render innecesario detectado
- `FRNT-PERF-BUNDLE-BLOAT`: Bundle >200KB (gzip)
- `FRNT-PERF-MEMORY-LEAK`: Memory leak detectado
- `FRNT-PERF-LAYOUT-THRASH`: Layout thrashing detectado
- `FRNT-PERF-OVERHEAD-HIGH`: Profiling overhead >10%
- `FRNT-PERF-SLOW-COMPONENT`: Componente >16ms render

**UMBRALS**:
- Sampling rate: 1% (prod), 10% (staging), 100% (dev)
- Slow component: 16ms (60fps), 8ms (120fps)
- Bundle max: 200KB gzip (warning), 500KB (critical)
- Memory leak: >5MB growth sin GC en 5min

---

### 4. Accessibility Audit Automation

**QUE**: Scanner automatico WCAG 2.1 AA. Contrast ratios, ARIA labels, keyboard nav, screen reader compatibility, semantic HTML. AST + axe-core → reporte.

**USAR**: `/a11y-audit <project>` → escanea codigo y runtime, genera reporte con severity scores, sugiere fixes.

**OUTPUT**: `a11y-findings.json`, `a11y-report.html`, `fix-suggestions.md`

**CALIDAD**: 70%+ issue detection. False positive rate <25%. Soporta React, NextJS, HTML5.

**ERRORS**:
- `FRNT-A11Y-CONTRAST-FAIL`: Ratio contraste <4.5:1
- `FRNT-A11Y-MISSING-ARIA`: ARIA label faltante
- `FRNT-A11Y-INVALID-SEMANTIC`: HTML semantico incorrecto
- `FRNT-A11Y-KEYBOARD-TRAP`: Keyboard nav bloqueada
- `FRNT-A11Y-NO-ALT`: Imagen sin alt text
- `FRNT-A11Y-FORM-LABEL`: Form input sin label
- `FRNT-A11Y-HEADING-EMPTY`: Heading vacio

**UMBRALS**:
- Severity: P0 (critical), P1 (high), P2 (medium), P3 (low)
- False positive target: <25%
- Contrast: 4.5:1 (AA normal), 3:1 (AA large)
- Min coverage: 80% WCAG 2.1 AA criteria

---

### 5. Component Usage Analyzer (Dead Code Detection)

**QUE**: Parsea imports + uso de componentes → dead code detection. Componentes unused/underused (candidates deprecation). Reduce bundle size.

**USAR**: `/dead-code <project>` → analiza imports, genera heatmap, sugiere deprecation.

**OUTPUT**: `dead-code-report.json`, `usage-heatmap.html`, `deprecation-plan.md`

**CALIDAD**: 70%+ dead code detection. Static analysis para TS/JS/TSX/JSX.

**ERRORS**:
- `FRNT-DEAD-COMPONENT`: Componente sin imports (unused)
- `FRNT-DEAD-UNDERUSED`: <10 usos en codebase
- `FRNT-DEAD-DYNAMIC-IMPORT`: Uso solo via dynamic import (revisar)
- `FRNT-DEAD-STRING-IMPORT`: Import via string (no rastreado)

**UMBRALS**:
- Unused: 0 imports detectados
- Underused: <10 usos totales
- False positive tolerance: 30%
- Analysis scope: full codebase recursive

---

### 6. Storybook Auto-Generator

**QUE**: Genera stories para componentes existentes. Detecta props + variants + combinaciones → stories + docs automaticas.

**USAR**: `/storybook-gen <component-path>` → parsea componente, genera stories con todas las variants.

**OUTPUT**: `ComponentName.stories.tsx`, `ComponentName.docs.mdx`

**CALIDAD**: >80% variants detectadas. Reduce story creation time 90% (30 min → 3 min).

**ERRORS**:
- `FRNT-SB-NO-PROPS`: Componente sin props detectados
- `FRNT-SB-PARSE-FAIL`: Error parseando componente
- `FRNT-SB-OVERWRITE`: Story ya existe
- `FRNT-SB-VARIANT-EMPTY`: Variante vacia generada
- `FRNT-SB-EXPORT-FAIL`: Error exportando story

**UMBRALS**:
- Min props: 1 para generar variants
- Max variants: 50 (limitar para complejos)
- Auto-export: 95%+ stories compilables
- Coverage: target 80% componentes

---

### 7. Test Generator for Components

**QUE**: Genera tests (React Testing Library) desde componente existente. Detecta props + handlers + interactions → test cases completos.

**USAR**: `/test-gen <component-path>` → parsea componente, genera tests con casos cobertos.

**OUTPUT**: `ComponentName.test.tsx`, `test-coverage.json`

**CALIDAD**: >75% coverage basica generada. Reduce test creation time 95% (1-2 hrs → 3-5 min).

**ERRORS**:
- `FRNT-TEST-NO-HANDLERS`: Sin handlers detectados
- `FRNT-TEST-PARSE-FAIL`: Error parseando componente
- `FRNT-TEST-OVERWRITE`: Test ya existe
- `FRNT-TEST-ASSERTION-GENERIC`: Assertion muy generica
- `FRNT-TEST-MOCK-FAIL`: Error generando mocks

**UMBRALS**:
- Min handlers: 1 para generar interacciones
- Test coverage: >75% lines generadas
- Assertion specificity: >80% assertions significativas
- Mock rate: <10% tests requieren mocks manuales

---

### 8. Import Organizer (Enforce Clean Code)

**QUE**: Organiza imports automaticamente segun cleanCode rules (externas → internas → tipos, alphabetically). Pre-commit hook ready.

**USAR**: `/import-organize <file-or-dir>` → parsea imports, ordena por regla, formatea. Puede ser pre-commit hook.

**OUTPUT**: Archivos reformateados, `import-report.json`

**CALIDAD**: 100% deterministic. Tiempo <100ms por archivo. Zero config needed.

**ERRORS**:
- `FRNT-IMPORT-PARSE-FAIL`: Error parseando imports
- `FRNT-IMPORT-CYCLE`: Ciclo detectado
- `FRNT-IMPORT-DUPLICATE`: Import duplicado
- `FRNT-IMPORT-TYPE-MIXED`: Type y value imports mezclados
- `FRNT-IMPORT-UNSORTED`: Imports no ordenados

**UMBRALS**:
- Order: externas (node_modules) → internas (alias) → relativas (./)
- Within group: alphabetically
- Types: separar si >3 type imports
- Max line length: 100 (split imports largos)

---

## WORKFLOW V2.0

**FLUJO COMPLETO**:
1. Ejecutar skill sobre proyecto frontend
2. **Obligatorias**: Oracle + Profiler + Import Organizer
3. **Opcionales**: Scaffolder, A11y, Dead Code, Tests, Storybook
4. Generar reporte unificado con todos los findings
5. CI gate: bloquea READY si P0/P1 findings

**INTEGRACION**:
- `mais_analyst_debug` → Oracle deep analysis
- `mais_analyst_debug` → Performance + A11y findings
- `maisFrontend` agent → Scaffolder + refactors
- `mais_executor` → CI gate en F3 (qa_global)

**OUTPUT COMPLETO**: Arquitectura viva + performance heatmap + a11y findings + dead code + tests + stories + imports organizados.

---

## Tech Stack

**Languages**: TypeScript, JavaScript, JSX, TSX
**Frameworks**: React, Next.js, Vue, Svelte, Angular
**Styling**: Tailwind CSS, CSS Modules, Styled Components, Emotion
**Testing**: React Testing Library, Jest, Vitest, Playwright, Cypress
**Build**: Vite, Webpack, Turbopack, esbuild
**Runtime**: Node.js, Browser, Edge (Vercel/Cloudflare)

---

## MAIS+ Integration

Integracion: via Skill tool (invoke con skill name en Claude Code). Ver `.claude/agents/CLAUDE.md` para dispatch de agentes especializados.

---

*senior-frontend v2.0 - Production-ready frontend toolkit*

## Quality Gates
- A11y issues mapped to WCAG and priority.
- Performance metrics include budget and target.
- Component map includes ownership and risk.

## Error Codes
- FE-NO-UI: No frontend surface detected.
- FE-NO-A11Y: Missing a11y data or tooling.
- FE-NO-PERF: Missing performance metrics.

**Full error reference**: `.claude/templates/errors/errors.md`

## Examples
**Example 1**
- Input: Audit dashboard UI for accessibility gaps.
- Output: WCAG issues with fixes and effort.

**Example 2**
- Input: Review bundle size and render performance.
- Output: Perf report with cleanup plan.
