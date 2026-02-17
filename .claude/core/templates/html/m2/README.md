# MAIS+ HTML Landing Page Templates (M2)

Production-ready landing page templates for the MAIS+ Framework and general use.

---

## Quick Start

1. Browse templates in this directory
2. Copy the desired template
3. Customize content, colors, and images
4. Deploy

---

## Template Index

### MAIS+ Branded Templates (5)

These templates follow the MAIS+ Brandbook strictly. Use for official MAIS+ projects.

| Template | Domain | Mode | Description |
|----------|--------|------|-------------|
| `product-dashboard.html` | product_ui | dark | Dashboard-style landing with metrics preview, dark mode, navy/blue/cyan palette |
| `marketing-general.html` | marketing | light | General marketing variant, hero + features + CTA, green primary, blue links |
| `marketing-developers.html` | marketing | light | Developer-focused with orange accents, code examples, SDK/API documentation preview |
| `marketing-systems.html` | marketing | light | Infrastructure/platform focus, blue-dominant, architecture diagrams, status indicators |
| `product-light.html` | product_ui | light | Clean professional look, light mode, blue/cyan accents on white |

### Creative Templates (5)

Visual freedom templates for inspiration and customization. Still WCAG AA compliant.

| Template | Style | Key Features |
|----------|-------|--------------|
| `gradient-modern.html` | Bold gradients, glassmorphism | Animated gradient background, floating shapes, glass cards |
| `minimal-typographic.html` | Typography-focused, minimal color | Large expressive type, generous whitespace, editorial feel |
| `card-based.html` | Bento grid layout | Various card sizes, layered depth, interactive hover states |
| `animated-hero.html` | CSS animations, micro-interactions | Animated background, floating elements, scroll-triggered animations |
| `dark-neon.html` | Cyberpunk, neon accents | Dark background, neon glows, grid overlays, terminal aesthetic |

---

## MAIS+ Brand Tokens Reference

### Product UI Domain
```css
--mais-navy: #0B0B45;    /* dark background, danger base */
--mais-blue: #1E90FF;    /* primary actions, links */
--mais-cyan: #00BFFF;    /* info, highlights */
--mais-sky: #87CEEB;     /* soft surfaces, subtle borders */
--mais-green: #32CD32;   /* success, positive */
--mais-lime: #7FFF00;    /* warnings, sparse accents */
--mais-ink: #333333;     /* text on light */
--mais-white: #FFFFFF;   /* text on dark */
```

### Marketing Domain - General Variant
```css
/* Primary Green */
--primary-500: #6DBE45;  /* CTA */
--primary-600: #5DA539;  /* CTA hover */

/* Secondary Blue */
--secondary-500: #0E76BC; /* Links */
--secondary-700: #085A8F; /* Link hover */

/* Ratio: 80% neutral / 15% green / 5% blue */
```

### Marketing Domain - Developers Variant
```css
/* Orange Accent */
--orange-500: #F28C28;  /* CTA */
--orange-600: #D97706;  /* CTA hover */

/* Ratio: 70% neutral / 10% green / 10% blue / 10% orange */
```

### Marketing Domain - Systems Variant
```css
/* Blue Dominant */
--blue-500: #0E76BC;  /* CTA */
--blue-600: #0B679F;  /* CTA hover */

/* Ratio: 75% neutral / 20% blue / 5% green */
```

---

## Customization Guide

### Changing Colors

1. Find the `:root` CSS custom properties at the top of the `<style>` block
2. Modify the hex values for the desired tokens
3. All semantic references (buttons, links, etc.) will update automatically

```css
/* Example: Change primary CTA color */
:root {
    --mkt-cta: #6DBE45;  /* Change this */
}
```

### Adding Content

1. Locate the section you want to modify
2. Edit the HTML content directly
3. Maintain semantic structure (headings, paragraphs, lists)

### Adding Images

Replace placeholder content with actual images:

```html
<!-- Before -->
<div class="hero-image" aria-hidden="true"></div>

<!-- After -->
<img src="/path/to/image.jpg" alt="Description" class="hero-image">
```

### Responsive Breakpoints

All templates include three breakpoints:
- **Desktop**: > 1024px
- **Tablet**: 768px - 1024px
- **Mobile**: < 768px

---

## Accessibility Features

All templates include:

- **Skip Link**: Keyboard navigation to main content
- **Semantic HTML**: Proper heading hierarchy, landmarks, lists
- **Focus States**: Visible focus indicators for keyboard users
- **Reduced Motion**: Respects `prefers-reduced-motion` preference
- **Contrast Ratios**: WCAG AA compliant (>= 4.5:1 for text)
- **ARIA Labels**: Descriptive labels for interactive elements

---

## File Structure

```
m2/
|-- README.md                    # This file
|-- product-dashboard.html       # MAIS+ Product UI Dark
|-- marketing-general.html       # MAIS+ Marketing General
|-- marketing-developers.html    # MAIS+ Marketing Developers
|-- marketing-systems.html       # MAIS+ Marketing Systems
|-- product-light.html           # MAIS+ Product UI Light
|-- gradient-modern.html         # Creative: Gradients
|-- minimal-typographic.html     # Creative: Typography
|-- card-based.html              # Creative: Bento Grid
|-- animated-hero.html           # Creative: Animations
|-- dark-neon.html               # Creative: Cyberpunk
```

---

## Usage Recommendations

### For MAIS+ Projects
Use branded templates:
- Dashboard/Admin tools: `product-dashboard.html` or `product-light.html`
- Public marketing: `marketing-general.html`
- Developer documentation: `marketing-developers.html`
- Infrastructure/ops pages: `marketing-systems.html`

### For External Projects
Use creative templates as starting points:
- SaaS products: `gradient-modern.html` or `card-based.html`
- Portfolios: `minimal-typographic.html`
- Tech startups: `dark-neon.html` or `animated-hero.html`

---

## Technical Notes

- **No External Dependencies**: All templates are standalone HTML files with inline CSS
- **Google Fonts**: Links included but optional - templates work with system fonts
- **No JavaScript Required**: Animations use CSS only (except `animated-hero.html` has optional particle script)
- **Print-Friendly**: Basic print styles included

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2025-02-17 | Initial release with 10 templates |

---

*MAIS+ Framework v9.9.1 | HTML Templates Module*
