# CORPORATE HTML Templates - MAIS+ Framework

Standalone HTML templates for CORPORATE vertical following MAIS+ BrandBook marketing domain (general variant).

---

## Overview

| Property | Value |
|----------|-------|
| **Domain** | Corporate |
| **Variant** | MAIS+ Marketing General |
| **Mode** | Light (default) |
| **Templates** | 10 (m1-m10) |
| **Dependencies** | Zero external |
| **Budget** | CSS <= 25KB, JS <= 8KB per template |

---

## Templates Index

| ID | File | Purpose | Signature Component | States |
|----|------|---------|---------------------|--------|
| m1 | `m1-homepage.html` | Company homepage with hero, stats, services, testimonials | Hero gradient, stats grid | Loading skeleton, toasts |
| m2 | `m2-about.html` | Company story, values, timeline | Interactive timeline | - |
| m3 | `m3-services.html` | Services overview with pricing | Service detail sections, pricing cards | - |
| m4 | `m4-team.html` | Leadership and team members | Team cards with social links | - |
| m5 | `m5-contact.html` | **CRITICAL** - Complete contact form | Full form with validation, error states | Loading, success, error |
| m6 | `m6-careers.html` | **CRITICAL** - Job listings with modal | Job filter, detail modal | Empty, loading |
| m7 | `m7-casestudies.html` | Client success stories | Case study cards with metrics | - |
| m8 | `m8-testimonials.html` | Client testimonials | Video testimonials, filter by industry | - |
| m9 | `m9-faq.html` | Frequently asked questions | Accordion with category filter | - |
| m10 | `m10-privacy.html` | **CRITICAL** - Privacy policy with TOC | Sticky TOC with scroll spy | Print-optimized |

---

## Critical Acceptance Criteria

### m5 - Contact Form (CRITICAL)
- [x] Name field (required, min 2 chars)
- [x] Email field (required, valid email format)
- [x] Phone field (optional, valid format)
- [x] Subject dropdown (required)
- [x] Message textarea (required, min 20 chars)
- [x] Privacy checkbox (required)
- [x] Real-time validation with `aria-describedby` error messages
- [x] Form submission states (loading, success)
- [x] Toast notifications for feedback

### m6 - Careers (CRITICAL)
- [x] Job listing grid with filters (department, location)
- [x] Job cards with anchor links to modal
- [x] Detail modal with focus trap + Esc key
- [x] Restore focus on modal close
- [x] Job data loaded client-side (no external API)

### m10 - Privacy Policy (CRITICAL)
- [x] Sticky Table of Contents (TOC)
- [x] Jump links with smooth scroll
- [x] Scroll spy for active TOC item
- [x] 12 numbered sections with clear hierarchy
- [x] Print-optimized styles
- [x] Contact card for privacy officer

---

## SEO & OpenGraph (m1 minimum)

Templates with SEO/OpenGraph tags:
- **m1-homepage.html**: Full OG tags (title, description, type, url, image, site_name) + Twitter cards
- **m5-contact.html**: OG tags for contact page
- **m6-careers.html**: OG tags for careers

---

## Design System Tokens

All templates use MAIS+ Marketing General Light tokens:

```css
/* Primary (Green) */
--primary-500: #6DBE45;  /* CTA */
--primary-600: #5DA539;  /* CTA Hover */
--primary-100: #E8F5E0;  /* Soft backgrounds */

/* Secondary (Blue) */
--secondary-500: #0E76BC; /* Links */
--secondary-100: #E6F3FA; /* Soft backgrounds */

/* Neutral */
--mkt-bg: #FFFFFF;
--mkt-text-main: #212121;
--mkt-text-soft: #424242;
--mkt-border: #E8E8E8;
```

---

## Base Components

| Component | Classes | Used In |
|-----------|---------|---------|
| Buttons | `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-outline` | All |
| Cards | `.card`, `.card-icon` | m1, m2, m3, m4, m7, m8 |
| Inputs | `.form-input`, `.form-select`, `.form-textarea` | m5 |
| Badges | `.badge`, `.badge.remote`, `.badge.full-time` | m6 |
| Toasts | `.toast`, `.toast.success`, `.toast.error` | m1, m5 |
| Modal | `.modal-overlay`, `.modal`, `.modal-header`, `.modal-body`, `.modal-footer` | m6 |
| Accordion | `.accordion`, `.accordion-item`, `.accordion-trigger`, `.accordion-panel` | m9 |
| TOC | `.toc`, `.toc-list`, `.toc-link` | m10 |

---

## A11y Features

| Feature | Implementation |
|---------|----------------|
| Skip Link | All templates (`.skip-link`) |
| Focus Visible | `:focus-visible` with outline |
| Reduced Motion | `@media (prefers-reduced-motion: reduce)` |
| ARIA Landmarks | `role="banner"`, `role="navigation"`, `role="main"`, `role="contentinfo"` |
| ARIA Current | `aria-current="page"` on active nav |
| Form Labels | All inputs have associated `<label>` |
| Error Messages | `aria-describedby` + `role="alert"` |
| Modal | `aria-modal="true"`, `aria-labelledby`, focus trap |
| Toasts | `aria-live="polite"` / `aria-live="assertive"` |

---

## Responsive Breakpoints

```css
/* Tablet */
@media (max-width: 968px) { /* 2-column grids become 1 */ }

/* Mobile */
@media (max-width: 640px) { /* Nav hidden, single column */ }
```

---

## Non-Triviality Requirements

Each template mX changes:
1. **Layout**: Different grid structures (1-col, 2-col, 3-col, 4-col)
2. **Section IA**: Unique section order and hierarchy
3. **Signature Component**: Hero (m1), Timeline (m2), Pricing (m3), Team cards (m4), Form (m5), Modal (m6), Metrics (m7), Video grid (m8), Accordion (m9), TOC (m10)

---

## Files

```
.claude/core/templates/html/ultra/corpo/
|-- _index.md           # This documentation
|-- m1-homepage.html    # Homepage
|-- m2-about.html       # About Us
|-- m3-services.html    # Services
|-- m4-team.html        # Team
|-- m5-contact.html     # Contact (CRITICAL)
|-- m6-careers.html     # Careers (CRITICAL)
|-- m7-casestudies.html # Case Studies
|-- m8-testimonials.html# Testimonials
|-- m9-faq.html         # FAQ
|-- m10-privacy.html    # Privacy Policy (CRITICAL)
```

---

## Usage

Each template is standalone - no build step required. Open any `.html` file directly in a browser.

For production:
1. Replace placeholder content with real data
2. Add actual images (currently `[Placeholder]`)
3. Connect forms to backend endpoints
4. Add analytics tracking code

---

*Generated by MAIS+ Framework | CORPORATE Templates v1.0*
