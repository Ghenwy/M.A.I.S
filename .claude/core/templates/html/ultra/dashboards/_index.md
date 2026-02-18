# MAIS+ Dashboard Templates - Ultra Edition

**Location**: `.claude/core/templates/html/ultra/dashboards/`

**Generated**: 2026-02-17

**Compliance**: MAIS+ BrandBook (product_ui domain) | WCAG AA | ASCII 7-bit

---

## Summary Table

| m# | Pattern | Objetivo | Secciones | Signature Component | usa_brandbook | JS | CSS Budget | JS Budget | Estados (E/L/Err) |
|----|---------|----------|-----------|---------------------|---------------|----|-----------|-----------|-------------------|
| m1 | Executive overview | Dashboard ejecutivo con KPIs de alto nivel para C-level | KPI cards, filtros, tabla resumen, sparklines SVG | Executive KPI summary cards con sparklines | Si | ~2KB | ~18KB | <8KB | Si |
| m2 | Product analytics | Metricas de producto, engagement, retencion | KPIs, cohort table, engagement chart, features table | Cohort table con retencion por mes | Si | ~1KB | ~15KB | <8KB | No |
| m3 | Sales CRM | Pipeline de ventas, leads, oportunidades | KPIs, pipeline kanban, leads table, modal nuevo deal | Pipeline visual kanban 5 columnas | Si | ~2KB | ~17KB | <8KB | No |
| m4 | Marketing performance | Campaigns, ROI, conversion funnel | KPIs, conversion funnel, ROI chart, campaigns table | Funnel visualization con % y drops | Si | <1KB | ~16KB | <8KB | Si (loading, error) |
| m5 | Finance P&L | Profit & Loss, revenue, expenses, budget | KPIs, P&L breakdown, budget vs actual, chart | Revenue/Expense breakdown dual panel | Si | <1KB | ~14KB | <8KB | No |
| m6 | Operations | Operational metrics, SLAs, efficiency | KPIs, SLA gauges, service status, incidents | SLA gauge indicators SVG semicirculares | Si | <1KB | ~16KB | <8KB | No |
| m7 | Customer support | Tickets, CSAT, response time, agents | KPIs, ticket queue matrix, agents grid, table | Ticket queue matrix 4-prioridad (P1-P4) | Si | <1KB | ~18KB | <8KB | No |
| m8 | Security/Monitoring | Security alerts, uptime, performance | KPIs, security score, threat level, alert timeline | Alert timeline con dots por severidad | Si | <1KB | ~17KB | <8KB | No |
| m9 | HR/People | Employee metrics, hiring, attendance | KPIs, org chart, team distribution, attendance | Org chart placeholder interactivo | Si | <1KB | ~17KB | <8KB | No |
| m10 | Project/Delivery | Projects status, sprints, delivery metrics | KPIs, burndown chart, project cards, sprint board | Burndown chart SVG con ideal/actual | Si | <1KB | ~18KB | <8KB | Si (empty, error) |

---

## Design System Compliance

### Colors (MAIS+ Product UI)

```css
:root {
    --color-primary: #1E90FF;      /* mais-blue - primary actions */
    --color-primary-hover: #1677CC;
    --color-success: #32CD32;      /* mais-green - success states */
    --color-warning: #F59E0B;      /* warnings */
    --color-danger: #EF4444;       /* errors/critical */
    --color-bg: #F7FBFF;           /* surface-bg light */
    --color-card: #FFFFFF;         /* surface-card */
    --color-text: #333333;         /* mais-ink - text primary */
    --color-text-muted: #6B7280;
    --color-border: #E5E7EB;
    --mais-navy: #0B0B45;          /* dark background, danger base */
    --mais-blue: #1E90FF;
    --mais-cyan: #00BFFF;
    --mais-green: #32CD32;
}
```

### Spacing Scale

```css
--space-xs: 0.25rem;  /* 4px */
--space-sm: 0.5rem;   /* 8px */
--space-md: 1rem;     /* 16px */
--space-lg: 1.5rem;   /* 24px */
--space-xl: 2rem;     /* 32px */
--space-2xl: 3rem;    /* 48px */
--space-3xl: 4rem;    /* 64px */
```

### Border Radius

```css
--radius-sm: 0.25rem;  /* 4px */
--radius-md: 0.5rem;   /* 8px */
--radius-lg: 1rem;     /* 16px */
```

### Common Component Classes

All templates share these classes:

- **Buttons**: `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-icon`, `.btn-danger`
- **Cards**: `.card`, `.card-body`, `.card-header`
- **Forms**: `.input`, `.select`, `.label`, `.filter-group`
- **Badges**: `.badge`, `.badge-success`, `.badge-warning`, `.badge-danger`
- **Tables**: `.table`, `.table-sticky`
- **States**: `.loading-state`, `.empty-state`, `.error-state`
- **A11y**: `.sr-only`, `.skip-link`

---

## A11y Features (All Templates)

| Feature | Implementation |
|---------|----------------|
| Skip-link | `<a href="#main-content" class="skip-link">` |
| Focus visible | `:focus-visible` outline styles on all interactive |
| Aria-current | `aria-current="page"` in active nav items |
| Reduced motion | `@media (prefers-reduced-motion: reduce)` |
| Form labels | Real `<label>` elements with `for` attribute |
| Error descriptions | `aria-describedby` linking to error messages |
| Modal focus trap | JS focus trap + Escape key + restore focus |
| Toasts aria-live | `aria-live="polite"` or `aria-live="assertive"` |
| Semantic HTML | `<header>`, `<main>`, `<nav>`, `<section>`, `<article>` |
| Charts alternatives | `role="img"`, `aria-label`, `.sr-only` data tables |

---

## Extra Acceptance Criteria

### 1. KPI Cards + Tabla + Filtros

| Template | KPI Cards | Data Table | Filters |
|----------|-----------|------------|---------|
| m1 | 4 sparkline cards | Resumen dept | Periodo, Region, Buscar |
| m2 | 5 metricas | Features usage | Cohorte, Segmento |
| m3 | 5 pipeline metrics | Leads recientes | Propietario, Valor |
| m4 | 6 marketing KPIs | Campanas activas | Canal, Periodo |
| m5 | 6 financial KPIs | Budget vs Actual | Periodo, Moneda, Comparar |
| m6 | 5 ops KPIs | Incidentes recientes | Servicio, Entorno |
| m7 | 6 support KPIs | Tickets recientes | Estado, Prioridad, Agente |
| m8 | 5 security KPIs | Compliance status | Severidad, Tipo |
| m9 | 6 HR KPIs | Hiring pipeline | Dept, Ubicacion |
| m10 | 6 delivery KPIs | Delivery metrics | Estado, Equipo |

### 2. Master-Detail Drilldown (>=2 templates)

| Template | Master | Detail | Implementation |
|----------|--------|--------|----------------|
| **m2** | Engagement bar chart | Week detail panel | Click bar -> show week data |
| **m3** | Pipeline kanban cards | Deal detail modal | Click card -> open modal |

### 3. Charts with SVG/CSS + Text Alternative

| Template | Chart Type | SVG/CSS | Text Alternative |
|----------|------------|---------|------------------|
| m1 | Sparklines | SVG `<polyline>` | `.sr-only` table |
| m2 | Bar chart | CSS flex bars | `.sr-only` table |
| m4 | Funnel | CSS gradient bars | `.sr-only` table |
| m4 | ROI bars | CSS height bars | `.sr-only` table |
| m5 | Revenue/Expense | CSS bar groups | `.sr-only` table |
| m6 | SLA gauges | SVG semicircles | `.sr-only` table |
| m8 | Security score | CSS conic-gradient | aria-label |
| m10 | Burndown | SVG `<polyline>` | `.sr-only` table |

### 4. Empty/Loading/Error States (>=3 templates)

| Template | Empty | Loading | Error |
|----------|-------|---------|-------|
| m1 | Yes (hidden) | Yes (spinner) | Yes (styled) |
| m4 | No | Yes (spinner) | Yes (styled) |
| m10 | Yes (hidden) | No | Yes (hidden) |

---

## Signature Components

| m# | Component | Description |
|----|-----------|-------------|
| m1 | **Executive KPI Sparklines** | 4 cards con sparklines SVG, trend badges |
| m2 | **Cohort Retention Table** | Tabla con heat-map colors (high/medium/low) |
| m3 | **Pipeline Kanban** | 5 columnas (Prospectos->Cerrado), drag visual |
| m4 | **Conversion Funnel** | Funnel horizontal con % y drops entre etapas |
| m5 | **P&L Breakdown** | Dual panel Revenue/Expense con breakdown |
| m6 | **SLA Gauges** | 4 indicadores SVG semicirculares con thresholds |
| m7 | **Ticket Queue Matrix** | 4 columnas prioridad (P1-P4) con mini cards |
| m8 | **Alert Timeline** | Timeline vertical con dots por severidad |
| m9 | **Org Chart** | 3 niveles (CEO/Directors/Managers) interactivo |
| m10 | **Burndown Chart** | SVG con ideal line, actual line, scope line |

---

## Budget Compliance

| Template | CSS Size | JS Size | Status |
|----------|----------|---------|--------|
| m1 | ~18KB | ~2KB | OK |
| m2 | ~15KB | ~1KB | OK |
| m3 | ~17KB | ~2KB | OK |
| m4 | ~16KB | <1KB | OK |
| m5 | ~14KB | <1KB | OK |
| m6 | ~16KB | <1KB | OK |
| m7 | ~18KB | <1KB | OK |
| m8 | ~17KB | <1KB | OK |
| m9 | ~17KB | <1KB | OK |
| m10 | ~18KB | <1KB | OK |

**All templates within budget**: CSS <= 25KB, JS <= 8KB

---

## Sample Content

- **Empresa**: TechCorp S.L.
- **Periodo**: Q1 2024
- **KPIs comunes**: Revenue, Users, Conversion Rate, NPS, Active Sessions
- **Moneda**: EUR

---

## Usage

```bash
# Copy template to project
cp -r .claude/core/templates/html/ultra/dashboards/m1 /path/to/project/dashboards/

# View in browser
open /path/to/project/dashboards/m1/index.html
```

---

## File Structure

```
.claude/core/templates/html/ultra/dashboards/
|-- _index.md           # This file
|-- m1/
|   `-- index.html      # Executive Overview
|-- m2/
|   `-- index.html      # Product Analytics
|-- m3/
|   `-- index.html      # Sales CRM
|-- m4/
|   `-- index.html      # Marketing Performance
|-- m5/
|   `-- index.html      # Finance P&L
|-- m6/
|   `-- index.html      # Operations
|-- m7/
|   `-- index.html      # Customer Support
|-- m8/
|   `-- index.html      # Security/Monitoring
|-- m9/
|   `-- index.html      # HR/People
`-- m10/
    `-- index.html      # Project/Delivery
```

---

*MAIS+ Framework v9.9.1 | Dashboard Templates Ultra Edition | 2026-02-17*
