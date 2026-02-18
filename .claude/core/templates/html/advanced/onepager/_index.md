# MAIS+ One-Pager Templates (m1-m10)

10 standalone HTML one-pager templates following MAIS+ BrandBook compliance.

---

## Summary Table

| m# | Objetivo | Pattern | Secciones | Componentes | Brandbook | JS | Budget |
|----|----------|---------|-----------|-------------|-----------|----|----|
| m1 | Portfolio personal | Personal brand | 5: Hero, About, Skills, Projects, Contact, Footer | Photo + Skills Tags Combo, Anchor nav | Marketing (general) | ~1.5KB | CSS ~20KB / JS ~1.5KB |
| m2 | Landing de evento | Event promo | 6: Hero, Speakers, Agenda, Location, CTA, Footer | Countdown Timer + Speaker Cards, Anchor nav | Marketing (general) | ~2KB | CSS ~22KB / JS ~2KB |
| m3 | Detalle de producto | Product spotlight | 6: Hero, Features, Pricing, Testimonials, CTA, Footer | Product Carousel + Features Grid | Marketing (general) | ~2.5KB | CSS ~23KB / JS ~2.5KB |
| m4 | Landing de campana | Campaign specific | 5: Hero, Message, Benefits, Timeline, CTA, Footer | Campaign Progress Bar | Marketing (general) | ~0.5KB | CSS ~20KB / JS ~0.5KB |
| m5 | Oferta temporal | Seasonal offer | 5: Hero, Offers, Features, FAQ, Urgency Banner, Footer | Countdown + Savings Badge | Marketing (general) | ~2KB | CSS ~24KB / JS ~2KB |
| m6 | App movil | Mobile-first | 4: Hero, Features, Testimonials, CTA | Bottom Nav + Gesture Hints | Marketing (general) | ~1KB | CSS ~18KB / JS ~1KB |
| m7 | Experiencia visual | Parallax | 6: Hero, About, Features, Schedule, CTA, Footer | Parallax with reduced-motion fallback | Marketing (general) | ~2KB | CSS ~22KB / JS ~2KB |
| m8 | Video hero | Video-centric | 4: Hero/Video, About, Speakers, CTA, Footer | Video Hero with Play/Pause Controls | Marketing (general) | ~2.5KB | CSS ~22KB / JS ~2.5KB |
| m9 | Captura de leads | Minimal data capture | 1: Form Card | Minimal Form with Inline Validation | Marketing (general) | ~2.5KB | CSS ~15KB / JS ~2.5KB |
| m10 | Manifesto de marca | Brand manifesto | 5: Hero, Manifesto, Values, Story, CTA, Footer | Manifesto Text with Quote Styling | Marketing (general) | ~0KB | CSS ~20KB / JS ~0KB |

---

## Templates Overview

### m1: Personal Brand (Portfolio)
- **Objetivo**: Portfolio personal para profesionales creativos
- **Secciones**: Hero, Sobre mi, Habilidades, Proyectos, Contacto
- **Componentes Signature**: Photo + Skills Tags Combo
- **Navegacion**: Anchor nav con IntersectionObserver para seccion activa
- **Contenido**: Ana Garcia - Diseñadora Digital

### m2: Event Promo
- **Objetivo**: Landing de evento con urgencia
- **Secciones**: Hero, Speakers, Agenda, Ubicacion, CTA
- **Componentes Signature**: Countdown Timer + Speaker Cards
- **Navegacion**: Anchor nav con seccion activa
- **Contenido**: TechConf 2024

### m3: Product Spotlight
- **Objetivo**: Detalle de producto SaaS
- **Secciones**: Hero, Features, Pricing, Testimonials, CTA
- **Componentes Signature**: Product Image Carousel + Features Grid
- **Navegacion**: Standard nav
- **Contenido**: SaaS Dashboard

### m4: Campaign Specific
- **Objetivo**: Landing de campana especifica
- **Secciones**: Hero, Mensaje, Beneficios, Cronograma, CTA
- **Componentes Signature**: Campaign Progress Bar
- **Navegacion**: Standard nav
- **Contenido**: Digital Agency - Campana 2024

### m5: Seasonal Offer
- **Objetivo**: Oferta temporal con urgencia
- **Secciones**: Hero, Planes, Features, FAQ, Urgency Banner
- **Componentes Signature**: Countdown + Savings Badge
- **Navegacion**: Standard nav
- **Contenido**: StudioX - 40% Descuento

### m6: Mobile-First
- **Objetivo**: Landing pensada para movil
- **Secciones**: Hero, Features (horizontal scroll), Testimonials, CTA
- **Componentes Signature**: Bottom Navigation + Gesture Hints
- **Navegacion**: Bottom nav sticky
- **Contenido**: Creative Labs - App

### m7: Parallax (Reduced-Motion)
- **Objetivo**: Experiencia visual con efecto parallax
- **Secciones**: Hero (parallax), About, Features (parallax), Schedule, CTA (parallax)
- **Componentes Signature**: Parallax Sections with prefers-reduced-motion fallback
- **Navegacion**: Anchor nav con seccion activa
- **Contenido**: Innovation Week 2024

### m8: Video-Centric
- **Objetivo**: Hero con video placeholder y controles
- **Secciones**: Hero/Video, About, Video Speakers, CTA
- **Componentes Signature**: Video Hero with Play/Pause/Mute/Fullscreen Controls
- **Navegacion**: Standard nav
- **Contenido**: Design Summit 2024

### m9: Minimal Data Capture
- **Objetivo**: Formulario minimal de captura de leads
- **Secciones**: Form Card centrado
- **Componentes Signature**: Minimal Form with Inline Validation
- **Navegacion**: N/A (single form)
- **Contenido**: Digital Agency Newsletter

### m10: Brand Manifesto
- **Objetivo**: Manifesto de marca con storytelling
- **Secciones**: Hero, Manifesto, Values, Story, CTA
- **Componentes Signature**: Manifesto Text with Quote Styling
- **Navegacion**: Standard nav
- **Contenido**: Creative Labs Philosophy

---

## Design System (Common to ALL templates)

### Spacing Tokens
```css
--space-xs: 0.25rem;
--space-sm: 0.5rem;
--space-md: 1rem;
--space-lg: 1.5rem;
--space-xl: 2rem;
--space-2xl: 3rem;
--space-3xl: 4rem;
```

### Border Radius
```css
--radius-sm: 0.25rem;
--radius-md: 0.5rem;
--radius-lg: 1rem;
```

### Shadows
```css
--shadow-sm: 0 1px 2px rgba(0,0,0,0.05);
--shadow-md: 0 4px 6px rgba(0,0,0,0.07);
--shadow-lg: 0 10px 25px rgba(0,0,0,0.1);
```

### Typography
```css
--font-display: 'Clash Display', sans-serif;
--font-body: 'DM Sans', sans-serif;
```

### Common Component Classes
- `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-outline`, `.btn-large`
- `.card`, `.card-body`
- `.section`, `.section-inner`
- `.container`

---

## A11y Features (All templates)

| Feature | Implementation |
|---------|---------------|
| Skip-link | Link to #main, absolute positioned, visible on focus |
| :focus-visible | 2px solid outline on all interactive elements |
| Tab order | Logical DOM order maintained |
| prefers-reduced-motion | Media query disables animations/scroll-behavior |
| aria-current="page" | Active nav items marked |
| Labels on inputs | Explicit labels + aria-describedby for hints |
| Semantic HTML | header, main, nav, section, article, footer |

---

## Extra Acceptance Criteria

### Anchor Navigation + Active Section (m1, m2, m7)
- Smooth scroll behavior (respects prefers-reduced-motion)
- IntersectionObserver detects visible section
- aria-current="page" updates dynamically

### Parallax with reduced-motion (m7)
- Parallax effect via CSS background-attachment: fixed
- JavaScript fallback for smooth transform
- **CRITICAL**: On prefers-reduced-motion: reduce
  - background-attachment: scroll
  - Transform animations disabled
  - Reduced section min-height

---

## File Structure

```
.claude/core/templates/html/advanced/onepager/
├── _index.md          # This file
├── m1/
│   └── index.html     # Personal Brand
├── m2/
│   └── index.html     # Event Promo
├── m3/
│   └── index.html     # Product Spotlight
├── m4/
│   └── index.html     # Campaign Specific
├── m5/
│   └── index.html     # Seasonal Offer
├── m6/
│   └── index.html     # Mobile-First
├── m7/
│   └── index.html     # Parallax
├── m8/
│   └── index.html     # Video-Centric
├── m9/
│   └── index.html     # Minimal Data Capture
└── m10/
    └── index.html     # Brand Manifesto
```

---

## BrandBook Compliance

All templates use:
- **Domain**: marketing (general variant)
- **Primary tokens**: --primary-500: #6DBE45 (CTA green)
- **Secondary tokens**: --secondary-500: #0E76BC (links)
- **Neutral scale**: #FFFFFF to #212121
- **Typography**: Clash Display (display) + DM Sans (body)
- **Ratio**: 80% neutral / 15% green / 5% blue

---

## Budgets (Per template)

| Resource | Limit | Typical |
|----------|-------|---------|
| CSS | <= 25KB | 15-24KB |
| JS | <= 8KB | 0-2.5KB |
| External deps | 0 | 0 (except Google Fonts) |

---

*MAIS+ Framework v9.9.1 | One-Pager Templates | 2024*
