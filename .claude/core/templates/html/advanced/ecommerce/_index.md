# MAIS+ E-commerce Templates Index

## Overview

10 standalone HTML e-commerce templates following MAIS+ BrandBook marketing domain.

**Location**: `.claude/core/templates/html/advanced/ecommerce/`

**BrandBook Compliance**:
- m1-m5: Strict MAIS+ BrandBook (marketing - general variant)
- m6-m10: Premium free but coherent styling

---

## Templates Summary

| m# | Pattern | Objetivo | Secciones | Componente Firma | Brandbook | JS | CSS KB | JS KB |
|----|---------|----------|-----------|------------------|-----------|-----|--------|-------|
| m1 | Product page | Detalles de producto, galeria, carrito | Gallery, Info, Color/Size, Actions, Features, Related | Galeria con thumbnails + selectores color/tamano | Yes (general) | Yes | ~22KB | ~2KB |
| m2 | Category listing | Grid de productos con filtros | Sidebar filters, Sort bar, Product grid, Pagination | Filter sidebar + grid con hover effects | Yes (general) | No | ~18KB | 0 |
| m3 | Shopping cart | Items, controles cantidad, resumen | Progress steps, Cart items, Quantity steppers, Summary | Quantity stepper + summary con remove buttons | Yes (general) | Yes | ~16KB | ~1KB |
| m4 | Checkout | Multi-step form con stepper | Shipping, Method, Payment, Card form, Summary | Multi-step checkout con progress bar | Yes (general) | Yes | ~20KB | ~1.5KB |
| m5 | Account dashboard | Perfil, pedidos, direcciones | Sidebar nav, Welcome stats, Orders, Addresses, Settings | Account tabs + order cards | Yes (general) | No | ~17KB | 0 |
| m6 | Wishlist | Productos guardados | Grid de wishlist cards, Stock info, Move to cart | Wishlist grid con move-to-cart actions | Yes (general) | Yes | ~14KB | ~0.5KB |
| m7 | Product comparison | Comparacion lado a lado | Comparison table, Feature rows, Best values | Comparison table con feature rows | Yes (general) | No | ~12KB | 0 |
| m8 | Search results | Busqueda con filtros | Search bar, Filter tags, Results grid | Search bar con filter tags | Yes (general) | No | ~16KB | 0 |
| m9 | Order confirmation | Gracias, detalles, tracking | Success banner, Order details, Tracking timeline | Order details card + tracking timeline | Yes (general) | No | ~13KB | 0 |
| m10 | Reviews | Valoraciones con ratings | Rating summary, Filter buttons, Review cards | Review cards con rating stars + helpful buttons | Yes (general) | Yes | ~15KB | ~0.5KB |

---

## Common Design System

All templates share:

### CSS Custom Properties (Tokens)
```css
:root {
    /* Spacing */
    --space-xs: 0.25rem; --space-sm: 0.5rem; --space-md: 1rem;
    --space-lg: 1.5rem; --space-xl: 2rem; --space-2xl: 3rem; --space-3xl: 4rem;

    /* Border Radius */
    --radius-sm: 0.25rem; --radius-md: 0.5rem; --radius-lg: 1rem;

    /* Shadows */
    --shadow-sm: 0 1px 2px rgba(0,0,0,0.05);
    --shadow-md: 0 4px 6px rgba(0,0,0,0.07);
    --shadow-lg: 0 10px 25px rgba(0,0,0,0.1);

    /* MAIS+ BrandBook - Marketing General */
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
- `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-outline`, `.btn-full`
- `.card`, `.card-body`, `.card-header`
- `.badge`, `.badge-sale`, `.badge-new`
- `.form-group`, `.form-control`, `.form-label`
- `.container`

### A11y Minimum Requirements (All Templates)
- Skip-link to main content
- `:focus-visible` styles on all interactive elements
- Correct tab order (logical DOM order)
- `prefers-reduced-motion` media query
- `aria-current="page"` in active nav items
- Labels on all form inputs (no placeholder-only labels)
- `aria-describedby` for error messages
- Semantic HTML structure
- `role` attributes on landmark sections

---

## File Structure

```
ecommerce/
├── _index.md          (this file)
├── m1/
│   └── index.html     (~400 lines, inline CSS+JS)
├── m2/
│   └── index.html     (~300 lines)
├── m3/
│   └── index.html     (~350 lines)
├── m4/
│   └── index.html     (~450 lines)
├── m5/
│   └── index.html     (~350 lines)
├── m6/
│   └── index.html     (~280 lines)
├── m7/
│   └── index.html     (~320 lines)
├── m8/
│   └── index.html     (~300 lines)
├── m9/
│   └── index.html     (~300 lines)
└── m10/
    └── index.html     (~350 lines)
```

---

## Extra Acceptance Criteria Compliance

### Checkout (m4) - Multi-step Stepper
- Progress indicator with 4 steps (Envio > Pago > Revision > Confirmacion)
- Step completion states (active, completed, pending)
- Basic form validation with error states
- Card input formatting (auto-spacing)

### Cart (m3) - Quantity Controls + Summary
- Quantity stepper with +/- buttons
- Minimum/maximum limits (1-10)
- Remove item functionality
- Order summary with subtotal/tax/shipping breakdown
- Empty state ready (CSS-based)

### Search/Category (m2, m8) - Filter UI Components
- Sidebar filters with checkboxes (m2)
- Active filter tags with remove buttons (m8)
- Sort select dropdown
- Results count display

---

## Templates with Empty/Loading/Error States

| Template | Empty State | Loading State | Error State |
|----------|-------------|---------------|-------------|
| m3 | Cart empty (CSS ready) | N/A | N/A |
| m8 | Search no results (CSS ready) | N/A | N/A |
| m10 | N/A | Loading spinner | N/A |

---

## No-Triviality Compliance

Each template has:
1. **Different main layout**: Product-focused, Grid, Cart layout, Form steps, Dashboard, Wishlist grid, Comparison table, Search results, Confirmation, Reviews list
2. **Different section IA**: Order and content of sections varies significantly per e-commerce flow
3. **Unique signature component**:
   - m1: Product gallery with thumbnails + color/size selectors
   - m2: Filter sidebar + product grid with hover effects
   - m3: Quantity stepper + cart summary with remove buttons
   - m4: Multi-step checkout with progress bar
   - m5: Account navigation tabs + order cards
   - m6: Wishlist grid with move-to-cart actions
   - m7: Comparison table with feature rows
   - m8: Search bar with filter tags
   - m9: Order details card + tracking timeline
   - m10: Review cards with rating stars + helpful buttons

---

## Sample Content (Spanish)

**Store**: TechStore Espana

**Products**:
- Smartphone Pro Max 15 - 1.099 EUR
- Galaxy S24 Ultra - 1.039 EUR
- Auriculares Pro Inalambricos - 299 EUR
- Cargador MagSafe 45W - 59 EUR
- Funda Silicona MagSafe - 49 EUR
- Smartwatch Ultra 2 - 899 EUR
- MacBook Pro 14 M3 Pro - 1.999 EUR

**Categories**: Moviles, Informatica, Audio, Accesorios, Wearables

**Price Range**: 29 EUR - 1.999 EUR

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
| m1 | ~22KB | ~2KB | PASS | PASS |
| m2 | ~18KB | 0KB | PASS | PASS |
| m3 | ~16KB | ~1KB | PASS | PASS |
| m4 | ~20KB | ~1.5KB | PASS | PASS |
| m5 | ~17KB | 0KB | PASS | PASS |
| m6 | ~14KB | ~0.5KB | PASS | PASS |
| m7 | ~12KB | 0KB | PASS | PASS |
| m8 | ~16KB | 0KB | PASS | PASS |
| m9 | ~13KB | 0KB | PASS | PASS |
| m10 | ~15KB | ~0.5KB | PASS | PASS |

**All templates comply with CSS <= 25KB, JS <= 8KB, 0 external dependencies.**

---

*Generated by MAIS+ Master Orchestrator | 2026-02-17*
