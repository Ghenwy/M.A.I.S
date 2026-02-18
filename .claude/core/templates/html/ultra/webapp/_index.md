# WebApp Templates - MAIS+ Framework

10 standalone HTML templates for WEBAPP vertical.

## Templates Overview

| ID | Template | Description | Signature Component | States |
|----|----------|-------------|---------------------|--------|
| m1 | Dashboard | Main application dashboard with KPIs, charts, activity feed | KPI cards, activity timeline | - |
| m2 | Login | User authentication page with social login | Split layout hero + form | - |
| m3 | Signup | User registration with password strength | Benefits section, password meter | - |
| m4 | User Profile | User profile management with stats | Avatar upload, activity timeline | - |
| m5 | Settings | Application settings with toggles | Toggle switches, radio groups | - |
| m6 | Notifications | Notification center with filters | Toast with aria-live, unread badges | - |
| m7 | Data Table | **CRITICAL** - Data table with sticky header + sorting UI | Sortable columns, pagination | - |
| m8 | Form Wizard | **CRITICAL** - Multi-step form with stepper + validation | Stepper nav, field validation | - |
| m9 | Modal Dialogs | **CRITICAL** - Accessible modals with focus trap + Esc key | Multiple modal variants | - |
| m10 | Empty States | **CRITICAL** - >=3 empty/loading/error states | 10 state variations | empty, loading, error, success |

## Design System

### Color Tokens (MAIS+ Marketing - General Variant)

```css
--mkt-bg: #FFFFFF;
--mkt-bg-alt: #FAFAFA;
--mkt-surface: #FFFFFF;
--mkt-surface-soft: #F5F5F5;
--mkt-border: #E8E8E8;
--mkt-text-main: #212121;
--mkt-text-soft: #424242;
--mkt-text-mute: #757575;
--mkt-cta: #6DBE45;
--mkt-cta-hover: #5DA539;
--mkt-link: #0E76BC;
--mkt-success: #32CD32;
--mkt-warning: #F59E0B;
--mkt-danger: #EF4444;
--mkt-info: #1E90FF;
```

### Spacing Scale

```css
--space-xs: 0.25rem;
--space-sm: 0.5rem;
--space-md: 1rem;
--space-lg: 1.5rem;
--space-xl: 2rem;
--space-2xl: 3rem;
```

### Border Radius

```css
--radius-sm: 0.25rem;
--radius-md: 0.5rem;
--radius-lg: 1rem;
```

## Base Components

| Component | Classes | Description |
|-----------|---------|-------------|
| Button | `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-ghost` | Action buttons |
| Card | `.card`, `.card-header`, `.card-body`, `.card-footer` | Container with sections |
| Badge | `.badge`, `.badge-success`, `.badge-warning`, `.badge-danger` | Status indicators |
| Input | `.form-input`, `.form-select`, `.form-textarea` | Form controls |
| Label | `.form-label`, `.form-hint`, `.form-error` | Form labels and helpers |
| Toggle | `.toggle`, `.toggle-slider` | Switch component |
| Table | `.data-table`, `.sortable`, `.sticky` | Data tables |
| Modal | `.modal-overlay`, `.modal`, `.modal-header`, `.modal-body`, `.modal-footer` | Dialog modals |
| Toast | `.toast`, aria-live | Notification toasts |
| Empty State | `.empty-state`, `.empty-icon`, `.empty-title`, `.empty-description` | Empty/loading/error states |

## Accessibility Requirements

### Implemented

- [x] Skip link (`<a href="#main-content">`)
- [x] Semantic landmarks (`header`, `main`, `nav`, `footer`, `aside`)
- [x] ARIA labels for interactive elements
- [x] `:focus-visible` styles for keyboard navigation
- [x] `prefers-reduced-motion` media query
- [x] `aria-current="page"` for active navigation
- [x] `aria-describedby` for form errors
- [x] Form labels associated with inputs
- [x] Modal focus trap + Esc key + restore focus (m9)
- [x] Toast `aria-live` for notifications (m6)

### Modal Accessibility (m9)

```html
<div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="title">
```

- Focus trap: Tab cycles within modal
- Esc key closes modal
- Focus restored to trigger element on close
- `aria-modal="true"` prevents screen reader from accessing background

### Toast Accessibility (m6)

```html
<div class="toast-container" role="status" aria-live="polite" aria-atomic="true">
```

- `aria-live="polite"` announces changes without interrupting
- `aria-atomic="true"` announces entire content on change

## File Sizes

All templates are standalone HTML with embedded CSS.

| Template | CSS Size | JS Size | Total |
|----------|----------|---------|-------|
| m1-dashboard | ~8KB | 0 | ~12KB |
| m2-login | ~9KB | ~0.5KB | ~14KB |
| m3-signup | ~10KB | ~1KB | ~16KB |
| m4-user-profile | ~8KB | 0 | ~12KB |
| m5-settings | ~9KB | 0 | ~14KB |
| m6-notifications | ~9KB | ~1KB | ~15KB |
| m7-data-table | ~10KB | ~1KB | ~16KB |
| m8-form-wizard | ~11KB | ~2KB | ~19KB |
| m9-modal-dialogs | ~11KB | ~2KB | ~22KB |
| m10-empty-states | ~10KB | 0 | ~16KB |

**All within budget: CSS <= 25KB, JS <= 8KB**

## Non-Triviality Checklist

Each template mX includes:

1. **Different layout**: Grid configurations unique per template
2. **Section IA/order**: Content sections vary in order and structure
3. **Signature component**:
   - m1: KPI cards + activity timeline
   - m2: Split hero + form with social buttons
   - m3: Benefits list + password strength meter
   - m4: Avatar + stats grid + timeline
   - m5: Toggle switches + radio groups + danger zone
   - m6: Toast system with aria-live + notification list
   - m7: Sticky header + sortable columns + pagination
   - m8: Stepper navigation + field validation
   - m9: 6 modal variants with focus trap
   - m10: 10 state variations (empty, loading, error, success)

## Extra Acceptance Criteria

- [x] m7 has data table with sticky header + sorting UI
- [x] m8 has form wizard with stepper + validation
- [x] m10 has >=3 empty/loading/error states (10 total)
- [x] m9 modals have focus trap + Esc key + restore focus
- [x] m6 toasts have aria-live for notifications
- [x] All templates have skip-link, :focus-visible, prefers-reduced-motion
- [x] All forms have labels + aria-describedby for errors

## Usage

Each template is a standalone HTML file. Open directly in browser or integrate into your application.

```bash
# View template
open .claude/core/templates/html/ultra/webapp/m1-dashboard.html
```

---

*WebApp Templates v1.0 | MAIS+ Framework | 10 Templates*
