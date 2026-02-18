# DIRECTORY Templates - MAIS+ Framework

Enterprise directory HTML templates for business listings, comparisons, and local search.

---

## Overview

10 standalone HTML templates for DIRECTORY vertical with:
- MAIS+ BrandBook compliance (marketing domain, general variant)
- A11y minimum requirements (skip-link, focus-visible, aria labels)
- Zero external dependencies
- CSS <= 25KB, JS <= 8KB per template
- Non-trivial layouts with signature components

---

## Templates Index

| Template | Name | Description | Signature Component | States |
|----------|------|-------------|---------------------|--------|
| `m1-business-listing.html` | Business Listing | Directory listing with categories | Category grid + listing cards | - |
| `m2-comparison-table.html` | Comparison Table | Dense side-by-side business comparison | Sticky header comparison table with scrollable columns | - |
| `m3-filter-search.html` | Filter-heavy Search | Advanced search with sidebar filters | Split-panel filter layout | Loading (skeleton) |
| `m4-map-placeholder.html` | Map Placeholder UI | Business map with results sidebar | Custom map markers + interactive popup | - |
| `m5-review-aggregator.html` | Review Aggregator | Multi-source review aggregation | Rating breakdown + aspect scores | Loading (skeleton) |
| `m6-price-comparison.html` | Price Comparison | Multi-vendor price comparison | Tiered price cards (featured highlight) | - |
| `m7-feature-matrix.html` | Feature Matrix | Software/product feature comparison | Color-coded matrix with category rows | - |
| `m8-location-finder.html` | Location Finder | Store/branch finder with map | Location cards + map pins | - |
| `m9-category-browser.html` | Category Browser | Hierarchical category navigation | Breadcrumb + sidebar tree + subcategory chips | - |
| `m10-sponsored-listings.html` | Sponsored Listings | Listings with ads and no-results state | Excellent no-results state with suggestions | Empty/No Results |

---

## Design System Tokens

All templates share common CSS custom properties:

### Spacing
```css
--space-1: 0.25rem; --space-2: 0.5rem; --space-3: 0.75rem;
--space-4: 1rem; --space-5: 1.5rem; --space-6: 2rem;
--space-8: 3rem; --space-10: 4rem; --space-12: 5rem;
```

### Border Radius
```css
--radius-sm: 0.25rem; --radius-md: 0.5rem; --radius-lg: 0.75rem;
--radius-xl: 1rem; --radius-full: 9999px;
```

### Shadows
```css
--shadow-sm: 0 1px 2px rgba(0,0,0,0.05);
--shadow-md: 0 4px 6px rgba(0,0,0,0.07);
--shadow-lg: 0 10px 15px rgba(0,0,0,0.1);
```

### Typography Scale
```css
--text-xs: 0.75rem; --text-sm: 0.875rem; --text-base: 1rem;
--text-lg: 1.125rem; --text-xl: 1.25rem; --text-2xl: 1.5rem;
--text-3xl: 2rem; --text-4xl: 2.5rem;
```

### MAIS+ Marketing Colors (General Variant)
```css
/* Primary (Green) */
--color-primary-500: #6DBE45;
--color-primary-600: #5DA539;

/* Secondary (Blue) */
--color-secondary-500: #0E76BC;
--color-secondary-700: #085A8F;

/* Neutral */
--color-neutral-0: #FFFFFF;
--color-neutral-50: #FAFAFA;
--color-neutral-100: #F5F5F5;
--color-neutral-900: #212121;

/* Semantic */
--mkt-cta: #6DBE45;
--mkt-link: #0E76BC;
--mkt-bg: #FFFFFF;
--mkt-text-main: #212121;
```

---

## Accessibility Checklist

All templates include:

- [x] Skip-link to main content
- [x] `:focus-visible` outline styles
- [x] `prefers-reduced-motion` media query
- [x] `aria-current="page"` for active navigation
- [x] `label` elements for all inputs
- [x] `aria-describedby` for error/helper text
- [x] `role` and `aria-label` for navigation regions
- [x] `visually-hidden` class for screen-reader-only content
- [x] Semantic HTML5 elements (`header`, `main`, `nav`, `section`, `article`, `footer`)

---

## Extra Acceptance Criteria

### m2 - Dense Comparison Table
- Sticky header row (remains visible while scrolling)
- First column (feature names) sticky on horizontal scroll
- Category groupings with visual separation
- Cell values include: check/cross icons, price highlights, progress bars
- Summary section with "winner" highlights

### m10 - Excellent No Results State
- Clear icon + friendly message (not error-style)
- Actionable suggestions list (5+ specific tips)
- Quick action buttons to modify search
- Popular/trending searches as chips
- No jargon, no blame on user
- Maintains brand personality

---

## Template Structure

Each template follows this structure:

```
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset>
  <meta viewport>
  <title>
  <style>
    /* Design tokens */
    /* Reduced motion */
    /* Reset */
    /* Components */
  </style>
</head>
<body>
  <a href="#main" class="skip-link">
  <header>
    <nav>
  <main id="main">
    <section class="hero">
    <section class="[pattern-specific]">
    <section class="cta">
  <footer>
</body>
</html>
```

---

## Responsive Breakpoints

Templates use CSS Grid with `auto-fill`/`minmax()` for intrinsic responsiveness:

- Mobile: < 768px (single column)
- Tablet: 768px - 1024px (2 columns)
- Desktop: > 1024px (3+ columns)

Explicit breakpoint at `768px` for layout shifts (sidebar, grid changes).

---

## Usage

Templates are standalone HTML files with embedded CSS. No build step required.

1. Copy template to project
2. Replace placeholder content
3. Customize colors via CSS custom properties
4. Add JavaScript interactivity as needed

---

## File Sizes (Approximate)

| Template | HTML | CSS | Total |
|----------|------|-----|-------|
| m1 | ~8KB | ~12KB | ~20KB |
| m2 | ~12KB | ~10KB | ~22KB |
| m3 | ~7KB | ~11KB | ~18KB |
| m4 | ~8KB | ~12KB | ~20KB |
| m5 | ~9KB | ~10KB | ~19KB |
| m6 | ~10KB | ~13KB | ~23KB |
| m7 | ~9KB | ~10KB | ~19KB |
| m8 | ~8KB | ~12KB | ~20KB |
| m9 | ~9KB | ~12KB | ~21KB |
| m10 | ~10KB | ~13KB | ~23KB |

All under 25KB budget.

---

## Generated By

MAIS+ Framework v9.9.1
mais_master_orchestrator
2026-02-17

---

*DIRECTORY Templates v1.0 | MAIS+ Framework*
