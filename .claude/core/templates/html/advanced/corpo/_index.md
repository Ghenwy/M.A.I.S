# MAIS+ Corporate Templates Index

10 templates HTML corporativos siguiendo MAIS+ BrandBook (marketing domain).

**Location**: `.claude/core/templates/html/advanced/corpo/`

**BrandBook Compliance**:
- m1-m5: Strict MAIS+ BrandBook (marketing - general variant)
- m6-m10: Premium free but coherent (marketing variants allowed)

---

## Templates Summary

| m# | Objetivo | Pattern | Secciones | Componentes | BrandBook | JS | CSS KB | JS KB |
|----|----------|---------|-----------|-------------|-----------|-----|--------|-------|
| m1 | Homepage | Hero + Services + About + Testimonials + CTA | Header, Hero, Services (3), About, Testimonials (3), CTA, Footer | Stats grid, Service cards, Testimonial cards, Skip-link | Yes (general) | Yes | ~22KB | ~0.5KB |
| m2 | About us | Story + Timeline + Values + Stats | Header, Hero, Story, Timeline (4), Values (4), Stats, CTA, Footer | Timeline vertical, Value cards, Animated counters | Yes (general) | No | ~18KB | 0 |
| m3 | Services | Services Grid + Process + Tech | Header, Hero, Services (4), Process (4), Technologies, CTA, Footer | Service cards with features, Process steps, Tech grid | Yes (general) | No | ~17KB | 0 |
| m4 | Team | Leadership + Team Grid + Join CTA | Header, Hero, Leadership (3), Team Grid (8), Join CTA, Footer | Member cards with social, Avatar initials, Hover effects | Yes (general) | No | ~16KB | 0 |
| m5 | Contact | Form + Info + Map | Header, Hero, Contact Info (5), Form, Map placeholder, Footer | Form with validation, States (loading/success/error), Info icons | Yes (general) | Yes | ~19KB | ~1.5KB |
| m6 | Careers | Benefits + Jobs + Modal | Header, Hero, Benefits (4), Filters, Jobs (4), Modal, CTA, Footer | Job cards, Filter tabs, Modal detail, Apply CTA | Yes (general) | Yes | ~18KB | ~1KB |
| m7 | Case Studies | Case Cards + Industries | Header, Hero, Cases (3), Industries (4), CTA, Footer | Alternating layout, Stats grid, Client tags | Yes (general) | No | ~17KB | 0 |
| m8 | Testimonials | Featured + Grid + Video + Stats | Header, Hero, Featured, Grid (6), Videos (2), Stats, CTA, Footer | Featured quote, Star ratings, Video placeholders | Yes (general) | No | ~18KB | 0 |
| m9 | FAQ | Search + Categories + Accordion | Header, Hero, Search, Categories, FAQ sections (3), CTA, Footer | Accordion FAQ, Category tabs, Search form | Yes (general) | Yes | ~15KB | ~0.5KB |
| m10 | Privacy Policy | TOC + Legal Content | Header, Hero, TOC, Content (9 sections), Contact box, Footer | Sticky TOC, Legal sections, Contact box | Yes (general) | No | ~14KB | 0 |

---

## Common Design System

All templates share these CSS custom properties:

```css
:root {
    /* Spacing */
    --space-xs: 0.25rem;
    --space-sm: 0.5rem;
    --space-md: 1rem;
    --space-lg: 1.5rem;
    --space-xl: 2rem;
    --space-2xl: 3rem;
    --space-3xl: 4rem;
    --space-4xl: 6rem;

    /* Border Radius */
    --radius-sm: 0.25rem;
    --radius-md: 0.5rem;
    --radius-lg: 1rem;
    --radius-xl: 1.5rem;
    --radius-full: 9999px;

    /* Shadows */
    --shadow-sm: 0 1px 2px rgba(0,0,0,0.05);
    --shadow-md: 0 4px 6px rgba(0,0,0,0.07);
    --shadow-lg: 0 10px 25px rgba(0,0,0,0.1);
    --shadow-xl: 0 20px 40px rgba(0,0,0,0.12);

    /* MAIS+ BrandBook - Marketing General Light */
    --primary-500: #6DBE45;  /* CTA */
    --primary-600: #5DA539;  /* CTA Hover */
    --secondary-500: #0E76BC; /* Links */
    --neutral-0: #FFFFFF;    /* Background */
    --neutral-900: #212121;  /* Text main */

    /* Typography */
    --font-display: 'Clash Display', sans-serif;
    --font-body: 'DM Sans', sans-serif;
}
```

### Base Components (Same Classes in ALL Templates)
- `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-large`, `.btn-full`
- `.container`
- `.header`, `.header-inner`, `.logo`, `.nav-list`, `.nav-link`
- `.footer`, `.footer-inner`, `.footer-logo`
- `.section-header`, `.section-title`, `.section-subtitle`
- `.skip-link` (A11y)
- `:focus-visible` styles (A11y)

---

## A11y Minimum Requirements (All Templates)

- [x] Skip-link to main content
- [x] `:focus-visible` styles on all interactive elements
- [x] Correct tab order (logical DOM order)
- [x] `prefers-reduced-motion` media query
- [x] `aria-current="page"` in active nav items
- [x] Labels on all form inputs (no placeholder-only)
- [x] `aria-describedby` for error messages
- [x] `role` and `aria-label` on semantic sections
- [x] Semantic HTML structure (header, main, section, article, footer)
- [x] Alt text placeholders for images

### Reduced Motion CSS (All Templates)
```css
@media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
        animation-duration: 0.01ms !important;
        transition-duration: 0.01ms !important;
    }
    html { scroll-behavior: auto; }
}
```

---

## No-Triviality Compliance

Each template has:
1. **Different main layout**: Grid variations, alternating, centered, split
2. **Different section IA**: Order and content varies significantly
3. **Unique signature component**:
   - m1: Stats grid in hero + service cards with icons
   - m2: Vertical timeline with alternating content
   - m3: Process steps with connecting lines + tech grid
   - m4: Team member cards with avatar initials + social
   - m5: Form with loading/success/error states
   - m6: Job filter tabs + detail modal
   - m7: Alternating case study layout + stats
   - m8: Featured testimonial + video placeholders
   - m9: Accordion FAQ with category filters
   - m10: Sticky TOC navigation

---

## Templates with States (Empty/Loading/Error)

| Template | Empty State | Loading State | Error State |
|----------|-------------|---------------|-------------|
| m5 | Form initial | Spinner on submit | Inline field errors with aria-describedby |
| m6 | Jobs list | N/A | N/A |
| m9 | FAQ search (CSS) | N/A | N/A |

---

## SEO + OG Tags (3 Templates)

Templates with basic SEO optimization:
- **m1 (Homepage)**: og:title, og:description, og:type, og:image
- **m2 (About us)**: og:title, og:description, og:type
- **m3 (Services)**: og:title, og:description, og:type

---

## Budget Compliance

| Template | CSS Size | JS Size | CSS Budget (25KB) | JS Budget (8KB) |
|----------|----------|---------|-------------------|-----------------|
| m1 | ~22KB | ~0.5KB | PASS | PASS |
| m2 | ~18KB | 0 | PASS | PASS |
| m3 | ~17KB | 0 | PASS | PASS |
| m4 | ~16KB | 0 | PASS | PASS |
| m5 | ~19KB | ~1.5KB | PASS | PASS |
| m6 | ~18KB | ~1KB | PASS | PASS |
| m7 | ~17KB | 0 | PASS | PASS |
| m8 | ~18KB | 0 | PASS | PASS |
| m9 | ~15KB | ~0.5KB | PASS | PASS |
| m10 | ~14KB | 0 | PASS | PASS |

**All templates comply with CSS <= 25KB, JS <= 8KB, 0 external dependencies (except optional Google Fonts).**

---

## File Structure

```
corpo/
├── _index.md          (this file)
├── m1/
│   └── index.html     (Homepage)
├── m2/
│   └── index.html     (About us)
├── m3/
│   └── index.html     (Services)
├── m4/
│   └── index.html     (Team)
├── m5/
│   └── index.html     (Contact)
├── m6/
│   └── index.html     (Careers)
├── m7/
│   └── index.html     (Case Studies)
├── m8/
│   └── index.html     (Testimonials)
├── m9/
│   └── index.html     (FAQ)
└── m10/
    └── index.html     (Privacy Policy)
```

---

## Sample Content (Spanish)

**Empresa ficticia**: TechCorp S.L.
**Sector**: Desarrollo de software a medida
**Fundacion**: 2015
**Ubicacion**: Valencia y Madrid, Espana
**Clientes**: LogiTransport, RetailPlus, FinTech Solutions, GlobalHealth, PayFlow, EduTech, CloudFirst
**Equipo**: 35 profesionales
**Proyectos**: 200+ entregados

---

## External Dependencies

**Default**: 0 external dependencies

**Fonts** (optional, can be removed):
```html
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Clash+Display:wght@500;700&display=swap" rel="stylesheet">
```

If fonts fail, templates fall back to system sans-serif.

---

*MAIS+ Corporate Templates v1.0 | tpl-corpo-001 | 2026-02-17*
