# MAIS+ Dashboard Templates — Ultra/Dashboards Index

Generated: 2026-03-05 | Fase B v2.0 | MODE: WEBOS-FULL
Spec: `.claude/templates/prompts/operational/design/28-defDashboard/prompt.md`

---

## Template Registry

| m# | Pattern | Objetivo MAIS+ | Layout | Secciones (orden) | Signature Component | Brandbook Tokens | JS_kb | CSS_kb | Estados E/L/Err | Real-time Strategy | Features [B] Placeholders | Metric Map Ref |
|----|---------|----------------|--------|-------------------|---------------------|-----------------|-------|--------|-----------------|-------------------|---------------------------|----------------|
| m1 | Executive overview | KPIs globales del framework (agents, health, memory) | 3-column grid (sidebar-izq 220px + main 1fr + sidebar-der 280px) | vitals-bar / hero-KPI-row / memory-tiers / negative-patterns-alert / changelog-delta / tier-donut-sidebar / branch-widget | Sparkline inline SVG en KPI cards (path stroke 2px, viewport 80x30) | --mais-navy --mais-blue --mais-cyan --mais-green --mais-white --mais-bg-elevated Clash-Display DM-Sans | 2.1 | 12.4 | E: memory-health-dot vacio / L: sparkline cargando / - | Path A Static (refresh manual) | G-01 G-02 G-03 G-05 G-06 G-07 G-08 F-MR-01 F-MR-02 | MM-01 MM-02 MM-03 MM-06 MM-08 MM-09 |
| m2 | Product analytics | Metricas de uso (skills, commands, agent executions) | Sticky icon-nav 60px + full-width scroll | stats-row / heatmap-16x7 / skill-category-bars / command-usage-table / top-agents-list | Heatmap mini JS (16x7 cal-style, intensity 4 niveles, gen via JS) | --mais-navy --mais-blue --mais-cyan --mais-lime --mais-bg-elevated-soft Clash-Display DM-Sans | 3.2 | 10.8 | - / L: heatmap generando / - | Path A Static + filter toggle (7d/30d/90d) | G-01 G-02 G-03 G-06 F-MR-03 F-MR-09 | MM-01 MM-03 MM-05 MM-07 MM-08 |
| m3 | Sales CRM | Progreso de planes (executor timeline, tareas completadas) | Split 60/40 (main panel + side panel) | plan-header-progress / phase-execution-list / checkpoints-pending / gauge-sidebar / plan-stats / sprint-velocity | Gauge radial SVG (stroke-dashoffset=402.12 para 0%, r=60, circumference=376.99) | --mais-navy --mais-blue --mais-green --mais-lime --mais-sky Clash-Display DM-Sans | 2.0 | 9.6 | - / L: SSE-indicator offline / Err: plan INITIALIZING banner | Path B Real-time SSE (offline fallback: RUNNABILITY_GAP DS-13) | G-01 G-02 G-06 G-08 F-MR-01 F-MR-04 | MM-09 MM-10 MM-11 MM-22 |
| m4 | Marketing performance | Metricas de memoria MAIS+ (entries, patterns, knowledge) | Masonry 3-column CSS (columns: 3 320px auto) | memory-health-card / 3tier-tree-F-MR-02 / funnel-knowledge / positive-patterns / negative-patterns-alert / knowledge-sample / health-dot | CSS-only funnel (4 steps: 43→41→4→1, width decreasing via clip-path trapezoid) | --mais-navy --mais-blue --mais-cyan --mais-green --mais-ink Clash-Display DM-Sans | 1.2 | 12.1 | E: negative-patterns (3 activos, badges rojo) / - / - | Path A Static | G-01 G-02 G-06 G-07 F-MR-02 F-MR-08 | MM-12 MM-13 MM-14 MM-15 |
| m5 | Finance P&L | Framework health economics (cost, quality gates) | Fullwidth single-column (max-width 900px centered) | gate-PASS-banner-hero / waterfall-SVG-health-checks / quality-gates-table / cleancode-violations-meter / rule-drift-alerts / summary-box | Waterfall bars SVG (800x200 viewBox, 5 bars, animated-enter fill, empty-state 0-checks) | --mais-navy --mais-blue --mais-green --mais-sky --mais-white Clash-Display DM-Sans | 1.4 | 11.3 | E: waterfall 0-checks empty-state / - / - | Path A Static | G-01 G-02 G-06 G-07 G-09 F-MR-01 | MM-16 MM-17 MM-18 |
| m6 | Operations/Logistics | Agentes en ejecucion, colas, throughput | Main-content 1fr + sidebar-right 300px | KPI-row-4items / vertical-timeline-5entries / domain-grid-9cells / sidebar-tier-pills / sidebar-stats / last-3-MB-entries | Timeline vertical (::after connector line, gradient azul→cyan, 5 events con timestamps reales) | --mais-navy --mais-blue --mais-cyan --mais-green --mais-sky Clash-Display DM-Sans | 2.3 | 10.2 | - / L: domain-grid filter / - | Path A Static | G-01 G-02 G-06 G-07 G-08 F-MR-03 | MM-01 MM-02 MM-19 MM-20 |
| m7 | Customer support | Session intelligence, errores, remediation queue | 3-panel layout (top-vitals + bottom-left-rings + bottom-right-errors) | top-vitals-5items / donut-rings-6pcs / session-sparklines-empty / error-patterns-3cards / remediation-queue-3items | Donut progress rings SVG (6 rings, circumference 201.06, r=32, stroke-dashoffset calculado por porcentaje real) | --mais-navy --mais-blue --mais-cyan --mais-green --mais-lime Clash-Display DM-Sans | 3.5 | 13.1 | E: DS-11 RUNNABILITY_GAP sparklines vacios / L: rings render / - | Path C Hybrid (rings estáticos + SSE para live updates, RUNNABILITY_GAP DS-11) | G-01 G-02 G-04 G-06 G-07 F-GC-02 F-GC-03 F-GC-04 F-MR-01 | MM-21 MM-22 MM-23 |
| m8 | Security/Monitoring | Release gate, hardening checks, CVE status | Big-banner-header + 2-column-grid (full-width items) | release-gate-PASS-banner / treemap-SVG-surface / health-checks-5items / security-rules-audit / dependency-table | Treemap SVG placeholder (700x200, 10 rect blocks, 6 colores por dominio, tooltip aria) | --mais-navy --mais-blue --mais-cyan --mais-green --mais-sky Clash-Display DM-Sans | 1.1 | 11.8 | E: health-checks NO-DATA (0 checks_ran) / - / - | Path A Static | G-01 G-02 G-06 G-07 G-08 F-MR-01 | MM-16 MM-17 MM-18 |
| m9 | HR/People | Agent tier distribution, skill coverage, team analytics | 40/60 horizontal split (tree-left + analytics-right) | accordion-tier-tree-4levels / tier-donut-SVG-G-05 / bubble-chart-CSS-9domains / LOC-budget-table | Bubble chart CSS (9 absolutamente posicionados, tamaño variable, colores domain, tabindex a11y) | --mais-navy --mais-blue --mais-cyan --mais-green --mais-lime Clash-Display DM-Sans | 2.4 | 12.3 | - / L: accordion expand / - | Path A Static | G-01 G-02 G-05 G-06 F-MR-01 F-MR-09 | MM-01 MM-05 MM-06 MM-07 |
| m10 | Project/Delivery | CHANGELOG delta, branch status, PR pipeline | Timeline-centric single-column (max-width 1000px) | branch-status-header / changelog-delta-5commits / commit-velocity-7days / gantt-horizontal-CSS / release-readiness-checklist | Gantt horizontal CSS (5 feature rows, .g-bar absolute positioned, width/left % inline style, 2-color segments) | --mais-navy --mais-blue --mais-cyan --mais-green --mais-lime Clash-Display DM-Sans | 2.0 | 11.4 | E: FAIL readiness item / L: velocity bars / - | Path A Static | G-01 G-02 G-03 G-06 G-08 F-MR-04 | MM-19 MM-20 MM-22 |

---

## B-SELECTION — Delta QA Confirmation

**Anti-triviality verificada**: PASS

| Check | Estado | Evidencia |
|-------|--------|-----------|
| Layouts unicos (10/10) | PASS | 3col-grid / icon-nav+scroll / split-60-40 / masonry-3col / fullwidth-centered / main+sidebar / 3-panel / banner+2col / 40-60-split / timeline-single-col |
| Signature components unicos (10/10) | PASS | sparkline / heatmap-JS / gauge-SVG / funnel-CSS / waterfall-SVG / timeline-vertical / donut-rings / treemap-SVG / bubble-CSS / gantt-CSS |
| Secciones distintas (10/10) | PASS | Ningún m# repite mismo orden de secciones |
| BRANDBOOK tokens en :root (10/10) | PASS | Clash Display + DM Sans en todos / --mais-navy dominante / 0 colores hardcodeados fuera de :root |
| Fixture data real (10/10) | PASS | Valores de Fase A: 34/38/12/43/41/4/270/93/106/f8fda19/feature-dashboard |
| Estados E/L/Err >= 3 templates | PASS | m1 E+L / m3 L+Err / m4 E / m5 E / m7 E+L / m8 E / m10 E+L = 7 templates con estados |
| Drill-down >= 2 templates | PASS | m7 (modal focus-trap) + m9 (accordion tree) |
| Budget CSS <= 25KB (10/10) | PASS | Max: m7 13.1KB — todos dentro del limite |
| Budget JS <= 8KB (10/10) | PASS | Max: m7 3.5KB — todos dentro del limite |
| Standalone (file:// sin build) | PASS | 0 dependencias externas en los 10 archivos |
| A11y: skip-link + focus-visible + aria-live | PASS | Implementado en todos los templates |
| RUNNABILITY_GAPs documentados | PASS | DS-10 DS-11 DS-12 DS-13 declarados con fallback visual |

**Budget exceptions**: Ninguna — todos los templates dentro de limite (CSS <=25KB / JS <=8KB).

---

## RUNNABILITY_GAPs activos (Fase B)

| DS | Path esperado | Estado | Fallback en templates |
|----|--------------|--------|-----------------------|
| DS-10 | `.claude/Framework/logs/bot-audit.jsonl` | NO EXISTE (hay mais-audit.jsonl) | "Bot offline" empty state — m7 |
| DS-11 | `.claude/Framework/logs/session_metrics.jsonl` | NO EXISTE | Empty sparklines + nota RUNNABILITY_GAP — m7 |
| DS-12 | `http://localhost:5173/api/system/metrics` | Server no activo | Fixture static data en todos los templates |
| DS-13 | `http://localhost:3333/events` | Server no activo | SSE offline indicator — m3 |

---

## Files

```
.claude/templates/html/ultra/dashboards/
  m1.html   24.3 KB  Executive Overview
  m2.html   20.5 KB  Product Analytics
  m3.html   18.4 KB  Executor Timeline
  m4.html   18.1 KB  Memory Explorer
  m5.html   15.8 KB  Framework Health Economics
  m6.html   16.6 KB  Agent Operations
  m7.html   21.2 KB  Session Intelligence
  m8.html   16.0 KB  Security/Monitoring
  m9.html   21.6 KB  Agent Analytics
  m10.html  19.2 KB  Project Delivery
  _index.md         This file
```

---

*MAIS+ Framework v10.3.2 | Fase B v2.0 | 28-defDashboard | Generated: 2026-03-05*
