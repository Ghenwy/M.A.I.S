# MAIS+ Blog Templates Index

10 templates HTML/CSS de blog con enfoque editorial, accesible y responsive.

---

## Objective

Poblar el directorio de templates con 10 patrones de blog distintos, siguiendo el brandbook MAIS+ para m1-m5 y estilo libre premium para m6-m10.

---

## Templates Overview

| Template | Objetivo | Pattern | Secciones | Componentes | Brandbook | JS | CSS | JS Size |
|----------|----------|---------|-----------|-------------|-----------|-----|-----|---------|
| **m1** | Article Single | TOC sticky + pull-quote + code blocks | Header, Hero, TOC, Content(5), CTA, Footer | Skip-link, Code-block, Pull-quote, Share-buttons | Yes (general) | Yes | ~24KB | ~1KB |
| **m2** | Article List | Cards + Pagination UI | Header, Hero, Filters, Grid, Pagination, CTA, Footer | Filter-tags, Search-form, Article-card, Pagination | Yes (general) | Yes | ~22KB | ~1KB |
| **m3** | Category Archive | Subcategories + Article list | Header, Breadcrumb, Hero, Subcats, Articles, CTA, Footer | Subcat-card, Article-item, Sidebar, Popular-list | Yes (developers) | No | ~20KB | 0 |
| **m4** | Author Page | Author profile + articles | Header, Hero, Stats, Articles, Follow-CTA, CTA, Footer | Avatar, Stats-grid, Article-item, Social-links | Yes (systems) | No | ~18KB | 0 |
| **m5** | Search Results | Search + filters + results | Header, Search-header, Filters, Results, Suggested, CTA, Footer | Search-form, Filter-btn, Result-item, Suggested-tags | Yes (administration) | Yes | ~21KB | ~0.5KB |
| **m6** | Featured Posts | Hero grid + trending | Header, Featured-grid, Trending, CTA, Footer | Featured-main, Featured-side, Article-card (dark) | No (premium dark) | No | ~19KB | 0 |
| **m7** | Sidebar Layout | Sidebar navigation + content | Sidebar, Main-content, Articles, Pagination, Footer | Sidebar-nav, Category-list, Newsletter-widget, Article-item | Yes (general) | No | ~17KB | 0 |
| **m8** | Full Width | Edge-to-edge design | Header, Hero, Featured-grid, Stats, Categories, CTA, Footer | Featured-card, Stats-row, Dark-card | No (premium light) | No | ~16KB | 0 |
| **m9** | Magazine Style | Asymmetric editorial grid | Header, Cover-story, Sidebar, Articles-grid, CTA, Footer | Cover-story, Sidebar-article, Article-card | No (premium editorial) | No | ~18KB | 0 |
| **m10** | Minimal | Typography-focused clean | Header, Hero, Articles-list, Featured, Categories, CTA, Footer | Article-item-min, Category-link | No (minimal) | No | ~12KB | 0 |

---

## Sections Detail

### m1: Article Single
- **Pattern**: TOC sticky + pull-quote + code blocks
- **Brandbook**: marketing/general/light
- **Signature Component**: Code-block with copy button
- **Features**:
  - Skip link para accesibilidad
  - TOC sticky con scroll-spy
  - Pull-quotes con cite
  - Code blocks con syntax highlighting visual + copy button
  - Share buttons
  - Tags section

### m2: Article List with Pagination
- **Pattern**: Cards + Pagination UI
- **Brandbook**: marketing/general/light
- **Signature Component**: Featured card spanning 2 columns
- **Features**:
  - Filter tags with aria-pressed
  - Search form
  - Article cards with hover effects
  - Featured article (grid-column: span 2)
  - Pagination with aria-current

### m3: Category Archive
- **Pattern**: Subcategories + Article list
- **Brandbook**: marketing/developers/light (orange accent)
- **Signature Component**: Subcategory cards grid
- **Features**:
  - Breadcrumb navigation
  - Category stats (articles, reads, authors)
  - Subcategories grid
  - Sidebar with popular articles
  - Sort select dropdown

### m4: Author Page
- **Pattern**: Author profile + articles list
- **Brandbook**: marketing/systems/light (blue-dominant)
- **Signature Component**: Large avatar with stats grid
- **Features**:
  - Author hero with avatar
  - Bio and social links
  - Stats grid (articles, reads, followers, rating)
  - Article list with thumbnails
  - Follow CTA

### m5: Search Results
- **Pattern**: Search + filters + results list
- **Brandbook**: marketing/administration/light (green + white)
- **Signature Component**: Search results with highlighted terms
- **Features**:
  - Large search form
  - Filter buttons (All, Articles, Tutorials, Authors)
  - Results with `<mark>` highlighting
  - Suggested searches
  - Empty state included (in CSS)

### m6: Featured Posts (Premium)
- **Pattern**: Hero grid + trending cards
- **Brandbook**: No (dark theme with gradient accents)
- **Signature Component**: Featured grid with main + side articles
- **Features**:
  - Dark theme
  - Gradient accents (#667eea to #764ba2)
  - Featured main article with overlay
  - Side featured articles
  - Trending cards with glow hover

### m7: Sidebar Layout
- **Pattern**: Sidebar navigation + main content
- **Brandbook**: marketing/general/light
- **Signature Component**: Sticky sidebar with newsletter widget
- **Features**:
  - Fixed sidebar with navigation
  - Category list with counts
  - Newsletter subscription widget
  - Article list layout
  - Responsive (sidebar hidden on mobile)

### m8: Full Width (Premium)
- **Pattern**: Edge-to-edge sections
- **Brandbook**: No (light premium)
- **Signature Component**: Full-width hero + stats row
- **Features**:
  - Edge-to-edge sections
  - Full-height hero
  - Featured cards grid
  - Stats row
  - Category cards with accent colors
  - Gradient CTA section

### m9: Magazine Style (Premium)
- **Pattern**: Asymmetric editorial grid
- **Brandbook**: No (editorial magazine style)
- **Signature Component**: Cover story with overlay
- **Features**:
  - Magazine-style header with date
  - Cover story with large image + overlay
  - Sidebar articles with thumbnails
  - Color-coded categories
  - Articles grid
  - Dark CTA section

### m10: Minimal (Premium)
- **Pattern**: Typography-focused clean design
- **Brandbook**: No (ultra-minimal)
- **Signature Component**: Clean article list with arrows
- **Features**:
  - 65ch max-width for readability
  - Minimal styling
  - Typography-focused
  - Simple article list with -> indicators
  - Pill-style category links
  - Centered layout

---

## Brandbook Compliance

### m1-m5: Strict Brandbook

| Template | Domain | Variant | Primary Color | Accent |
|----------|--------|---------|---------------|--------|
| m1 | marketing | general | #6DBE45 (green) | #0E76BC (blue) |
| m2 | marketing | general | #6DBE45 (green) | #0E76BC (blue) |
| m3 | marketing | developers | #F28C28 (orange) | #0E76BC (blue) |
| m4 | marketing | systems | #0E76BC (blue) | #6DBE45 (green) |
| m5 | marketing | administration | #6DBE45 (green) | #0B679F (blue) |

### m6-m10: Free Premium

Estilo libre con temas variados: dark (m6), light-fullwidth (m8), editorial (m9), minimal (m10).

---

## Design System Common Tokens

All templates include these design tokens in :root:

```css
--space-xs: 0.25rem;
--space-sm: 0.5rem;
--space-md: 1rem;
--space-lg: 1.5rem;
--space-xl: 2rem;
--space-2xl: 3rem;
--space-3xl: 4rem;
--radius-sm: 0.25rem;
--radius-md: 0.5rem;
--radius-lg: 1rem;
--shadow-sm: 0 1px 2px rgba(0,0,0,0.05);
--shadow-md: 0 4px 6px rgba(0,0,0,0.07);
--shadow-lg: 0 10px 25px rgba(0,0,0,0.1);
--text-xs: 0.75rem;
--text-sm: 0.875rem;
--text-base: 1rem;
--text-lg: 1.125rem;
--text-xl: 1.25rem;
--text-2xl: 1.5rem;
--text-3xl: 2rem;
--color-success: green;
--color-info: blue;
```

---

## Accessibility Features

All templates include:
- [x] Skip link to main content
- [x] Focus visible on all interactive elements
- [x] Keyboard navigation (tab, enter)
- [x] ARIA labels and roles
- [x] `prefers-reduced-motion` media query
- [x] Alt text for all images
- [x] Semantic HTML structure
- [x] aria-current in nav (where applicable)
- [x] aria-pressed for toggle buttons (filters)
- [x] Labels associated with inputs (search forms)

### Reduced Motion CSS (All Templates)

```css
@media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
        animation-duration: 0.01ms !important;
        transition-duration: 0.01ms !important;
    }
}
```

---

## Empty/Loading/Error States

Templates with well-designed states:
- **m3**: Loading skeleton animation
- **m5**: Empty search state with tips
- **m7**: Loading spinner

---

## File Structure

```
blog/
├── m1/
│   └── index.html     (Article Single)
├── m2/
│   └── index.html     (Article List)
├── m3/
│   └── index.html     (Category Archive)
├── m4/
│   └── index.html     (Author Page)
├── m5/
│   └── index.html     (Search Results)
├── m6/
│   └── index.html     (Featured Posts)
├── m7/
│   └── index.html     (Sidebar Layout)
├── m8/
│   └── index.html     (Full Width)
├── m9/
│   └── index.html     (Magazine Style)
├── m10/
│   └── index.html     (Minimal)
└── _index.md
```

---

## Sample Content (Spanish)

- "Guia completa de arquitectura de microservicios" - Carlos Martinez
- "CI/CD con GitHub Actions: Guia practica" - Laura Perez
- "React 19: Novedades y mejores practicas" - Miguel Garcia
- "OWASP Top 10 2025: Guia de mitigacion" - Ana Sanchez
- "TypeScript 5.4: Tipos avanzados y utilidades" - Juan Lopez
- "Kubernetes para desarrolladores" - Diana Ruiz

---

## Categories

- Arquitectura
- Desarrollo
- DevOps
- Seguridad
- UI/UX
- Patrones

---

## Budgets Compliance

| Template | CSS Budget | Actual CSS | JS Budget | Actual JS | External Deps |
|----------|------------|------------|-----------|-----------|---------------|
| m1 | 25KB | ~24KB | 8KB | ~1KB | 0 |
| m2 | 25KB | ~22KB | 8KB | ~1KB | 0 |
| m3 | 25KB | ~20KB | 8KB | 0 | 0 |
| m4 | 25KB | ~18KB | 8KB | 0 | 0 |
| m5 | 25KB | ~21KB | 8KB | ~0.5KB | 0 |
| m6 | 25KB | ~19KB | 8KB | 0 | 0 |
| m7 | 25KB | ~17KB | 8KB | 0 | 0 |
| m8 | 25KB | ~16KB | 8KB | 0 | 0 |
| m9 | 25KB | ~18KB | 8KB | 0 | 0 |
| m10 | 25KB | ~12KB | 8KB | 0 | 0 |

**All templates comply with CSS <= 25KB, JS <= 8KB, 0 external dependencies.**

---

*MAIS+ Blog Templates v1.0 | tpl-blog-001*
