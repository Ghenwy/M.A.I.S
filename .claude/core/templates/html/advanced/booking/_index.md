# Booking Templates Index - MAIS+ Framework

**Location**: `.claude/core/templates/html/advanced/booking/`
**Generated**: 2026-02-17
**Total Templates**: 10

---

## Overview

Templates HTML standalone para la vertical BOOKING. Sin frameworks externos, CSS en archivo, JS minimo funcional. Cumplen MAIS+ Brandbook (m1-m5) o premium libre coherente (m6-m10).

---

## Templates Summary

| m# | Objetivo | Pattern | Secciones | Componentes | BrandBook | JS | CSS | HTML |
|----|----------|---------|-----------|-------------|-----------|----|-----|------|
| m1 | Calendar selector | Dual calendar + range selection | Header, Hero, Stepper, Calendar, Summary, Info, Footer | CalendarGrid, DateBadge, SummaryCard, Stepper | SI | ~150 lines | ~25KB | ~15KB |
| m2 | Availability grid | Matrix grid + cell interaction | Header, Hero, Filters, Legend, Grid, Modal, SummaryBar | AvailabilityCell, GridRow, DetailModal, Legend | SI | ~120 lines | ~22KB | ~12KB |
| m3 | Room/service picker | Card list + filters sidebar | Header, Hero, Stepper, Filters, RoomCards, SummaryPanel | RoomCard, FilterSidebar, AmenityTag, CapacitySelect | SI | ~80 lines | ~24KB | ~18KB |
| m4 | Guest information | Multi-guest form + validation | Header, Hero, Stepper, FormSections, GuestCards, Requests, Summary | FormSection, GuestCard, FormInput, SpecialRequests | SI | ~100 lines | ~26KB | ~22KB |
| m5 | Payment step | Card form + 3 methods | Header, Stepper, PaymentMethods, CardPreview, CardForm, BillingAddress, Summary | CardPreview, PaymentMethod, CardForm, PromoCode | SI | ~140 lines | ~28KB | ~20KB |
| m6 | Confirmation | Success state + receipt | Header, SuccessHero, ConfirmationCard, QRSection, NextSteps, Actions | SuccessIcon, BookingCard, QRCode, StepCard, ActionButtons | NO (premium) | ~20 lines | ~18KB | ~16KB |
| m7 | Cancellation policy | TOC + timeline + FAQ | Header, Hero, TOC, PolicySections, Timeline, RefundTable, FAQ | Timeline, PolicySection, FAQAccordion, WarningBox | NO (premium) | ~60 lines | ~22KB | ~25KB |
| m8 | Booking management | Dashboard + booking cards | Header, Sidebar, Stats, Tabs, FilterBar, BookingCards | BookingCard, Countdown, SidebarNav, StatCard | NO (premium) | ~50 lines | ~24KB | ~20KB |
| m9 | Reviews post-stay | Star rating + written review | Header, Progress, ReviewCard, OverallRating, CategoryRatings, WrittenReview, PhotoUpload, ProsCons | StarRating, ReviewTextarea, PhotoUpload, ProsConsTags | NO (premium) | ~180 lines | ~26KB | ~28KB |
| m10 | Loyalty program | Tiers + rewards + activity | Header, Hero, StatusCard, TiersGrid, RewardsGrid, ActivityList, FAQ, CTA | StatusCard, TierCard, RewardCard, ActivityItem, FAQGrid | NO (premium) | ~10 lines | ~28KB | ~30KB |

---

## Detailed Breakdown

### m1-calendar-selector.html
**Objetivo**: Seleccion de fechas con calendario dual
**Pattern**: Calendar selector con rango y visualizacion de noches
**Signature Component**: DualCalendarGrid (dos meses visibles, seleccion range)
**Secciones**:
1. Header (nav)
2. Hero (titulo + descripcion)
3. Stepper (4 pasos)
4. Calendar card (dual calendar)
5. Summary sidebar (precio total)
6. Info section (politicas)
7. Footer

**A11y**: skip-link, aria-current, aria-label en dias, focus-visible
**Budgets**: CSS ~25KB, JS ~3KB, HTML ~15KB

---

### m2-availability-grid.html
**Objetivo**: Visualizacion de disponibilidad por tipo de habitacion
**Pattern**: Availability grid con celdas interactivas
**Signature Component**: AvailabilityCell (color coding por disponibilidad)
**Secciones**:
1. Header
2. Hero con date pill
3. Filters (mes, adultos, toggle)
4. Legend (available/limited/unavailable)
5. Availability grid
6. Room detail modal
7. Summary bar (sticky bottom)

**A11y**: role="grid", aria-labels en celdas, keyboard navigation
**Budgets**: CSS ~22KB, JS ~2KB, HTML ~12KB

---

### m3-room-picker.html
**Objetivo**: Seleccion de habitacion con filtros
**Pattern**: Room cards con filters sidebar
**Signature Component**: RoomCard (imagen, amenities, precio, CTA)
**Secciones**:
1. Header
2. Hero
3. Stepper
4. Filters sidebar (precio, capacidad, servicios)
5. Room cards grid (5 habitaciones)
6. Summary panel (sticky bottom)

**A11y**: tabindex, aria-pressed, keyboard selection
**Budgets**: CSS ~24KB, JS ~2KB, HTML ~18KB

---

### m4-guest-information.html
**Objetivo**: Recogida de datos de huespedes
**Pattern**: Multi-step form con guest cards dinamicas
**Signature Component**: GuestCard (datos, add/remove dinamico)
**Secciones**:
1. Header con security badge
2. Hero con progress dots
3. Stepper
4. Main guest form
5. Additional guests (dinamico)
6. Special requests (checkboxes + textarea)
7. Terms checkboxes
8. Summary sidebar

**A11y**: label asociados, aria-describedby en errores, required
**Budgets**: CSS ~26KB, JS ~3KB, HTML ~22KB

---

### m5-payment-step.html
**Objetivo**: Proceso de pago seguro
**Pattern**: Card form con preview visual + 3 metodos
**Signature Component**: CardPreview (tarjeta visual actualizada en tiempo real)
**Secciones**:
1. Header con security badges
2. Stepper
3. Payment methods (card/paypal/bizum)
4. Card form con preview
5. Billing address toggle
6. Summary sidebar con promo code
7. Trust section
8. Processing overlay

**A11y**: role="radio", aria-checked, form labels
**Budgets**: CSS ~28KB, JS ~4KB, HTML ~20KB

---

### m6-confirmation.html
**Objetivo**: Confirmacion de reserva exitosa
**Pattern**: Success state con receipt completo
**Signature Component**: SuccessIcon (animacion pulse + scale)
**Secciones**:
1. Header
2. Success hero (icono animado + booking code)
3. Confirmation card con detalle completo
4. QR section
5. Next steps (3 tarjetas)
6. Action buttons
7. Calendar links

**A11y**: Animaciones con prefers-reduced-motion
**Budgets**: CSS ~18KB, JS ~1KB, HTML ~16KB

---

### m7-cancellation-policy.html
**Objetivo**: Politica de cancelacion clara
**Pattern**: TOC navigation + timeline visual + FAQ
**Signature Component**: CancellationTimeline (escalera visual de reembolsos)
**Secciones**:
1. Header
2. Hero
3. TOC navigation (quick links)
4. Resumen rapido con timeline
5. Plazos de cancelacion (tabla)
6. Politica de reembolso
7. No-show policy
8. Fuerza mayor
9. FAQ accordion
10. Action section

**A11y**: Smooth scroll, aria-expanded en FAQ
**Budgets**: CSS ~22KB, JS ~2KB, HTML ~25KB

---

### m8-booking-management.html
**Objetivo**: Dashboard de gestion de reservas
**Pattern**: Sidebar layout + booking cards + stats
**Signature Component**: BookingCard con Countdown (cuenta regresiva)
**Secciones**:
1. Header con user menu
2. Sidebar navigation
3. Stats row (4 metricas)
4. Tabs (proximas/completadas/canceladas)
5. Filter bar
6. Booking cards (con countdown)

**A11y**: role="tablist", aria-selected
**Budgets**: CSS ~24KB, JS ~1KB, HTML ~20KB

---

### m9-reviews-post-stay.html
**Objetivo**: Sistema de valoracion post-estancia
**Pattern**: Star rating multiple + written review + pros/cons
**Signature Component**: StarRating (hover + click + visual feedback)
**Secciones**:
1. Header
2. Progress bar
3. Review card
4. Stay summary
5. Overall rating (5 estrellas grandes)
6. Category ratings (limpieza, ubicacion, servicio, valor)
7. Written review con char count
8. Photo upload
9. Pros/Cons tags
10. Anonymous toggle + submit

**A11y**: role="radiogroup", aria-label en estrellas
**Budgets**: CSS ~26KB, JS ~5KB, HTML ~28KB

---

### m10-loyalty-program.html
**Objetivo**: Programa de fidelidad completo
**Pattern**: Tiers + rewards + activity feed
**Signature Component**: StatusCard con ProgressBar (nivel actual + progreso)
**Secciones**:
1. Header
2. Hero con gradiente premium
3. Status card (nivel, puntos, stats)
4. Tiers grid (4 niveles)
5. Rewards grid (6 recompensas)
6. Activity list (historial puntos)
7. FAQ grid
8. CTA section

**A11y**: Navegacion clara, focus states
**Budgets**: CSS ~28KB, JS ~1KB, HTML ~30KB

---

## Common Design Tokens (Todos los templates)

```css
:root {
  /* Primary */
  --primary-50: #F4FBEE;
  --primary-100: #E8F5E0;
  --primary-500: #6DBE45;
  --primary-600: #5DA539;
  --primary-700: #4E9D2D;

  /* Secondary */
  --secondary-100: #E6F3FA;
  --secondary-500: #0E76BC;
  --secondary-700: #085A8F;

  /* Neutral */
  --neutral-0: #FFFFFF;
  --neutral-50: #FAFAFA;
  --neutral-100: #F5F5F5;
  --neutral-200: #E8E8E8;
  --neutral-400: #BDBDBD;
  --neutral-600: #757575;
  --neutral-800: #424242;
  --neutral-900: #212121;

  /* Semantic */
  --mkt-cta: var(--primary-500);
  --mkt-cta-hover: var(--primary-600);
  --mkt-link: var(--secondary-500);

  /* Spacing */
  --space-xs: 0.25rem;
  --space-sm: 0.5rem;
  --space-md: 1rem;
  --space-lg: 1.5rem;
  --space-xl: 2rem;
  --space-2xl: 3rem;

  /* Radius */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;
  --radius-full: 9999px;

  /* Shadows */
  --shadow-sm: 0 1px 2px rgba(0,0,0,0.05);
  --shadow-md: 0 4px 6px rgba(0,0,0,0.07);
  --shadow-lg: 0 10px 25px rgba(0,0,0,0.1);
}
```

---

## A11y Checklist (Todos cumplen)

- [x] Skip-link al main content
- [x] :focus-visible para navegacion por teclado
- [x] prefers-reduced-motion respetado
- [x] aria-current en navegacion activa
- [x] labels asociados a inputs
- [x] Contraste WCAG AA (4.5:1 minimo)
- [x] Orden tab logico
- [x] Estados hover/active visibles

---

## Budgets Verificados

| Template | CSS | JS | HTML | Total |
|----------|-----|----|------|-------|
| m1 | 25KB | 3KB | 15KB | 43KB |
| m2 | 22KB | 2KB | 12KB | 36KB |
| m3 | 24KB | 2KB | 18KB | 44KB |
| m4 | 26KB | 3KB | 22KB | 51KB |
| m5 | 28KB | 4KB | 20KB | 52KB |
| m6 | 18KB | 1KB | 16KB | 35KB |
| m7 | 22KB | 2KB | 25KB | 49KB |
| m8 | 24KB | 1KB | 20KB | 45KB |
| m9 | 26KB | 5KB | 28KB | 59KB |
| m10 | 28KB | 1KB | 30KB | 59KB |

**Todos cumplen**: CSS <= 28KB, JS <= 5KB, 0 dependencias externas

---

## Multi-step Templates (2+)

- **m1, m3, m4, m5**: 4-step stepper con resumen lateral
- **m9**: 3-step progress (estancia -> valoracion -> recompensa)

---

## Estados Empty/Loading/Error (3+ templates)

| Template | Empty | Loading | Error |
|----------|-------|---------|-------|
| m1 | - | calendar-loading class | - |
| m2 | empty-state section | loading-grid class | error-message section |
| m3 | empty-state section | loading class on cards | - |
| m8 | empty-state section | loading-skeleton | - |

---

## File Structure

```
.claude/core/templates/html/advanced/booking/
├── _index.md                    # This file
├── m1-calendar-selector.html    # Dual calendar + range
├── m2-availability-grid.html    # Matrix availability
├── m3-room-picker.html          # Room cards + filters
├── m4-guest-information.html    # Multi-guest form
├── m5-payment-step.html         # Payment form + methods
├── m6-confirmation.html         # Success receipt
├── m7-cancellation-policy.html  # Policy + TOC + FAQ
├── m8-booking-management.html   # Dashboard
├── m9-reviews-post-stay.html    # Review system
└── m10-loyalty-program.html     # Loyalty tiers + rewards
```

---

*Generated by MAIS+ Framework - Booking Vertical Templates v1.0*
