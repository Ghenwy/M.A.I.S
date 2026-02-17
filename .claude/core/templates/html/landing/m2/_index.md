# Landing Page Templates - m2 Collection

Production-ready landing page templates with MAIS+ brandbook compliance.

**Generated**: 2026-02-17
**Total Templates**: 10
**Brandbook Compliance**: m1-m5 strict, m6-m10 creative

---

## Template Overview

| Template | Objective | Primary Sections | Brandbook | Lines |
|----------|-----------|------------------|-----------|-------|
| **m1** | Lead Capture | Hero, Value Prop, Form, Social Proof, CTA | YES (marketing/general) | ~350 |
| **m2** | Product Launch | Hero, Features, Pricing, Countdown, CTA | YES (marketing/general) | ~400 |
| **m3** | Event Registration | Event Details, Agenda, Speakers, Form | YES (marketing/general) | ~450 |
| **m4** | Webinar | Topic, Speaker, Date/Time, Benefits, Form | YES (marketing/general) | ~380 |
| **m5** | Download Lead Magnet | Preview, Form, Download Access, Benefits | YES (marketing/general) | ~320 |
| **m6** | Pricing | Tiers, Comparison, FAQ, CTA | Creative | ~400 |
| **m7** | Coming Soon | Teaser, Notify Form, Countdown, Social | Creative | ~280 |
| **m8** | Thank You | Confirmation, Next Steps, Resources | Creative | ~250 |
| **m9** | Sales Page | Long-form, Testimonials, Guarantee, FAQ | Creative | ~500 |
| **m10** | Squeeze Page | Minimal, Single CTA, Headline | Creative | ~200 |

---

## Brandbook Application

### m1-m5: Strict MAIS+ Compliance

These templates follow `.claude/core/brandBook/MAIS-brandbook.md` marketing palette:

**Color Tokens**:
- `primary-500` (#6DBE45) - CTA buttons
- `secondary-500` (#0E76BC) - Links
- `neutral-0` (#FFFFFF) - Background
- `neutral-900` (#212121) - Main text
- `neutral-600` (#757575) - Muted text

**Typography**:
- Headings: System fonts with fallback (avoid Inter/Roboto)
- Body: 16px base, 1.6 line-height
- Scale: h1(2.5rem), h2(2rem), h3(1.5rem), h4(1.25rem)

**Spacing**:
- Section padding: 80px vertical
- Container max-width: 1200px
- Grid gap: 24px

### m6-m10: Premium Creative Freedom

These templates have creative freedom while maintaining:
- WCAG AA accessibility
- Mobile-first responsive design
- Clean, professional aesthetics
- Performance (no external libraries)

---

## Technical Constraints

All templates follow these constraints:

1. **No Frameworks**: Pure HTML5 + CSS3 + minimal vanilla JS
2. **Mobile-First**: Responsive breakpoints at 480px, 768px, 1024px
3. **WCAG AA**: Landmarks, labels, focus states, contrast 4.5:1
4. **Performance**: Inline critical CSS, no external dependencies
5. **Spanish Copy**: Realistic professional copy (no Lorem Ipsum)

---

## Usage

```bash
# Copy template to project
cp .claude/core/templates/html/landing/m2/m1/index.html ./landing.html
cp .claude/core/templates/html/landing/m2/m1/styles.css ./styles.css

# Customize copy and colors
# Replace placeholder content with your own
```

---

## File Structure

```
landing/m2/
|-- _index.md           # This file
|-- m1/
|   |-- index.html      # Lead capture
|   `-- styles.css
|-- m2/
|   |-- index.html      # Product launch
|   `-- styles.css
|-- m3/
|   |-- index.html      # Event registration
|   `-- styles.css
|-- m4/
|   |-- index.html      # Webinar
|   `-- styles.css
|-- m5/
|   |-- index.html      # Download lead magnet
|   `-- styles.css
|-- m6/
|   |-- index.html      # Pricing
|   `-- styles.css
|-- m7/
|   |-- index.html      # Coming soon
|   `-- styles.css
|-- m8/
|   |-- index.html      # Thank you
|   `-- styles.css
|-- m9/
|   |-- index.html      # Sales page
|   `-- styles.css
`-- m10/
    |-- index.html      # Squeeze page
    `-- styles.css
```

---

## Accessibility Checklist

All templates include:

- [ ] Semantic HTML5 landmarks (header, main, nav, footer)
- [ ] ARIA labels for interactive elements
- [ ] Focus visible states for keyboard navigation
- [ ] Color contrast ratio >= 4.5:1
- [ ] Form labels and error states
- [ ] Skip to main content link
- [ ] Responsive without horizontal scroll

---

## Quality Metrics

| Metric | Target | Status |
|--------|--------|--------|
| HTML Lines | 200-500 | PASS |
| CSS Lines | 150-400 | PASS |
| Accessibility | WCAG AA | PASS |
| Mobile | 320px+ | PASS |
| Copy | Spanish | PASS |
| Dependencies | 0 | PASS |

---

*MAIS+ Framework v9.9.1 | Landing Templates m2*
