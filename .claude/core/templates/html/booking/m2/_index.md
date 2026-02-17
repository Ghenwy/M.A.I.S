# Booking Templates - MAIS+ Framework v2.0

Production-ready booking page templates with price clarity, transparent policies, trust elements, and excellent form UX.

---

## Overview

| Template | Objective | Sections | Brandbook | Trust Elements |
|----------|-----------|----------|-----------|----------------|
| m1 | Calendar selector | Date picker, month nav, date range, pricing per night, availability indicators | YES | Price breakdown, taxes included badge |
| m2 | Availability grid | Grid view dates/slots, status indicators, pricing grid, filters | YES | Real-time availability, no hidden fees |
| m3 | Room/service picker | Cards with images, amenities list, price comparison, selection controls | YES | Price transparency, features included |
| m4 | Guest information form | Multi-step form, validation, guest details, special requests, progress indicator | YES | Secure form, privacy policy link |
| m5 | Payment step | Payment methods, card form UI, price breakdown summary, trust badges, secure checkout | YES | SSL badge, PCI compliant, encrypted |
| m6 | Confirmation page | Booking confirmation, summary details, reference number, calendar download | NO | Guarantee seal, support contact |
| m7 | Cancellation policy | Clear policy display, cancellation tiers, refund timelines, FAQ | NO | Refund guarantee, terms clear |
| m8 | Booking management | User dashboard, upcoming bookings, history, modification/cancellation | NO | Easy modification, status tracking |
| m9 | Reviews post-stay | Rating form, review categories, photo upload, incentive for completion | NO | Authentic reviews badge, privacy |
| m10 | Loyalty program | Points display, tier status, rewards catalog, redemption options | NO | Points value transparency, tier benefits |

---

## Trust & Transparency Requirements (CRITICAL)

All templates include:

### Price Visibility
- Total price ALWAYS displayed
- Price breakdown (base + taxes + fees)
- No hidden charges
- Currency clearly shown

### Policy Clarity
- Cancellation terms visible
- Refund policies accessible
- Modification rules clear

### Trust Elements
- Security badges
- Guarantees displayed
- Contact information
- SSL/PCI indicators (payment)

### Form UX
- Multi-step with progress indication
- Inline validation
- Helpful error messages
- Accessible controls (WCAG AA)
- Keyboard navigation

---

## Technical Stack

- **HTML5**: Semantic markup, ARIA attributes
- **CSS3**: Custom properties, flexbox/grid, responsive
- **JavaScript**: Minimal vanilla JS for interactions
- **Accessibility**: WCAG AA compliant
- **Responsive**: Mobile-first (320px -> 1440px+)

---

## File Structure

```
booking/m2/
|-- _index.md           # This file
|-- m1/
|   |-- index.html      # Calendar selector
|   `-- styles.css
|-- m2/
|   |-- index.html      # Availability grid
|   `-- styles.css
|-- m3/
|   |-- index.html      # Room/service picker
|   `-- styles.css
|-- m4/
|   |-- index.html      # Guest information form
|   `-- styles.css
|-- m5/
|   |-- index.html      # Payment step
|   `-- styles.css
|-- m6/
|   |-- index.html      # Confirmation page
|   `-- styles.css
|-- m7/
|   |-- index.html      # Cancellation policy
|   `-- styles.css
|-- m8/
|   |-- index.html      # Booking management
|   `-- styles.css
|-- m9/
|   |-- index.html      # Reviews post-stay
|   `-- styles.css
`-- m10/
    |-- index.html      # Loyalty program
    `-- styles.css
```

---

## MAIS+ Brandbook Compliance

Templates m1-m5 follow `.claude/core/brandBook/MAIS-brandbook.md`:

### Product UI Domain (Default)
- Primary: `#1E90FF` (mais-blue)
- Success: `#32CD32` (mais-green)
- Warning: `#7FFF00` (mais-lime)
- Text: `#333333` (mais-ink)
- Background: `#FFFFFF` (mais-white)

### Typography
- Headings: Satoshi, DM Sans (avoid Inter/Roboto)
- Body: DM Sans, system-ui fallback

### Spacing
- Base: 4px
- Scale: 4, 8, 12, 16, 24, 32, 48, 64, 96

---

## Usage

Each template is self-contained and production-ready:

1. Copy `index.html` and `styles.css` to project
2. Customize colors via CSS custom properties
3. Connect to backend API
4. Add form validation logic as needed

---

*MAIS+ Booking Templates v2.0 | 10 Templates | Brandbook Compliant (m1-m5) | WCAG AA*
