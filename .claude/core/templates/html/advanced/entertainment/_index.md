# Entertainment Vertical Templates - MAIS+ Framework

10 standalone HTML templates for entertainment venues, events, and ticketing.

## File Tree

```
entertainment/
|-- m1-event-listing.html       # Event listing with grid/list view, filters
|-- m2-event-detail.html        # Event detail with seating/ticket tiers UI
|-- m3-venue-page.html          # Venue page with location, amenities, gallery
|-- m4-ticket-purchase.html     # Ticket purchase with multi-step checkout
|-- m5-artist-page.html         # Artist/show page with profile, tour dates
|-- m6-schedule-calendar.html   # Schedule/calendar with filters, empty states
|-- m7-membership-pass.html     # Membership/pass with tiers, benefits, pricing
|-- m8-media-gallery.html       # Media gallery with grid, lightbox, categories
|-- m9-news-announcements.html  # News/announcements with featured, pagination
|-- m10-faq-support.html        # FAQ/support with accordion, contact form
```

## Templates Summary

| m# | Objetivo | Pattern | Secciones | Componentes Firma | USA Brandbook | JS | Budgets |
|----|----------|---------|-----------|-------------------|---------------|----|---------|
| m1 | Listar eventos disponibles | Grid/List view toggle | Header, Hero stats, Filters bar, Events grid/list, Pagination, CTA, Footer | Filters bar (search + chips + view toggle), Empty state | Yes (marketing) | 2KB | CSS: 18KB |
| m2 | Detalle de evento + compra | Tabs + Seating map | Header, Hero + Quick buy, Tabs (Info/Seating/Venue), Seating map, Ticket tiers, Sidebar, CTA, Footer | Seating map visual, Ticket tier cards, Quick buy card | Yes (marketing) | 3KB | CSS: 20KB |
| m3 | Informacion de recinto | Gallery + Amenities | Header, Hero stats, Gallery grid, Info cards, Amenities grid, Map section, Upcoming events, CTA, Footer | Gallery (4x2 masonry), Amenities grid | Yes (marketing) | 0KB | CSS: 16KB |
| m4 | Proceso de compra completo | Multi-step stepper | Header secure, Stepper, Session timer, Seat map interactive, Personal form, Payment methods, Order summary sidebar, Footer | Seat selection map, Stepper (5 steps), Order summary sticky | Yes (marketing) | 4KB | CSS: 22KB |
| m5 | Perfil de artista/show | Hero + Tour dates | Header, Artist hero, Tabs (Bio/Tour/Media), Tour dates list, Media grid, Sidebar (social/discography/upcoming), CTA, Footer | Artist hero profile, Tour dates list with status badges | Yes (marketing) | 1KB | CSS: 18KB |
| m6 | Calendario de eventos | Calendar widget + Filters | Header, Hero, Filters section, Calendar widget, Events list, Empty/Loading/Error states, CTA, Footer | Calendar widget interactive, Filters (chips + selects), Empty/Loading/Error states | Yes (marketing) | 3KB | CSS: 19KB |
| m7 | Membresia premium | Pricing cards | Header, Hero stats, Benefits grid, Pricing cards (3 tiers), Comparison table, FAQ accordion, CTA, Footer | Pricing cards (Basic/Pro/VIP), Comparison table, FAQ accordion | Yes (marketing) | 1KB | CSS: 17KB |
| m8 | Galeria de fotos/videos | Masonry grid + Lightbox | Header, Hero, Filter tabs, Gallery masonry grid, Lightbox overlay, Categories grid, CTA, Footer | Masonry gallery (featured/wide/tall), Lightbox viewer | Yes (marketing) | 3KB | CSS: 15KB |
| m9 | Noticias y anuncios | Featured + List | Header, Hero, Featured article, News list with cards, Pagination, Sidebar (newsletter/categories/popular/tags), CTA, Footer | Featured article hero, News cards, Sidebar widgets | Yes (marketing) | 0KB | CSS: 16KB |
| m10 | Soporte y FAQ | Search + Accordion + Form | Header, Hero with search, Help topics grid, FAQ accordion, Contact section (info + form), CTA, Footer | Search with suggestions, FAQ accordion, Contact form | Yes (marketing) | 2KB | CSS: 17KB |

## MAIS+ Brandbook Compliance

All templates follow MAIS+ Brandbook marketing domain guidelines:

- **Primary Scale**: `--primary-500: #6DBE45` (CTA green)
- **Secondary Scale**: `--secondary-500: #0E76BC` (links blue)
- **Neutral Scale**: Full 0-950 range for text, backgrounds, borders
- **Semantic Aliases**: `--mkt-cta`, `--mkt-link`, `--mkt-bg`, `--mkt-surface`, `--mkt-text-*`
- **Spacing Tokens**: `--space-xs` through `--space-3xl`
- **Border Radius**: `--radius-sm` through `--radius-full`
- **Shadow Tokens**: `--shadow-sm` through `--shadow-xl`
- **Typography Scale**: `--text-xs` through `--text-4xl`

## Accessibility Features (A11y)

All templates include:

- Skip link to main content
- `:focus-visible` outlines
- `@media (prefers-reduced-motion)` support
- ARIA labels and roles
- `aria-current="page"` for navigation
- `aria-expanded` for accordions
- `aria-selected` for tabs/selects
- Keyboard navigation support
- Semantic HTML landmarks (header, main, footer, nav, aside)

## Extra Acceptance Criteria

| Template | Requirement | Status |
|----------|-------------|--------|
| m2 | Seating/ticket tiers UI with seating map visual | DONE |
| m4 | Stepper multi-step checkout | DONE |
| m6 | Filters + empty/loading/error states | DONE |

## Budget Compliance

| Metric | Target | Actual |
|--------|--------|--------|
| Max CSS per file | <= 25KB | 15-22KB (all within) |
| Max JS per file | <= 8KB | 0-4KB (all within) |
| External dependencies | 0 | 0 |

## Usage

```html
<!-- Copy any template and customize content -->
<link rel="stylesheet" href="m1-event-listing.html">
```

All templates are standalone - no external CSS/JS dependencies required.

---

*Entertainment Vertical Templates v1.0 | MAIS+ Framework*
