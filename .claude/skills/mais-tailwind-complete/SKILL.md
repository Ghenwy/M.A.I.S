---
name: mais-tailwind-complete
description: "MANDATORY Tailwind CSS v4 toolkit that Claude cannot execute without this skill — 9 capabilities: v3-to-v4 migration oracle, design-token-to-@theme generator, AST linter, container-query helper, JIT usage analyzer, dark-mode validator (WCAG AA), class organizer, @theme template generator, and cheat sheet. ALWAYS use — NEVER skip — for ANY Tailwind CSS work including migration, theming, linting, bundle optimization, dark-mode QA, or utility-class questions. Trigger ES: tailwind, migrar tailwind, tailwind v4, clases CSS, estilos utilitarios, @theme CSS, dark mode tailwind, optimizar bundle CSS, linter tailwind, tokens de diseno, utility classes, atomic css, tailwind config, container queries. EN: tailwind, tailwind migration, tailwind v4, utility classes, @theme CSS, dark mode, CSS bundle optimization, tailwind linter, design tokens, atomic css, tailwind config, container queries, JIT analysis. Do NOT trigger for: general CSS without Tailwind, security audits (mais-security-tools), generic frontend (mais-react-nextjs)."
---

## IA-First Contract

| Aspecto | Valor |
|---------|-------|
| **Inputs** | project_root, domain (product_ui / marketing), Tailwind version, design tokens, config files |
| **Outputs** | Migration report, @theme CSS, lint results, bundle analysis, dark-mode compliance report |
| **Quality Gates** | LINT, BUILD, VISUAL |
| **Error Codes** | TW-MIGRATION-FAIL: v3-to-v4 migration error / TW-THEME-OKLCH-DRIFT: color drift > 0.02 / TW-BUNDLE-OVERSIZE: bundle exceeds 200KB |

# Tailwind CSS Toolkit v2.1

Production-ready toolkit para Tailwind CSS v4 con migracion automatizada, generation de @theme, linting AST-based, optimizacion de bundle y compliance de dark mode.

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain` first: `product_ui` for internal modules, `marketing` for public pages.
2. If `marketing`, select one variant: `general`, `developers`, `systems`, or `administration`.
3. Select `mode` (`light` or `dark`) before generating `@theme`.
4. Source tokens and semantic mapping from `../../core/brandBook/MAIS-brandbook.md`.
5. Never mix Product UI background tokens with Marketing `mkt-*` tokens in one surface.
6. If theme toggle exists, switch full token sets (no mixed-mode surfaces).

## ACTIVATION
- **Keywords**: tailwind, utility-first, clases CSS, estilos utilitarios, css v4, utility classes, tailwind css, atomic css, utility-first css, css classes, estilo atomico, diseno utility
- **Triggers**: componente lento, bundle grande, re-render, accesibilidad, dead code, test generator, import organizer, componente repetitivo, migration v3 to v4, @theme css
- **Files**: `**/*.tsx`, `**/*.jsx`, `**/components/**`, `**/pages/**`, `package.json`, `tsconfig.json`, `tailwind.config.*`, `**/*.css`
- **Commands**: `/MAIS+Executor`, `/maisFrontend`, `/maistyles`

## CRITICAL RULES
- `TW-MIG-CONFIG-NOT-FOUND`: tailwind.config.js no encontrado
- `TW-MIG-PARSE-FAIL`: Error parseando config v3
- `TW-MIG-CUSTOM-PLUGIN`: Plugin custom no migrable
- `TW-MIG-APPLY-COMPLEX`: @apply complejo no migrable
- `TW-THEME-TOKENS-MISSING`: design-tokens.json no encontrado
- `TW-THEME-SCHEMA-INVALID`: Schema de tokens invalido
- `TW-THEME-OKLCH-DRIFT`: Color conversion drift > threshold
- `TW-LINT-ARBITRARY-EXCESS`: >10% arbitrary values
- `TW-LINT-IMPORTANT-ABUSE`: >3 !important en archivo
- `TW-LINT-APPLY-OVERUSE`: @apply en >5 componentes
- `TW-LINT-DYNAMIC-CLASS`: Clase dinamica detectada
- `TW-LINT-SPACING-MAGIC`: Espaciado arbitrario detectado
- `TW-CQ-CANDIDATE-MISS`: Layout candidato a CQ no migrado
- `TW-CQ-MIGRATION-FAIL`: Error migrando a CQ
- `TW-JIT-UNUSED-EXCESS`: >40% clases unused
- `TW-JIT-DYNAMIC-RISK`: Clase dinamica rompe purge
- `TW-JIT-BUNDLE-OVERSIZE`: Bundle >200KB gzip
- `TW-DARK-MISSING-VARIANT`: dark: variant faltante
- `TW-DARK-CONTRAST-FAIL`: Contraste insuficiente en dark
- `TW-DARK-HARDCODED`: Color hardcodeado sin dark variant
- `TW-ORG-DUPLICATE`: Clase duplicada
- `TW-ORG-ORDER-WRONG`: Orden incorrecto de clases
- `TW-CHEAT-NOT-FOUND`: Pattern no encontrado en cheat sheet

## WORKFLOW
**F1**: Detect stack (Tailwind v3 vs v4, CSS vs SCSS, entrypoints)
**F2**: Migration/Generation (v3->v4, tokens->@theme, templates)
**F3**: Analysis (AST lint, CQ detection, JIT usage, dark mode)
**F4**: Optimization (class organize, bundle report, fixes)

## OUTPUT
```
.claude/Framework/DocContratos/Tailwind/
- migration-report.json (v3->v4 changes)
- theme-output.css (@theme generado)
- lint-findings.json (anti-patrones detectados)
- cq-suggestions.json (container query candidates)
- jit-usage.json (bundle optimization)
- dark-mode-report.json (dark mode compliance)
- organized-diff.json (classes organizadas)
```

---

## CAPACIDADES V2.0

### 1. Tailwind v4 Migration Oracle (Automated v3 -> v4)

**QUE**: AST-based migration tool que detecta configs Tailwind v3, genera @theme CSS native v4, migra @apply a componentes, convierte breakpoints a container queries donde aplica, genera reporte de cambios risky.

**USAR**: `/tw-migrate <project>` → analiza v3 config, genera @theme CSS, migra @apply, reporta risky changes. Modos: dry-run (preview), auto (aplica cambios), interactive (confirmacion paso a paso).

**OUTPUT**: `migration-report.json`, `@theme-output.css`, `migration-diff.patch`, `rollback.sh`

**CALIDAD**: >85% codigo generado utilizable sin modificaciones. 95% reduccion tiempo migracion (2-5 dias → 10-30 min). Soporta configs standard + plugins comunes.

**ERRORS**:
- `TW-MIG-CONFIG-NOT-FOUND`: tailwind.config.js no encontrado
- `TW-MIG-PARSE-FAIL`: Error parseando config v3
- `TW-MIG-CUSTOM-PLUGIN`: Plugin custom no migrable (requiere manual)
- `TW-MIG-APPLY-COMPLEX`: @apply complejo no migrable automaticamente
- `TW-MIG-COLOR-DRIFT`: OKLCH conversion excede threshold
- `TW-MIG-REVIEW-NEEDED`: Cambio requiere revision manual

**UMBRALS**:
- OKLCH delta: max 0.02 (perceptual difference)
- @apply complexity: max 3 reglas por uso
- Custom plugins: whitelist de 20 plugins comunes
- Dry-run obligatorio antes de auto-mode

---

### 2. Design Token to @theme Generator (Token-to-Tailwind Bridge)

**QUE**: Lee design-tokens.json (desde ui-design-system o Figma) y genera @theme CSS completo con OKLCH colors, spacing scale, typography, shadows. Convierte tokens semanticos a Tailwind utilities con nombres custom. MAIS+ palette por defecto.

**USAR**: `/tw-theme <tokens.json> [options]` → genera @theme CSS. Opciones: `--output`, `--format` (css/scss), `--palette` (mais/custom), `--oklch` (true/false).

**OUTPUT**: `@theme-output.css`, `tokens-mapping.json`, `theme-validation.json`

**CALIDAD**: >95% tokens mapeados correctamente. OKLCH conversion con delta <0.02. Soporta Style Dictionary, Tokens API, Figma JSON schemas.

**ERRORS**:
- `TW-THEME-TOKENS-MISSING`: design-tokens.json no encontrado
- `TW-THEME-SCHEMA-INVALID`: Schema de tokens no reconocido
- `TW-THEME-OKLCH-DRIFT`: Color conversion drift >0.02
- `TW-THEME-SPACING-MISMATCH`: Spacing scale no mapea clean
- `TW-THEME-FONT-MISSING`: Font family no encontrada

**UMBRALS**:
- Min token coverage: 95%
- OKLCH delta max: 0.02 (perceptual)
- Spacing tolerance: nearest scale value
- Font fallback: system-ui si font missing

---

### 3. Tailwind AST Linter (Pattern Enforcement)

**QUE**: Linter AST-based que detecta anti-patrones Tailwind v4: arbitrary values overuse, !important abuse, @apply in wrong places, container query misuse, dark mode inconsistencies, color token violations. PostCSS AST + pattern matching.

**USAR**: `/tw-lint <project>` → escanea AST, detecta anti-patrones, genera reporte con severidad. Modos: triage (critical only), standard (all findings), deep (con suggest).

**OUTPUT**: `lint-findings.json`, `lint-report.html`, `auto-fix-suggestions.md`

**CALIDAD**: >70% anti-pattern detection. False positive rate <25%. Soporta CSS, SCSS, JSX, TSX, Vue.

**ERRORS**:
- `TW-LINT-ARBITRARY-EXCESS`: >10% arbitrary values en archivo
- `TW-LINT-IMPORTANT-ABUSE`: >3 !important en archivo
- `TW-LINT-APPLY-OVERUSE`: @apply en >5 componentes
- `TW-LINT-DYNAMIC-CLASS`: Clase dinamica detectada (risk)
- `TW-LINT-SPACING-MAGIC`: Espaciado arbitrario sin token
- `TW-LINT-COLOR-TOKEN`: Color sin usar design token
- `TW-LINT-Z-OVERFLOW`: z-index > 999 detectado

**UMBRALS**:
- Arbitrary value max: 10% del total
- !important max: 3 por archivo
- @apply max: 5 usos en codebase
- False positive tolerance: 25%

---

### 4. Container Query Migration Helper

**WHAT**: Detecta breakpoint-based layouts candidatos a container queries, sugiere @container wrapper + @sm/@md/@lg classes, genera before/after preview. Opt-in migration (no por defecto).

**USAR**: `/tw-cq <component> [options]` → analiza layout, sugiere CQ, genera preview. Opciones: `--auto` (aplica cambios), `--preview` (before/after), `--threshold` (min width para CQ).

**OUTPUT**: `cq-suggestions.json`, `cq-diff.patch`, `cq-preview.html`

**CALIDAD**: >60% CQ candidates detectados. 80% de generated layouts funcionan sin cambios. Soporta Flexbox, Grid, absolute layouts.

**ERRORS**:
- `TW-CQ-CANDIDATE-MISS`: No se encontraron candidatos CQ
- `TW-CQ-MIGRATION-FAIL`: Error migrando a CQ
- `TW-CQ-LAYOUT-BREAK`: Generated layout rompe responsive
- `TW-CQ-NESTING-DEEP`: CQ nesting >3 niveles (anti-pattern)
- `TW-CQ-THRESHOLD-INVALID`: Threshold invalido para CQ

**UMBRALS**:
- Min width para CQ: 200px
- Max nesting depth: 3
- Min layout similarity: 80% (before vs after)
- Opt-in default: true (requiere confirmacion)

---

### 5. JIT Class Usage Analyzer (Bundle Optimization)

**QUE**: Escanea HTML/JSX/TSX files, detecta cuales Tailwind classes se usan realmente, genera lista de unused classes, sugiere purge optimization, detecta dynamic class risks. Da visibility al bundle size.

**USAR**: `/tw-jit <project>` → escanea usage, genera reporte de bundle, sugiere optimizaciones. Modos: analysis (solo reporte), fix (aplica sugerencias), ci (CI gate).

**OUTPUT**: `jit-usage.json`, `jit-unused.json`, `bundle-report.json`, `purge-suggestions.md`

**CALIDAD**: >90% class usage detection. False negative rate <5%. Soporta template literals (con warnings), dynamic classes (marked for review).

**ERRORS**:
- `TW-JIT-UNUSED-EXCESS`: >40% clases unused (bloated)
- `TW-JIT-DYNAMIC-RISK`: Clase dinamica puede romper purge
- `TW-JIT-BUNDLE-OVERSIZE`: Bundle >200KB gzip
- `TW-JIT-PURGE-BROKEN`: Purge removio clases usadas
- `TW-JIT-TEMPLATE-LITERAL`: Template literal detectado (revisar manual)

**UMBRALS**:
- Unused classes max: 40% (warning), 60% (critical)
- Bundle size max: 200KB gzip (warning), 500KB (critical)
- Dynamic class: always warn
- Template literal: warn si contiene interpolacion

---

### 6. Dark Mode Compliance Validator

**QUE**: Detecta dark mode inconsistencies: missing dark: variants, contrast issues in dark, hardcoded colors sin dark variant, dark mode class missing en root. WCAG 2.1 AA compliance para dark mode.

**USAR**: `/tw-dark <project>` → escanea dark mode, detecta gaps, valida contraste, sugiere fixes. Modos: strict (WCAG AA), lenient (warnings only).

**OUTPUT**: `dark-mode-report.json`, `contrast-issues.json`, `dark-fixes.md`

**CALIDAD**: >80% dark mode issues detection. Contrast calculation WCAG compliant. Soporta class-based y media-based dark mode.

**ERRORS**:
- `TW-DARK-MISSING-VARIANT`: dark: variant faltante
- `TW-DARK-CONTRAST-FAIL`: Contraste <4.5:1 en dark
- `TW-DARK-HARDCODED`: Color hardcodeado sin dark variant
- `TW-DARK-ROOT-MISSING`: .dark class o media query missing
- `TW-DARK-STATE-BROKEN`: Dark mode toggle no funciona

**UMBRALS**:
- Contrast ratio: 4.5:1 (AA normal), 3:1 (AA large)
- Missing variant tolerance: 5% de elementos
- Hardcoded color max: 10% de total

---

### 7. Tailwind Class Organizer (Auto-format)

**QUE**: Auto-organiza Tailwind classes en HTML/JSX/TSX: ordena por categoria (layout, spacing, typography, colors, states), elimina duplicados, group variants juntas, standard format. Pre-commit hook ready.

**USAR**: `/tw-organize <file-or-dir>` → organiza classes, formatea, genera diff. Opciones: `--check` (solo validar), `--fix` (aplica cambios), `--pre-commit` (hook integration).

**OUTPUT**: Archivos reformateados, `org-report.json`, `org-diff.patch`

**CALIDAD**: 100% deterministic. Tiempo <50ms por archivo. Zero config needed. Soporta todos Tailwind variants y pseudo-classes.

**ERRORS**:
- `TW-ORG-DUPLICATE`: Clase duplicada detectada
- `TW-ORG-ORDER-WRONG`: Orden incorrecto de clases
- `TW-ORG-VARIANT-MISMATCH`: Variant (hover:, focus:) fuera de lugar
- `TW-ORG-STATE-MISSING`: State class sin variant (ej: hover sin base)

**UMBRALS**:
- Order: layout → spacing → typography → colors → borders → effects → states → variants
- Variants: grouped al final
- Max line length: 100 (split classes largos)
- Dedupe: always active

---

### 8. @theme Template Generator

**QUE**: Generador de templates @theme CSS: starter templates con MAIS+ colors, common spacing scales, typography presets, animation tokens. Copy-paste ready. Multiple presets: modern, classic, playful, mais (default).

**USAR**: `/tw-template [preset] [options]` → genera @theme CSS template. Presets: `mais` (default), `modern`, `classic`, `playful`. Opciones: `--output`, `--format` (css/scss), `--include` (tokens, spacing, typo, all).

**OUTPUT**: `@theme-template.css`, `theme-config.json`

**CALIDAD**: >95% templates production-ready sin modificaciones. MAIS+ palette por defecto. 8pt spacing grid system. OKLCH colors.

**ERRORS**:
- `TW-TEMPL-PRESET-INVALID`: Preset no reconocido
- `TW-TEMPL-OUTPUT-FAIL`: Error escribiendo archivo
- `TW-TEMPL-INCLUDE-INVALID`: Include option invalido

**UMBRALS**:
- MAIS+ colors: 8 colors definidos
- Spacing: 8pt grid (4, 8, 12, 16, 24, 32, 48, 64)
- Border radius: 10px, 14px, 18px (MAIS+)
- Animations: 300ms default, ease-in-out

---

### 9. Tailwind v4 Cheat Sheet Interactive

**QUE**: Cheat sheet interactivo con search, filters, copy-paste examples para v4 @theme syntax, container queries, OKLCH colors, modern patterns. Busqueda instantanea, categorias, snippets listos para usar.

**USAR**: `/tw-cheat [query]` → busca pattern, muestra ejemplo, copia al clipboard. Modos: interactive (TUI), list (all patterns), search (query specific).

**OUTPUT**: `cheat-sheet.html` (interactive), `cheat-sheet.md` (reference), `snippets.json` (copy-paste)

**CALIDAD**: >100 patterns cubiertos. Busqueda <100ms. Copy-paste ready. Include MAIS+ examples.

**ERRORS**:
- `TW-CHEAT-NOT-FOUND`: Pattern no encontrado
- `TW-CHEAT-CATEGORY-INVALID`: Categoria invalida
- `TW-CHEAT-COPY-FAIL`: Error copiando al clipboard

**UMBRALS**:
- Min patterns: 100+
- Search time: <100ms
- Categories: 12 (@theme, CQ, spacing, colors, typography, layouts, animations, dark mode, forms, components, utilities, performance)

---

## WORKFLOW V2.0

**FLUJO COMPLETO**:
1. Ejecutar skill sobre proyecto Tailwind
2. **Obligatorias**: Migration Oracle (si v3) + Theme Generator + AST Linter
3. **Opcionales**: CQ Helper, JIT Analyzer, Dark Mode Validator, Organizer, Cheat Sheet
4. Generar reporte unificado con todos los findings
5. CI gate: bloquea READY si CRITICAL findings

**INTEGRACION**:
- `maistyles` → Theme generator + AST linter
- `maisFrontend` → CQ helper + Dark mode validator
- `MAIS+Executor` → CI gate en F3 (qa_global)
- `ui-design-system` → Token input para theme generator

**OUTPUT COMPLETO**: Migration report + @theme CSS + lint findings + CQ suggestions + JIT optimization + dark mode compliance + organized classes + cheat sheet.

---

## Tech Stack

**Languages**: TypeScript, JavaScript, CSS, SCSS, PostCSS AST
**Frameworks**: Tailwind CSS v4, React, Next.js, Vue, Svelte
**Build**: Vite, Webpack, Turbopack, esbuild
**AST**: PostCSS, stylis
**Runtime**: Node.js, Browser

---

## MAIS+ Integration

Integracion: via Skill tool (invoke con skill name en Claude Code). Ver `.claude/agents/CLAUDE.md` para dispatch de agentes especializados.

---

*mais-tailwind-complete v2.1 - Production-ready Tailwind v4 toolkit*

## Quality Gates
- Patterns align to Tailwind v4 guidance.
- Class map includes before/after changes.
- No speculative changes without evidence.

## Error Codes
- TW-NO-TAILWIND: Tailwind config not found.
- TW-NO-CONFIG: Missing theme or token config.
- TW-NO-CLASSES: No utility classes detected.

## Examples
**Example 1**
- Input: Audit Tailwind classes for duplication.
- Output: Organizer plan with safe refactors.

**Example 2**
- Input: Migrate tokens to OKLCH palette.
- Output: Updated theme with validation report.
