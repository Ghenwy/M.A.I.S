# SaaS HTML Templates Index - CloudFlow Platform

**Location**: `.claude/core/templates/html/ultra/saas/`
**Product**: CloudFlow SaaS Platform
**Currency**: EUR
**Last Updated**: 2026-02-17

---

## Templates Summary

| m# | Pattern | Objetivo | Secciones | Signature Component | BrandBook | JS | Budgets | Estados |
|----|---------|----------|-----------|---------------------|-----------|-----|---------|---------|
| m1 | Pricing tiers | Mostrar planes y precios con toggle mensual/anual | Header, Hero pricing, Features, FAQ, Footer | Pricing cards con toggle monthly/yearly | marketing/general | <2KB | CSS:<25KB, JS:<8KB | E/L/Err |
| m2 | Feature comparison | Comparar features entre planes | Header, Comparison table, Plan selector, Footer | Comparison table con check/X icons | marketing/general | <1KB | CSS:<25KB, JS:<8KB | - |
| m3 | Signup funnel | Flujo de registro multi-paso | Header, Progress steps, Form fields, Success, Footer | Signup funnel con progress steps | marketing/general | <3KB | CSS:<25KB, JS:<8KB | E/L/Err |
| m4 | Trial activation | Activacion de trial con tarjeta | Header, Card form, Summary, Confirmation, Footer | Trial activation con credit card form | product_ui | <2KB | CSS:<25KB, JS:<8KB | E/Err |
| m5 | Onboarding wizard | Wizard de configuracion inicial | Header, Step navigation, Content areas, Skip option, Footer | Onboarding wizard con skip option | product_ui | <4KB | CSS:<25KB, JS:<8KB | E/L |
| m6 | Billing portal | Portal de facturacion y pagos | Header, Invoice history, Payment methods, Usage, Footer | Billing portal con invoice history | product_ui | <3KB | CSS:<25KB, JS:<8KB | E/L/Err |
| m7 | Usage dashboard | Dashboard de uso del producto | Header, Metrics cards, Quota bars, Alerts, Footer | Usage dashboard con quota bars | product_ui | <2KB | CSS:<25KB, JS:<8KB | E/L |
| m8 | Integration marketplace | Marketplace de integraciones | Header, Category filters, Integration cards, Search, Footer | Integration marketplace con category filters | marketing/developers | <2KB | CSS:<25KB, JS:<8KB | E/L |
| m9 | API docs | Documentacion de API | Header, Sidebar nav, Endpoint cards, Code blocks, Footer | API docs con sidebar + code syntax | marketing/developers | <2KB | CSS:<25KB, JS:<8KB | E/L |
| m10 | Status page | Pagina de estado del servicio | Header, Status indicators, Incident timeline, Subscribe, Footer | Status page con incident timeline | marketing/systems | <1KB | CSS:<25KB, JS:<8KB | E/L/Err |

---

## BrandBook Domain Mapping

| Templates | Domain | Variant | Primary CTA | Secondary |
|-----------|--------|---------|-------------|-----------|
| m1, m2, m3 | marketing | general | #6DBE45 (green) | #0E76BC (blue) |
| m4, m5, m6, m7 | product_ui | - | #1E90FF (blue) | #32CD32 (green) |
| m8, m9 | marketing | developers | #F28C28 (orange) | #0E76BC (blue) |
| m10 | marketing | systems | #0E76BC (blue) | #6DBE45 (green) |

---

## Pricing Plans (m1, m2)

| Plan | Monthly | Yearly (20% off) | Storage | Users | API Calls | Integrations | Support |
|------|---------|------------------|---------|-------|-----------|--------------|---------|
| Starter | 29 EUR | 23 EUR/mes | 10 GB | 3 | 10K/mes | 5 | Email |
| Professional | 79 EUR | 63 EUR/mes | 100 GB | 15 | 100K/mes | 25 | Priority |
| Enterprise | 199 EUR | 159 EUR/mes | 1 TB | Ilimitados | 1M/mes | Ilimitadas | 24/7 |

---

## Design System (Common to All)

```css
:root {
    /* Colors */
    --color-primary: #6DBE45;
    --color-primary-hover: #5DA539;
    --color-secondary: #0E76BC;
    --color-success: #32CD32;
    --color-warning: #F59E0B;
    --color-danger: #EF4444;
    --color-bg: #FFFFFF;
    --color-bg-alt: #FAFAFA;
    --color-card: #FFFFFF;
    --color-text: #212121;
    --color-text-muted: #757575;
    --color-border: #E8E8E8;

    /* Spacing */
    --space-xs: 0.25rem; --space-sm: 0.5rem; --space-md: 1rem;
    --space-lg: 1.5rem; --space-xl: 2rem; --space-2xl: 3rem; --space-3xl: 4rem;

    /* Border Radius */
    --radius-sm: 0.25rem; --radius-md: 0.5rem; --radius-lg: 1rem;

    /* Shadows */
    --shadow-sm: 0 1px 2px rgba(0,0,0,0.05);
    --shadow-md: 0 4px 6px rgba(0,0,0,0.07);
    --shadow-lg: 0 10px 25px rgba(0,0,0,0.1);
}
```

---

## Common Component Classes

| Class | Description |
|-------|-------------|
| `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-outline` | Button variants |
| `.card`, `.card-body`, `.card-header` | Card components |
| `.input`, `.select`, `.label`, `.textarea` | Form inputs |
| `.badge`, `.badge-success`, `.badge-warning`, `.badge-danger`, `.badge-new` | Status badges |
| `.table`, `.table-striped` | Table styles |
| `.toast`, `.toast-container` | Notification toasts |
| `.modal`, `.modal-overlay`, `.modal-content` | Modal dialogs |
| `.toggle`, `.toggle-switch` | Pricing toggle (m1) |

---

## A11y Requirements (All Templates)

- [x] Skip-link to main content
- [x] `:focus-visible` styles on all interactive elements
- [x] `aria-current="page"` in active nav items
- [x] `prefers-reduced-motion` media query
- [x] Labels on all form inputs (real labels, not placeholder-only)
- [x] Errors with `aria-describedby`
- [x] Modals with focus trap + Escape key + restore focus
- [x] Toasts with `aria-live="polite"` or `aria-live="assertive"`
- [x] Semantic HTML structure
- [x] Pricing toggle with `role="switch"`, `aria-checked`, `aria-label`

---

## State Coverage

| Template | Empty | Loading | Error |
|----------|-------|---------|-------|
| m1 Pricing | Yes | Yes | Yes |
| m3 Signup | Yes | Yes | Yes |
| m4 Trial | Yes | - | Yes |
| m5 Onboarding | Yes | Yes | - |
| m6 Billing | Yes | Yes | Yes |
| m7 Usage | Yes | Yes | - |
| m8 Marketplace | Yes | Yes | - |
| m9 API Docs | Yes | Yes | - |
| m10 Status | Yes | - | Yes |

---

## File Structure

```
.claude/core/templates/html/ultra/saas/
|-- _index.md           # This file
|-- m1/
|   `-- index.html      # Pricing tiers
|-- m2/
|   `-- index.html      # Feature comparison
|-- m3/
|   `-- index.html      # Signup funnel
|-- m4/
|   `-- index.html      # Trial activation
|-- m5/
|   `-- index.html      # Onboarding wizard
|-- m6/
|   `-- index.html      # Billing portal
|-- m7/
|   `-- index.html      # Usage dashboard
|-- m8/
|   `-- index.html      # Integration marketplace
|-- m9/
|   `-- index.html      # API docs
`-- m10/
    `-- index.html      # Status page
```

---

*CloudFlow SaaS Templates v1.0 | MAIS+ Framework*
