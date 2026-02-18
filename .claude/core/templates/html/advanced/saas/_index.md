# SAAS Templates - Advanced Collection

**Version**: 1.0.0
**Created**: 2026-02-17
**Location**: `.claude/core/templates/html/advanced/saas/`

---

## Overview

Collection of 10 standalone HTML templates for SAAS vertical applications. Each template follows MAIS+ BrandBook standards with marketing domain (general variant) for m1-m5 and premium coherent design for m6-m10.

## Templates Index

| Template | File | Pattern | Main Layout | Signature Component | States |
|----------|------|---------|-------------|---------------------|--------|
| **m1** | `m1-pricing-tiers.html` | Pricing tiers | 3-column grid + hero | Animated pricing cards | Billing toggle |
| **m2** | `m2-feature-comparison.html` | Feature comparison | Data table + cards | Interactive comparison matrix | Hover highlights |
| **m3** | `m3-signup-funnel.html` | Signup funnel | Two-panel split | Password strength meter | Error/validation |
| **m4** | `m4-trial-activation.html` | Trial activation | Centered card | State machine UI | Loading/Success/Error |
| **m5** | `m5-onboarding-wizard.html` | Onboarding wizard | Sidebar + steps | Multi-step form navigation | Step progress |
| **m6** | `m6-billing-portal.html` | Billing portal | Dashboard layout | Usage meters + invoices | Alert states |
| **m7** | `m7-usage-dashboard.html` | Usage dashboard | Metrics grid | Real-time charts | Period filters |
| **m8** | `m8-integration-marketplace.html` | Integration marketplace | Card grid + filters | Category chips | Install states |
| **m9** | `m9-api-docs.html` | API documentation | Sidebar + endpoint cards | Syntax-highlighted code blocks | Try-it console |
| **m10** | `m10-status-page.html` | Status page | Timeline layout | Incidents timeline UI | Status indicators |

---

## Detailed Descriptions

### m1 - Pricing Tiers
- **Purpose**: Display pricing plans with feature comparison
- **Sections**: Hero + Billing toggle + 3 pricing cards + FAQ + Enterprise CTA + Footer
- **Features**:
  - Monthly/Annual billing toggle with 20% savings badge
  - Featured plan highlight with "Most Popular" badge
  - Collapsible FAQ accordion
  - Enterprise CTA section

### m2 - Feature Comparison
- **Purpose**: Compare features across plans in tabular format
- **Sections**: Hero + Comparison table + Highlights + CTA
- **Features**:
  - Sticky header navigation
  - Categorized feature groups
  - Visual indicators (check/cross/partial)
  - Legend for symbols

### m3 - Signup Funnel
- **Purpose**: User registration with validation
- **Sections**: Brand panel + Form panel with progress steps
- **Features**:
  - Social login buttons (Google, GitHub)
  - Real-time password strength meter
  - Field-level validation with error messages
  - Progress indicator dots

### m4 - Trial Activation
- **Purpose**: Account activation with status feedback
- **Sections**: Loading, Success, Error states
- **Features**:
  - State machine pattern (loading -> success/error)
  - Countdown redirect
  - Unlocked features list
  - Error recovery actions

### m5 - Onboarding Wizard
- **Purpose**: Guided setup for new users
- **Sections**: 4-step wizard (Profile, Team, Role, Invite)
- **Features**:
  - Sidebar progress navigation
  - Team size selection cards
  - Role selection with descriptions
  - Multi-email invite form

### m6 - Billing Portal
- **Purpose**: Subscription and payment management
- **Sections**: Current plan + Usage meters + Payment method + Invoices
- **Features**:
  - Usage progress bars with color coding
  - Payment card display
  - Invoice history table
  - Warning alerts for limits

### m7 - Usage Dashboard
- **Purpose**: Monitor resource consumption
- **Sections**: Metrics grid + Charts + Activity log
- **Features**:
  - Period selector (7/30/90 days)
  - Bar chart visualization
  - Donut chart for distribution
  - Real-time activity table

### m8 - Integration Marketplace
- **Purpose**: Browse and install integrations
- **Sections**: Hero + Categories + Integration cards + CTA
- **Features**:
  - Search functionality
  - Category filter chips
  - Featured badges
  - Install/uninstall state

### m9 - API Documentation (CRITICAL)
- **Purpose**: Developer API reference
- **Sections**: Sidebar navigation + Endpoint cards + Code blocks
- **CRITICAL REQUIREMENTS**:
  - Sidebar navigation with method badges
  - Endpoint cards showing method + URL + description
  - Code blocks with syntax highlighting (keyword, string, comment, function)
- **Features**:
  - HTTP method color coding (GET=green, POST=blue, PUT=orange, DELETE=red)
  - Copy-to-clipboard buttons
  - Parameter tables with required badges
  - Try-it console buttons

### m10 - Status Page (CRITICAL)
- **Purpose**: System health monitoring
- **Sections**: Overall status + Uptime grid + Services + Incidents timeline
- **CRITICAL REQUIREMENTS**:
  - Incidents timeline UI with status indicators
  - Operational/Degraded/Outage visual states
- **Features**:
  - 90-day uptime grid with tooltips
  - Service status cards
  - Animated status dots (pulse for active issues)
  - Incident update timeline
  - Email subscription form

---

## Design System

### Common Tokens
```css
--space-xs: 4px;
--space-sm: 8px;
--space-md: 16px;
--space-lg: 24px;
--space-xl: 32px;
--radius-sm: 6px;
--radius-md: 12px;
--radius-lg: 16px;
--shadow-sm: 0 2px 8px rgba(0,0,0,0.05);
--shadow-md: 0 4px 16px rgba(0,0,0,0.08);
```

### Color Palette (MAIS+ Marketing - General)
```css
--primary-500: #6DBE45;    /* CTA, success */
--secondary-500: #0E76BC;  /* Links, accents */
--neutral-900: #212121;    /* Text primary */
--neutral-500: #9E9E9E;    /* Text muted */
```

### Status Colors (m10)
```css
--status-operational: #32CD32;
--status-degraded: #FFC107;
--status-outage: #F44336;
```

### HTTP Method Colors (m9)
```css
GET: green (#32CD32)
POST: blue (#1E90FF)
PUT: orange (#FF9800)
PATCH: purple (#9C27B0)
DELETE: red (#F44336)
```

---

## Accessibility (A11y)

All templates include minimum a11y requirements:

- **Skip-link**: Keyboard navigation to main content
- **:focus-visible**: Visible focus indicators
- **prefers-reduced-motion**: Disables animations
- **aria-current**: Current page/link indication
- **Input labels**: Associated labels for all inputs
- **aria-describedby**: Error message association
- **role/status**: Proper ARIA landmarks

---

## Budget Constraints

| Metric | Limit | Status |
|--------|-------|--------|
| CSS per template | <= 25KB | OK (avg ~15KB) |
| JS per template | <= 8KB | OK (avg ~3KB) |
| External dependencies | 0 | OK |

---

## State Coverage

Templates with empty/loading/error states:

| Template | Empty | Loading | Error |
|----------|-------|---------|-------|
| m3-signup-funnel | - | - | Yes (validation) |
| m4-trial-activation | - | Yes | Yes |
| m7-usage-dashboard | - | - | Yes (table) |
| m10-status-page | Yes | - | Yes (timeline) |

---

## Usage

```html
<!-- Direct file access -->
file:///.claude/core/templates/html/advanced/saas/m1-pricing-tiers.html

<!-- Or serve via HTTP -->
npx serve .claude/core/templates/html/advanced/saas/
```

---

## Files

```
.claude/core/templates/html/advanced/saas/
├── _index.md                    # This documentation
├── m1-pricing-tiers.html        # Pricing page
├── m2-feature-comparison.html   # Feature comparison
├── m3-signup-funnel.html        # Registration
├── m4-trial-activation.html     # Activation states
├── m5-onboarding-wizard.html    # Setup wizard
├── m6-billing-portal.html       # Billing management
├── m7-usage-dashboard.html      # Usage metrics
├── m8-integration-marketplace.html  # Integrations
├── m9-api-docs.html             # API documentation
└── m10-status-page.html         # System status
```

---

*MAIS+ Framework - SAAS Templates v1.0*
*Generated: 2026-02-17*
