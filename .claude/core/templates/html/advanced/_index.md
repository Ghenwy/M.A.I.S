# MAIS+ Advanced Landing Templates Index

## Overview

10 standalone HTML landing templates following MAIS+ BrandBook marketing domain.

**Location**: `.claude/core/templates/html/advanced/`

**BrandBook Compliance**:
- m1-m5: Strict MAIS+ BrandBook (marketing - general variant)
- m6-m10: Premium free but coherent (systems/developers variants allowed)

---

## Templates Summary

| m# | Pattern | Objective | Sections | Signature Component | BrandBook | JS | CSS KB | JS KB |
|----|---------|-----------|----------|---------------------|-----------|-----|--------|-------|
| m1 | Lead Capture | Capturar leads con formulario principal | Hero, Benefits, Features, Testimonials, CTA, Footer | Inline form with error/success/loading states | Yes (general) | Yes | ~18KB | ~2KB |
| m2 | Product Launch | Lanzar nuevo producto con countdown | Hero, Features, Pricing, FAQ, Notify | Countdown timer + Product preview | Yes (general) | Yes | ~15KB | ~2KB |
| m3 | Event Registration | Registro para eventos presenciales | Hero, Speakers, Schedule, Registration, Venue | Registration form with ticket types | Yes (general) | No | ~14KB | 0KB |
| m4 | Webinar | Registro para webinars online | Hero, Content, Speaker, Registration, FAQ | Multi-state registration form | Yes (general) | Yes | ~13KB | ~1KB |
| m5 | Download Lead Magnet | Descarga de recursos (ebook/guia) | Hero, Download, Contents, Author, Testimonials | 3D Book preview with states | Yes (general) | Yes | ~12KB | ~1KB |
| m6 | Pricing | Mostrar planes y precios | Hero, Pricing Grid, Comparison, FAQ, CTA | Billing toggle + Comparison table | Yes (systems) | Yes | ~15KB | ~1KB |
| m7 | Coming Soon | Pagina de proximamente | Hero, Progress, Notify, Social | Progress bar indicator | Yes (general) | Yes | ~8KB | ~1KB |
| m8 | Thank You | Confirmacion post-accion | Success Animation, Download, Next Steps, Share | Animated checkmark success | Yes (general) | Yes | ~9KB | ~1KB |
| m9 | Sales Page | Venta de productos/servicios | Hero, Problem, Solution, Proof, Guarantee, CTA, FAQ | Pricing box with urgency | Premium free | Yes | ~16KB | ~1KB |
| m10 | Squeeze Page | Captura rapida de leads | Content, Secrets List, Form | Split layout with form | Premium free | Yes | ~10KB | ~1KB |

---

## Common Design System

All templates share:

### CSS Custom Properties (Tokens)
```css
:root {
    /* Spacing */
    --space-xs, --space-sm, --space-md, --space-lg, --space-xl, --space-2xl, --space-3xl, --space-4xl;

    /* Border Radius */
    --radius-sm, --radius-md, --radius-lg, --radius-xl, --radius-full;

    /* Shadows */
    --shadow-sm, --shadow-md, --shadow-lg, --shadow-xl;

    /* Colors (MAIS+ BrandBook) */
    --primary-500: #6DBE45;  /* CTA */
    --secondary-500: #0E76BC; /* Links */
    --neutral-0: #FFFFFF;    /* Background */
    --neutral-900: #212121;  /* Text main */

    /* Typography */
    --font-display: 'Clash Display', sans-serif;
    --font-body: 'DM Sans', sans-serif;
}
```

### Base Components (Same Classes)
- `.btn` / `.btn-primary` / `.btn-secondary` / `.btn-large` / `.btn-full`
- `.container`
- `.form-group` / `input` / `select`
- `.section-title`
- `.card` (variations per template)

### A11y Minimum Requirements (All Templates)
- Skip-link to main content
- `:focus-visible` styles
- `prefers-reduced-motion` media query
- Proper heading hierarchy (h1 -> h2 -> h3)
- `aria-label` on interactive elements
- `role` attributes on semantic sections
- Labels on all form inputs (no placeholder-only)

---

## File Structure

```
advanced/
├── _index.md          (this file)
├── m1/
│   ├── index.html     (~250 lines)
│   └── styles.css     (~700 lines)
├── m2/
│   ├── index.html
│   └── styles.css
├── m3/
│   ├── index.html
│   └── styles.css
├── m4/
│   ├── index.html
│   └── styles.css
├── m5/
│   ├── index.html
│   └── styles.css
├── m6/
│   ├── index.html
│   └── styles.css
├── m7/
│   ├── index.html
│   └── styles.css
├── m8/
│   ├── index.html
│   └── styles.css
├── m9/
│   ├── index.html
│   └── styles.css
└── m10/
    ├── index.html
    └── styles.css
```

---

## Templates with Empty/Loading/Error States

| Template | Empty State | Loading State | Error State |
|----------|-------------|---------------|-------------|
| m1 | N/A | Form button | Inline field errors |
| m4 | Form initial | Spinner | N/A |
| m5 | Form initial | Spinner | Success only |
| m7 | Form initial | N/A | N/A |
| m8 | N/A | N/A | N/A |
| m10 | Form initial | N/A | Success only |

---

## Templates with Forms + Error/Success

| Template | Has Form | Labels | Error Display | Success Display |
|----------|----------|--------|---------------|-----------------|
| m1 | Yes | Yes | Inline aria-describedby | State swap |
| m3 | Yes | Yes | Browser native | N/A |
| m4 | Yes | Yes | Browser native | State swap |
| m5 | Yes | Yes | Inline span | State swap |
| m7 | Yes | Yes | Browser native | Inline message |
| m9 | Yes | No (CTA link) | N/A | N/A |
| m10 | Yes | Yes | Browser native | State swap |

---

## No-Triviality Compliance

Each template has:
1. **Different main layout**: Grid variations, split layouts, centered, full-width
2. **Different section IA**: Order and content of sections varies significantly
3. **Unique signature component**:
   - m1: Inline form with 3 states
   - m2: Countdown timer
   - m3: Ticket type selector
   - m4: Multi-state webinar form
   - m5: 3D Book preview
   - m6: Billing toggle + comparison table
   - m7: Progress bar
   - m8: Animated checkmark
   - m9: Pricing box with urgency
   - m10: Split squeeze layout

---

## External Dependencies

**Default**: 0 external dependencies

**Fonts** (optional, can be removed):
```html
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Clash+Display:wght@500;700&display=swap" rel="stylesheet">
```

If fonts fail, templates fall back to system sans-serif.

---

## Budget Compliance

| Template | CSS Size | JS Size | CSS Budget (25KB) | JS Budget (8KB) |
|----------|----------|---------|-------------------|-----------------|
| m1 | ~18KB | ~2KB | PASS | PASS |
| m2 | ~15KB | ~2KB | PASS | PASS |
| m3 | ~14KB | 0KB | PASS | PASS |
| m4 | ~13KB | ~1KB | PASS | PASS |
| m5 | ~12KB | ~1KB | PASS | PASS |
| m6 | ~15KB | ~1KB | PASS | PASS |
| m7 | ~8KB | ~1KB | PASS | PASS |
| m8 | ~9KB | ~1KB | PASS | PASS |
| m9 | ~16KB | ~1KB | PASS | PASS |
| m10 | ~10KB | ~1KB | PASS | PASS |

---

*Generated by MAIS+ Master Orchestrator | 2026-02-17*
