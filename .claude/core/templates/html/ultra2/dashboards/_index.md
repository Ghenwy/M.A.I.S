# DASHBOARDS ULTRA - Index

**Vertical:** dashboards
**Total Templates:** 10
**Domain Split:** m1-m5 (MAIS+ Brandbook product_ui), m6-m10 (Premium libre)

---

## Templates Overview

| # | Pattern | Objetivo | Secciones | Signature Component | Brandbook | JS | Budget | Estados |
|---|---------|----------|-----------|---------------------|-----------|----|--------|---------|
| m1 | Executive Overview | KPI grid, data table, filters, drill-down | Header, KPI Cards, Filters, Table w/Drill-down, Charts, CTA, Footer | KPI Card Grid + Drill-down Table | product_ui | ~2KB | CSS: 18KB | E/L/Err |
| m2 | Product Analytics | Funnel, charts, user metrics, drill-down | Header, User Metrics, Conversion Funnel, Events Table, Charts, CTA, Footer | SVG Funnel Visualization | product_ui | ~2KB | CSS: 16KB | E/L/Err |
| m3 | Sales CRM | Pipeline, deals, performance, drill-down | Header, Pipeline Stages, Deals Table w/Drill-down, Performance, CTA, Footer | Pipeline Stage Cards | product_ui | ~2KB | CSS: 17KB | E/L/Err |
| m4 | Marketing Performance | Campaigns, channels, attribution, ROI | Header, Campaign Cards, Channel Table, Attribution Charts, CTA, Footer | Campaign Cards + Attribution | product_ui | 0KB | CSS: 15KB | E/L/Err |
| m5 | Finance P&L | Waterfall, variance analysis, budget tracking | Header, P&L Summary, Waterfall Chart, Variance Table, Budget Grid, CTA, Footer | SVG Waterfall Chart | product_ui | 0KB | CSS: 14KB | E/L/Err |
| m6 | Operations/Logistics | Live status, shipments, KPIs, map | Header, Live Status, Map Placeholder, Shipments Table, Metrics, CTA, Footer | Live Status Grid + Map | premium | 0KB | CSS: 16KB | E/L/Err |
| m7 | Customer Support | Tickets, agent stats, SLA, drill-down | Header, Ticket Summary, Tickets w/Drill-down, Agent Cards, SLA, CTA, Footer | Ticket Queue + Drill-down | premium | ~2KB | CSS: 17KB | E/L/Err |
| m8 | Security/Monitoring | Threat map, alerts, drill-down panel | Header, Security Status, Threat Map, Alerts w/Drill-down, Health, CTA, Footer | Threat Map + Alert Panel | premium | ~2KB | CSS: 18KB | E/L/Err |
| m9 | HR/People | Org chart, headcount, onboarding, attrition | Header, Headcount, Org Chart, Onboarding Pipeline, Attrition, CTA, Footer | Org Chart + Onboarding | premium | 0KB | CSS: 15KB | E/L/Err |
| m10 | Project/Delivery | Gantt, sprints, burndown, drill-down | Header, Project Status, Gantt Chart, Sprint Board, Burndown, CTA, Footer | SVG Gantt + Burndown | premium | 0KB | CSS: 18KB | E/L/Err |

---

## A11y Features (All Templates)

- **Skip-link:** `.skip-link` for keyboard navigation
- **Focus visible:** `:focus-visible` styles on all interactive elements
- **ARIA landmarks:** `role="navigation"`, `role="main"`, `aria-labelledby`
- **ARIA current:** `aria-current="page"` on active nav
- **ARIA expanded:** `aria-expanded` on drill-down rows
- **Labels:** All inputs have associated labels with `aria-describedby` where needed
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` blocks animations
- **Tab order:** Logical tab order with `tabindex="0"` on interactive rows
- **Color contrast:** WCAG AA compliant (4.5:1 minimum)

---

## States Included

| Template | Empty State | Loading State | Error State |
|----------|-------------|---------------|-------------|
| m1 | Yes (inline CSS) | Yes (spinner + skeleton) | Yes (alert box) |
| m2 | Yes (inline) | Yes (spinner) | Yes (alert) |
| m3 | Yes (inline) | Yes (spinner) | Yes (alert) |
| m4 | Yes (inline) | Yes (spinner) | Yes (alert) |
| m5 | Yes (inline) | Yes (spinner) | Yes (alert) |
| m6 | Yes (inline) | Yes (spinner) | Yes (alert) |
| m7 | Yes (inline) | Yes (spinner) | Yes (alert) |
| m8 | Yes (inline) | Yes (spinner) | Yes (alert) |
| m9 | Yes (inline) | Yes (spinner) | Yes (alert) |
| m10 | Yes (inline) | Yes (spinner) | Yes (alert) |

---

## Drill-down Implementation

Templates with master-detail drill-down functionality:

| Template | Drill-down Type | Trigger |
|----------|-----------------|---------|
| m1 | Table row expand | Click/Enter on row |
| m2 | Funnel step expand | Click/Enter on bar |
| m3 | Deal row expand | Click/Enter on row |
| m7 | Ticket row expand | Click/Enter on row |
| m8 | Alert row expand | Click/Enter on row |

---

## File Structure

```
.claude/core/templates/html/ultra2/dashboards/
|-- _index.md                        # This file
|-- m1-executive-overview.html       # Executive KPI dashboard
|-- m2-product-analytics.html        # Product analytics dashboard
|-- m3-sales-crm.html                # Sales CRM dashboard
|-- m4-marketing-performance.html    # Marketing dashboard
|-- m5-finance-pl.html               # Finance P&L dashboard
|-- m6-operations-logistics.html     # Operations dashboard
|-- m7-customer-support.html         # Support dashboard
|-- m8-security-monitoring.html      # Security dashboard
|-- m9-hr-people.html                # HR dashboard
|-- m10-project-delivery.html        # Project management dashboard
```

---

## Design Tokens Used

### MAIS+ Brandbook (m1-m5)
- `--mais-navy`: #0B0B45 (dark background, danger)
- `--mais-blue`: #1E90FF (primary actions)
- `--mais-cyan`: #00BFFF (info, highlights)
- `--mais-sky`: #87CEEB (soft surfaces)
- `--mais-green`: #32CD32 (success)
- `--mais-lime`: #7FFF00 (warnings)
- `--mais-ink`: #333333 (text)
- `--mais-white`: #FFFFFF (background)

### Premium (m6-m10)
Custom dark theme with:
- `--bg-main`: Dark background
- `--bg-card`: Card surfaces
- `--primary`: Accent color (varies per template)
- `--success`, `--warning`, `--danger`: Status colors

---

## Usage

1. Copy template to your project
2. Replace fixture data with real data
3. Connect JS drill-down handlers to your data layer
4. Integrate map/chart placeholders with real libraries (Mapbox, Chart.js, etc.)
5. Customize colors via CSS custom properties

---

*Generated by MAIS+ Framework - Dashboards ULTRA v1.0*
*2026-02-17*
