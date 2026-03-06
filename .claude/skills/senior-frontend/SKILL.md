---
name: senior-frontend
version: 2.0
description: Use when/Usar cuando you need a production frontend review for a11y, performance, and component health.
model: opus
color: blue
---

## IA-First Contract

| Aspect | Value |
|---------|-------|
| **Inputs** | codebase target, mode (a11y / performance / components / design-system), optional PR diff |
| **Outputs** | a11y-report.json, performance-report.json, component-health.json, design-system-audit.json |
| **Quality Gates** | LINT, BUILD, UNIT |
| **Error Codes** | FRONT-NO-SCOPE: scope not provided / FRONT-NO-EVIDENCE: no files to analyze / FRONT-A11Y-FAIL: accessibility threshold not met / FRONT-PERF-BUDGET: bundle size exceeded |

# Senior Frontend v2.0

Production-ready frontend toolkit with living architecture analysis, design system integration, performance profiling, and accessibility automation.

## ACTIVATION
- **Keywords**: frontend, react, nextjs, component, props, state, bundle, performance, accesibilidad, a11y, typescript
- **Triggers**: componente lento, bundle grande, re-render, accesibilidad, dead code, test generator, import organizer, componente repetitivo
- **Files**: `**/*.tsx`, `**/*.jsx`, `**/components/**`, `**/pages/**`, `package.json`, `tsconfig.json`
- **Commands**: `/mais_executor`, `/mais_analyst_debug`, `/mais_analyst_debug`

## CRITICAL RULES
- `FRNT-ARCH-NO-STRUCTURE`: No detectable structure
- `FRNT-DEBT-GIANT-COMP`: >500 LOC or >10 props
- `FRNT-DEBT-PROP-DRILLING`: Prop drilling >3 levels
- `FRNT-PERF-UNNECESSARY-RENDER`: Unnecessary re-render
- `FRNT-PERF-BUNDLE-BLOAT`: Bundle >200KB (gzip)
- `FRNT-A11Y-CONTRAST-FAIL`: Insufficient contrast
- `FRNT-A11Y-MISSING-ARIA`: Missing ARIA label
- `FRNT-DEAD-COMPONENT`: Component without imports
- `FRNT-IMPORT-CHAOS`: Unorganized imports

## WORKFLOW
**F1**: AST parsing + component graph → living architecture
**F2**: Performance profiling (re-renders, bundle, layout thrash)
**F3**: A11y audit + dead code + test/story generation
**F4**: Scaffolder + import organizer + CI integration

## OUTPUT
```
.claude/Framework/DocContratos/Frontend/
- living-oracle.json (living architecture)
- debt-tracker.json (quantified debt)
- performance-report.json (bottlenecks)
- a11y-findings.json (WCAG violations)
- dead-code-report.json (unused components)
- test-coverage.json (generated tests)
- import-report.json (organized imports)
```

---

## CAPABILITIES V2.0

### 1. Living Frontend Oracle (Component Architecture Runtime Analysis)

**WHAT**: Living architecture map from AST + imports/refs + props flow. Components, boundaries, integrations, debt detection. Evolves with each change.

**USE**: `/frontend-oracle <project>` → views Triage (30s), Standard (5min), Deep (on-demand). Detects architectural drift.

**OUTPUT**: `living-oracle.json`, `architecture-triage.html`, `drift-report.json`

**QUALITY**: >70% accuracy. 95% time reduction (6-30 hrs → 5-10 min). Supports React, NextJS, TypeScript.

**ERRORS**:
- `FRNT-ORACLE-PARSE-FAIL`: AST parsing error
- `FRNT-ORACLE-NO-STRUCTURE`: No clear structure
- `FRNT-ORACLE-PROP-DRILLING`: Prop drilling detected
- `FRNT-ORACLE-GIANT-COMPONENT`: >500 LOC or >10 props
- `FRNT-ORACLE-CIRCULAR-DEPS`: Circular dependencies
- `FRNT-ORACLE-CONFIDENCE-LOW`: Confidence <60%

**THRESHOLDS**:
- Confidence: 60% (low), 80% (good), 95% (excellent)
- Max triage elements: 25
- Timeout: 20min (<50k LOC)
- Drift threshold: 5% significant changes

---

### 2. Component Scaffolder (Design System Integration)

**WHAT**: Component generator that understands project design tokens. Input: name + props → complete scaffold (TSX, tests, stories, styles) following cleanCode.

**USE**: `/scaffold-component <name> [options]` → generates component with types, tests, stories, styles. Uses design system tokens.

**OUTPUT**: `ComponentName.tsx`, `ComponentName.test.tsx`, `ComponentName.stories.tsx`, `ComponentName.module.css`

**QUALITY**: >90% usable code without modifications. 10x faster (30-60 min → 2-5 min).

**ERRORS**:
- `FRNT-SCAFF-NAME-INVALID`: Invalid name
- `FRNT-SCAFF-TOKENS-MISSING`: Design tokens not found
- `FRNT-SCAFF-TEMPLATE-FAIL`: Template error
- `FRNT-SCAFF-COMPILE-FAIL`: Generated code does not compile
- `FRNT-SCAFF-OVERWRITE`: Component already exists

**THRESHOLDS**:
- Max props: 10 (warning), 15 (error)
- Template coverage: 95%+ successful scaffolding
- Compile rate: >95% must compile without changes

---

### 3. Frontend Performance Profiler (Runtime Bottleneck Detection)

**WHAT**: Automatic profiler that detects runtime bottlenecks. Unnecessary re-renders, bundle bloat, memory leaks, layout thrashing. Automatic instrumentation → report.

**USE**: `/frontend-profile <project>` → analyzes runtime, generates heatmap, suggests optimizations with before/after.

**OUTPUT**: `performance-report.json`, `render-report.json`, `bundle-analysis.json`, `optimization-plan.md`

**QUALITY**: Re-render detection >80%. Overhead <5% (sampling). Diagnosis 95% faster (2-8 hrs → 10-30 min).

**ERRORS**:
- `FRNT-PERF-UNNECESSARY-RENDER`: Unnecessary re-render detected
- `FRNT-PERF-BUNDLE-BLOAT`: Bundle >200KB (gzip)
- `FRNT-PERF-MEMORY-LEAK`: Memory leak detected
- `FRNT-PERF-LAYOUT-THRASH`: Layout thrashing detected
- `FRNT-PERF-OVERHEAD-HIGH`: Profiling overhead >10%
- `FRNT-PERF-SLOW-COMPONENT`: Component >16ms render

**THRESHOLDS**:
- Sampling rate: 1% (prod), 10% (staging), 100% (dev)
- Slow component: 16ms (60fps), 8ms (120fps)
- Bundle max: 200KB gzip (warning), 500KB (critical)
- Memory leak: >5MB growth without GC in 5min

---

### 4. Accessibility Audit Automation

**WHAT**: Automatic WCAG 2.1 AA scanner. Contrast ratios, ARIA labels, keyboard nav, screen reader compatibility, semantic HTML. AST + axe-core → report.

**USE**: `/a11y-audit <project>` → scans code and runtime, generates report with severity scores, suggests fixes.

**OUTPUT**: `a11y-findings.json`, `a11y-report.html`, `fix-suggestions.md`

**QUALITY**: 70%+ issue detection. False positive rate <25%. Supports React, NextJS, HTML5.

**ERRORS**:
- `FRNT-A11Y-CONTRAST-FAIL`: Contrast ratio <4.5:1
- `FRNT-A11Y-MISSING-ARIA`: Missing ARIA label
- `FRNT-A11Y-INVALID-SEMANTIC`: Incorrect semantic HTML
- `FRNT-A11Y-KEYBOARD-TRAP`: Keyboard nav blocked
- `FRNT-A11Y-NO-ALT`: Image without alt text
- `FRNT-A11Y-FORM-LABEL`: Form input without label
- `FRNT-A11Y-HEADING-EMPTY`: Empty heading

**THRESHOLDS**:
- Severity: P0 (critical), P1 (high), P2 (medium), P3 (low)
- False positive target: <25%
- Contrast: 4.5:1 (AA normal), 3:1 (AA large)
- Min coverage: 80% WCAG 2.1 AA criteria

---

### 5. Component Usage Analyzer (Dead Code Detection)

**WHAT**: Parses imports + component usage → dead code detection. Unused/underused components (deprecation candidates). Reduces bundle size.

**USE**: `/dead-code <project>` → analyzes imports, generates heatmap, suggests deprecation.

**OUTPUT**: `dead-code-report.json`, `usage-heatmap.html`, `deprecation-plan.md`

**QUALITY**: 70%+ dead code detection. Static analysis for TS/JS/TSX/JSX.

**ERRORS**:
- `FRNT-DEAD-COMPONENT`: Component without imports (unused)
- `FRNT-DEAD-UNDERUSED`: <10 uses in codebase
- `FRNT-DEAD-DYNAMIC-IMPORT`: Only used via dynamic import (review)
- `FRNT-DEAD-STRING-IMPORT`: Import via string (not tracked)

**THRESHOLDS**:
- Unused: 0 imports detected
- Underused: <10 total uses
- False positive tolerance: 30%
- Analysis scope: full codebase recursive

---

### 6. Storybook Auto-Generator

**WHAT**: Generates stories for existing components. Detects props + variants + combinations → automatic stories + docs.

**USE**: `/storybook-gen <component-path>` → parses component, generates stories with all variants.

**OUTPUT**: `ComponentName.stories.tsx`, `ComponentName.docs.mdx`

**QUALITY**: >80% variants detected. Reduces story creation time 90% (30 min → 3 min).

**ERRORS**:
- `FRNT-SB-NO-PROPS`: Component without detected props
- `FRNT-SB-PARSE-FAIL`: Component parsing error
- `FRNT-SB-OVERWRITE`: Story already exists
- `FRNT-SB-VARIANT-EMPTY`: Empty variant generated
- `FRNT-SB-EXPORT-FAIL`: Story export error

**THRESHOLDS**:
- Min props: 1 to generate variants
- Max variants: 50 (limit for complex ones)
- Auto-export: 95%+ compilable stories
- Coverage: target 80% components

---

### 7. Test Generator for Components

**WHAT**: Generates tests (React Testing Library) from existing component. Detects props + handlers + interactions → complete test cases.

**USE**: `/test-gen <component-path>` → parses component, generates tests with covered cases.

**OUTPUT**: `ComponentName.test.tsx`, `test-coverage.json`

**QUALITY**: >75% basic coverage generated. Reduces test creation time 95% (1-2 hrs → 3-5 min).

**ERRORS**:
- `FRNT-TEST-NO-HANDLERS`: No handlers detected
- `FRNT-TEST-PARSE-FAIL`: Component parsing error
- `FRNT-TEST-OVERWRITE`: Test already exists
- `FRNT-TEST-ASSERTION-GENERIC`: Assertion too generic
- `FRNT-TEST-MOCK-FAIL`: Mock generation error

**THRESHOLDS**:
- Min handlers: 1 to generate interactions
- Test coverage: >75% lines generated
- Assertion specificity: >80% meaningful assertions
- Mock rate: <10% tests require manual mocks

---

### 8. Import Organizer (Enforce Clean Code)

**WHAT**: Organizes imports automatically following cleanCode rules (external → internal → types, alphabetically). Pre-commit hook ready.

**USE**: `/import-organize <file-or-dir>` → parses imports, sorts by rule, formats. Can be a pre-commit hook.

**OUTPUT**: Archivos reformateados, `import-report.json`

**QUALITY**: 100% deterministic. Time <100ms per file. Zero config needed.

**ERRORS**:
- `FRNT-IMPORT-PARSE-FAIL`: Import parsing error
- `FRNT-IMPORT-CYCLE`: Cycle detected
- `FRNT-IMPORT-DUPLICATE`: Duplicate import
- `FRNT-IMPORT-TYPE-MIXED`: Type and value imports mixed
- `FRNT-IMPORT-UNSORTED`: Unsorted imports

**THRESHOLDS**:
- Order: external (node_modules) → internal (alias) → relative (./)
- Within group: alphabetically
- Types: separate if >3 type imports
- Max line length: 100 (split long imports)

---

## WORKFLOW V2.0

**FULL FLOW**:
1. Run skill on frontend project
2. **Mandatory**: Oracle + Profiler + Import Organizer
3. **Optional**: Scaffolder, A11y, Dead Code, Tests, Storybook
4. Generate unified report with all findings
5. CI gate: blocks READY if P0/P1 findings

**INTEGRATION**:
- `mais_analyst_debug` → Oracle deep analysis
- `mais_analyst_debug` → Performance + A11y findings
- `maisFrontend` agent → Scaffolder + refactors
- `mais_executor` → CI gate in F3 (qa_global)

**FULL OUTPUT**: Living architecture + performance heatmap + a11y findings + dead code + tests + stories + organized imports.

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

Integration: via Skill tool (invoke with skill name in Claude Code). See `.claude/agents/CLAUDE.md` for specialized agent dispatch.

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
