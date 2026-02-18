# MAIS+ Portfolio Templates Index

**Vertical**: Portfolio
**Generated**: 2025-02-17
**Templates**: 10
**Brandbook**: marketing/general/light

---

## Templates Overview

| m# | Template | Objetivo | Pattern | Secciones | Componentes | usa_brandbook | JS | CSS Budget | JS Budget |
|----|----------|----------|---------|-----------|-------------|---------------|-----|------------|-----------|
| m1 | Portfolio Home | Landing principal del portfolio | Hero + Featured Projects + Skills + CTA | 4 | hero-visual, project-card, skill-category, floating-badges | Si | No | ~24KB | 0KB |
| m2 | Project Gallery | Galeria con filtros | Grid/List view + Category chips + Tech tags | 2 | filter-chips, tech-filters, search-input, view-toggle, project-card | Si | Si (filtros) | ~22KB | ~3KB |
| m3 | Case Study | Detalle de proyecto con metricas | Problem/Approach/Result + KPIs | 5 | problem-box, approach-grid, metrics-grid, outcome-cards, case-nav | Si | No | ~20KB | 0KB |
| m4 | About | Pagina sobre el profesional | Bio + Values + Timeline + Stats | 4 | value-card, timeline, stats-grid, avatar-section | Si | No | ~18KB | 0KB |
| m5 | Services | Servicios ofrecidos | Service cards + Pricing + Process | 3 | service-card, service-features, process-steps, pricing | Si | No | ~19KB | 0KB |
| m6 | Resume/CV | Curriculum vitae | Timeline format + Skills bars + Sidebar | 4 | experience-timeline, skill-bars, cert-item, education-item | Si | Si (print) | ~20KB | ~1KB |
| m7 | Contact | Formulario de contacto | Form with validation + States | 2 | contact-form, validation-states, social-links, availability-card | Si | Si (validacion) | ~21KB | ~4KB |
| m8 | Testimonials | Testimonios de clientes | Cards + Carousel + Stats bar | 3 | testimonial-card, rating-stars, featured-testimonial, stats-bar | Si | No | ~19KB | 0KB |
| m9 | Speaking/Press | Apariciones en medios | Tabs + Talks + Publications + Media | 4 | talk-card, publication-item, media-card, tab-buttons | Si | Si (tabs) | ~20KB | ~1KB |
| m10 | Lead Capture | Landing captacion leads | 2-column layout + Benefits + Form | 2 | lead-form, benefits-list, social-proof, trust-badges | Si | Si (validacion) | ~18KB | ~3KB |

---

## Signature Components (Extra Acceptance)

| Template | Signature Component | Description |
|----------|---------------------|-------------|
| **m2** | Filter Chips + Tech Tags | UI filters with category chips, technology tags, and search functionality |
| **m3** | Problem/Approach/Result | Case study structure with KPIs, metrics (percentages, outcomes), and outcome cards |
| **m6** | Timeline Skills | CV with timeline format for experience and visual skill bars |
| **m7** | Form Validation States | Contact form with real-time validation, success/error/loading states |

---

## States Coverage (Empty/Loading/Error)

| Template | Empty State | Loading State | Error State |
|----------|-------------|---------------|-------------|
| m2 | Si (no results) | No | No |
| m7 | No | Si (submit) | Si (validation + server) |
| m10 | No | Si (submit) | Si (validation) |

---

## Budget Compliance

| Template | CSS Size | JS Size | Meets Budget |
|----------|----------|---------|--------------|
| m1 | ~24KB | 0KB | Si (CSS < 25KB, JS < 8KB) |
| m2 | ~22KB | ~3KB | Si |
| m3 | ~20KB | 0KB | Si |
| m4 | ~18KB | 0KB | Si |
| m5 | ~19KB | 0KB | Si |
| m6 | ~20KB | ~1KB | Si |
| m7 | ~21KB | ~4KB | Si |
| m8 | ~19KB | 0KB | Si |
| m9 | ~20KB | ~1KB | Si |
| m10 | ~18KB | ~3KB | Si |

---

## Accessibility Features

All templates include:
- Skip-link for keyboard navigation
- `:focus-visible` styles
- `aria-current="page"` for navigation
- `aria-label` for icons and interactive elements
- `role` attributes for semantic structure
- `prefers-reduced-motion` media query support
- Proper heading hierarchy (h1 > h2 > h3)
- Form labels with `aria-describedby` for hints/errors

---

## Design System Tokens (Common)

```css
:root {
    /* MAIS+ Marketing Tokens */
    --primary-100: #E8F5E0;
    --primary-500: #6DBE45;
    --primary-600: #5DA539;
    --primary-700: #4E9D2D;
    --secondary-100: #E6F3FA;
    --secondary-500: #0E76BC;
    --secondary-700: #085A8F;

    /* Spacing */
    --space-xs: 0.25rem;
    --space-sm: 0.5rem;
    --space-md: 1rem;
    --space-lg: 1.5rem;
    --space-xl: 2rem;
    --space-2xl: 3rem;
    --space-3xl: 4rem;

    /* Border Radius */
    --radius-sm: 0.25rem;
    --radius-md: 0.5rem;
    --radius-lg: 1rem;

    /* Shadows */
    --shadow-sm: 0 1px 2px rgba(0,0,0,0.05);
    --shadow-md: 0 4px 6px rgba(0,0,0,0.07);
    --shadow-lg: 0 10px 25px rgba(0,0,0,0.1);

    /* Typography Scale */
    --text-xs: 0.75rem;
    --text-sm: 0.875rem;
    --text-base: 1rem;
    --text-lg: 1.125rem;
    --text-xl: 1.25rem;
    --text-2xl: 1.5rem;
    --text-3xl: 2rem;
    --text-4xl: 2.5rem;
}
```

---

## File Tree

```
.claude/core/templates/html/advanced/portfolio/
├── _index.md                    # This file
├── m1-portfolio-home.html       # Portfolio landing page
├── m2-project-gallery.html      # Project gallery with filters
├── m3-case-study.html           # Case study detail page
├── m4-about.html                # About page
├── m5-services.html             # Services page
├── m6-resume.html               # Resume/CV page
├── m7-contact.html              # Contact form page
├── m8-testimonials.html         # Testimonials page
├── m9-speaking-press.html       # Speaking & Press page
└── m10-lead-capture.html        # Lead capture landing
```

---

## Navigation Links

All templates are interconnected:
- Header navigation links to: m1, m2, m4, m5, m7
- Footer navigation links to: m1, m2, m4, m7
- CTA buttons link to relevant pages (m2, m7, m10)
- Case studies linked from m2 project cards

---

## Copy/Fixtures Included

Each template includes realistic Spanish copy:
- Project names: FintechFlow, EcoMarket, TeamSync Pro, HealthTrack, FitQuest, etc.
- Client testimonials with names and companies
- Service descriptions and pricing
- Skills and technologies
- Timeline entries with companies and roles
- Media appearances and publications

---

*MAIS+ Portfolio Templates v1.0 | Generated 2025-02-17*
