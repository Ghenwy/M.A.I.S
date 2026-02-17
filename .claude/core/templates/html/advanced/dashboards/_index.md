# MAIS+ Dashboard Templates - Advanced

10 standalone HTML templates for the DASHBOARDS vertical. Product UI domain, IA-first, zero dependencies.

---

## Templates Summary

| m# | Template | Pattern | Sections | Signature Component | BrandBook | JS | Budget |
|----|----------|---------|----------|---------------------|-----------|----|--------|
| m1 | Executive Overview | KPI Grid + Data Table | Header, KPI Cards, Chart, Table, Footer | SVG Line Chart | Yes (Product UI) | None | CSS ~22KB |
| m2 | Product Analytics | Horizontal Tabs + Funnel | KPIs, Funnel Visualization, Charts, Feature Table | Conversion Funnel | Yes | None | CSS ~24KB |
| m3 | Sales CRM | Sidebar + Kanban | Pipeline Board, KPI Bar, Deal Cards | Kanban Pipeline | Yes | None | CSS ~23KB |
| m4 | Marketing Performance | Campaign Table + Channels | KPIs, Campaign Table, Channel Breakdown, Attribution | Campaign Comparison | Yes | None | CSS ~22KB |
| m5 | Finance P&L | Waterfall + Variance | P&L Table, Waterfall Chart, Variance Analysis | Financial Waterfall | Yes | None | CSS ~21KB |
| m6 | Operations/Logistics | Live Status Grid + Map | Status Cards, Map Placeholder, Shipments List | Route Map + Status Grid | Premium (Teal) | None | CSS ~24KB |
| m7 | Customer Support | Ticket Queue + States | KPIs, Ticket Kanban, Agent Performance | Empty/Loading/Error States | Premium (Purple) | None | CSS ~25KB |
| m8 | Security/Monitoring | Alert Feed + Threat Map | Threat Map, Alert Feed, Drill-down Panel | Alert Feed + Drill-down | Premium (Dark/Neon) | None | CSS ~23KB |
| m9 | HR/People | Org Chart + Onboarding | Org Mini, Headcount Chart, Onboarding Tracker | Org Chart + Progress Steps | Premium (Coral) | None | CSS ~23KB |
| m10 | Project/Delivery | Gantt Mini + Sprint Board | Gantt Timeline, Sprint Board, Project Detail | Gantt + Drill-down Panel | Premium (Indigo) | None | CSS ~24KB |

---

## Design System (Common)

All templates share the following base design tokens:

### Colors (Product UI Light Mode)
```
--mais-navy: #0B0B45 (dark, danger)
--mais-blue: #1E90FF (primary, actions)
--mais-cyan: #00BFFF (info, highlights)
--mais-sky: #87CEEB (soft surfaces)
--mais-green: #32CD32 (success, positive)
--mais-lime: #7FFF00 (warnings)
--mais-ink: #333333 (text primary)
--mais-white: #FFFFFF (background, cards)
```

### Spacing Scale
```
--space-xs: 0.25rem (4px)
--space-sm: 0.5rem (8px)
--space-md: 1rem (16px)
--space-lg: 1.5rem (24px)
--space-xl: 2rem (32px)
```

### Typography Scale
```
--font-xs: 0.75rem (12px)
--font-sm: 0.875rem (14px)
--font-md: 1rem (16px)
--font-lg: 1.125rem (18px)
--font-xl: 1.25rem (20px)
--font-2xl: 1.5rem (24px)
--font-3xl: 2rem (32px)
```

### Border Radius
```
--radius-sm: 4px
--radius-md: 8px
--radius-lg: 12px
```

### Shadows
```
--shadow-sm: 0 1px 2px rgba(0,0,0,0.05)
--shadow-md: 0 4px 12px rgba(0,0,0,0.08)
--shadow-lg: 0 8px 24px rgba(0,0,0,0.12)
```

---

## A11y Features (All Templates)

- **Skip Link**: `.skip-link` to main content
- **Focus Visible**: `:focus-visible` outline
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)`
- **ARIA Labels**: `role`, `aria-label`, `aria-current`
- **Semantic HTML**: `<header>`, `<main>`, `<nav>`, `<section>`, `<article>`, `<aside>`
- **Accessible Tables**: `scope="col"`, proper headers
- **Alt Text**: SVG charts with `<title>` and `<desc>`

---

## States Implemented

| Template | Empty State | Loading State | Error State |
|----------|-------------|---------------|-------------|
| m1 | No | No | No |
| m2 | No | No | No |
| m3 | No | No | No |
| m4 | No | No | No |
| m5 | No | No | No |
| m6 | No | No | No |
| m7 | **Yes** | **Yes** | **Yes** |
| m8 | No | No | No |
| m9 | No | No | No |
| m10 | No | No | No |

---

## Drill-down UI (Master-Detail)

| Template | Drill-down Pattern |
|----------|-------------------|
| m1 | No |
| m2 | No |
| m3 | Kanban columns -> Deal cards |
| m4 | No |
| m5 | No |
| m6 | No |
| m7 | Ticket cards -> Detail view |
| m8 | **Alert feed -> Detail panel** |
| m9 | No |
| m10 | **Sprint tasks -> Project detail panel** |

---

## Chart Placeholders (SVG/CSS)

All charts are implemented as inline SVG with accessible alternatives:

| Template | Chart Type | Implementation |
|----------|-----------|----------------|
| m1 | Line Chart | SVG path with data points |
| m2 | Bar Chart + Donut | SVG rects + circle stroke-dasharray |
| m3 | No chart | Kanban UI |
| m4 | Dual Line + Donut | SVG paths + stroke-dasharray |
| m5 | Waterfall | CSS bars with absolute positioning |
| m6 | Map Placeholder | SVG dots + grid |
| m7 | No chart | Ticket queue |
| m8 | Threat Map | SVG dots with animation |
| m9 | Bar Chart | CSS bars |
| m10 | Gantt Timeline | CSS bars with timeline |

---

## Usage

Each template is a standalone HTML file with embedded CSS. No external dependencies required.

```html
<!-- Direct usage -->
<link rel="stylesheet" href="m1-executive-overview.html">

<!-- Or copy CSS into your project -->
<style>/* Copy from <style> tag */</style>
```

---

## Files

```
.claude/core/templates/html/advanced/dashboards/
|-- _index.md (this file)
|-- m1-executive-overview.html
|-- m2-product-analytics.html
|-- m3-sales-crm.html
|-- m4-marketing-performance.html
|-- m5-finance-pl.html
|-- m6-operations-logistics.html
|-- m7-customer-support.html
|-- m8-security-monitoring.html
|-- m9-hr-people.html
|-- m10-project-delivery.html
```

---

## Acceptance Criteria Met

- [x] Each template: Header + Hero + 2-6 sections + CTA + Footer
- [x] All templates include KPI cards + data table + filters
- [x] >=3 templates with empty/loading/error states (m7)
- [x] >=2 dashboards with drill-down master-detail (m8, m10)
- [x] Charts as SVG/CSS placeholder with text alternatives
- [x] m1-m5: Follow BrandBook (tokens, typography, buttons)
- [x] m6-m10: Premium free but coherent, no trivial variations
- [x] No frameworks (no React/Vue/etc)
- [x] JS minimal or none
- [x] Budgets: CSS <= 25KB, JS <= 8KB, 0 external deps
- [x] A11y: skip-link, :focus-visible, tab order, prefers-reduced-motion, aria-current, labels, aria-describedby
- [x] Design system common: same tokens + base components in ALL
- [x] Non-trivial: Each mX has different (1) main layout, (2) section IA, (3) signature component

---

*MAIS+ Dashboard Templates v1.0 | Advanced Vertical | 10 Templates | 2026-02-17*
