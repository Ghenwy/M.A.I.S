# RESTAURANTS/DELIVERY Vertical Templates - MAIS+ Framework

10 standalone HTML templates for restaurants and food delivery vertical. Zero external dependencies, fully accessible, MAIS+ Brandbook compliant.

---

## File Tree

```
restaurants-delivery/
|-- m1-restaurant-home.html      # Restaurant home (hero, featured dishes, info, CTA)
|-- m2-menu-listing.html         # Menu listing (categories, items with allergen/diet badges)
|-- m3-item-detail.html          # Item detail (photo, modifiers, allergens, nutrition)
|-- m4-cart.html                 # Cart (items, modifiers, quantity, totals)
|-- m5-checkout.html             # Checkout (address, schedule, payment)
|-- m6-order-tracking.html       # Order tracking (timeline UI, status updates)
|-- m7-pickup-delivery.html      # Pickup/Delivery selector (options, timing, fees)
|-- m8-offers-coupons.html       # Offers/Coupons (promo codes, deals)
|-- m9-reviews.html              # Reviews (ratings, photos, filtered reviews)
|-- m10-account-orders.html      # Account/Orders (history, favorites, profile)
`-- _index.md                    # This file
```

---

## Template Summary

| m# | Objetivo | Pattern | Secciones | Componentes | Brandbook | JS | Budgets |
|----|----------|---------|-----------|-------------|-----------|----|---------|
| m1 | Restaurant landing | Home + Hero | Hero, Quick Info, Featured Dishes, Categories, Info Cards, CTA, Footer | delivery-badge, dish-card, category-card, info-card | YES (mkt-general) | 0 | CSS ~22KB |
| m2 | Menu navigation | Listing + Filters | Sidebar Categories, Allergen Filter, Search, Menu Items Grid | allergen-chip, diet-badge, menu-item-card, allergen-icon | YES (mkt-general) | 0 | CSS ~24KB |
| m3 | Product detail | Detail + Modifiers | Gallery, Product Info, Modifiers, Quantity, Allergens, Nutrition | modifier-option, quantity-control, allergen-section | YES (mkt-general) | 0 | CSS ~21KB |
| m4 | Shopping cart | Cart + Quantity | Cart Items, Modifiers Display, Quantity Controls, Summary | cart-item, quantity-control, coupon-form, summary-line | YES (mkt-general) | 0 | CSS ~20KB |
| m5 | Checkout flow | Form + Steps | Progress Steps, Delivery Toggle, Address, Schedule, Payment, Summary | time-slot, saved-address, payment-method, checkout-progress | YES (mkt-general) | 0 | CSS ~23KB |
| m6 | Order tracking | Timeline + Status | Status Message, Timeline UI, Map Placeholder, Driver Info, Order Details | timeline-item, status-message, driver-section, countdown | YES (mkt-general) | 0 | CSS ~19KB |
| m7 | Delivery selector | Comparison + Toggle | Options Grid, Feature Lists, Pricing Comparison, Comparison Table | option-card, feature-list, time-slots-mini, comparison-table | YES (mkt-general) | 0 | CSS ~18KB |
| m8 | Promotions | Offers + Coupons | Hero Banner, Coupon Input, Offers Grid, Featured Deal, Limited Time | offer-card, coupon-form, featured-deal, countdown | YES (mkt-general) | 0 | CSS ~22KB |
| m9 | Reviews | Ratings + Filter | Rating Summary, Filter Sidebar, Review Cards, Pagination | rating-bar, review-card, review-stars, filter-section | YES (mkt-general) | 0 | CSS ~21KB |
| m10 | User account | Dashboard + History | User Card, Navigation Menu, Order History, Favorites, Profile | order-card, favorite-item, account-nav, user-stats | YES (mkt-general) | 0 | CSS ~20KB |

---

## Signature Components

### m2 - Menu con Alergenos/Diet Badges (EXTRA_ACCEPTANCE)
- **Allergen Chips**: Filter by gluten, dairy, nuts, egg, fish, shellfish, soy
- **Diet Badges**: Vegan, Vegetarian, Gluten-Free, Spicy indicators
- **Allergen Icons**: Per-item allergen display with tooltips
- **Color-coded dots**: Visual identification of allergen types

### m4 - Cart con Modificadores/Cantidad (EXTRA_ACCEPTANCE)
- **Modifier Display**: Shows selected options as chips
- **Quantity Controls**: +/- buttons with min/max validation
- **Item Instructions**: Special requests per item
- **Cart Summary**: Subtotal, discount, delivery, total breakdown

### m5 - Checkout con Address + Schedule (EXTRA_ACCEPTANCE)
- **Saved Addresses**: Radio selection with default indicator
- **Time Slots**: 4-column grid with availability states
- **Delivery Toggle**: Switch between delivery/pickup
- **Payment Methods**: Card, PayPal, Cash options

### m6 - Tracking con Timeline UI (EXTRA_ACCEPTANCE)
- **5-Stage Timeline**: Confirmed -> Preparing -> Ready -> On the way -> Delivered
- **Status Animation**: Pulse effect on active stage
- **Driver Section**: Avatar, rating, contact buttons
- **Map Placeholder**: Ready for real map integration

---

## Design Tokens (MAIS+ Brandbook)

All templates use these tokens from `--primary-500` to `--neutral-900`:

```css
:root {
  /* Primary */
  --primary-500: #6DBE45;
  --primary-600: #5DA539;
  --primary-700: #4E9D2D;
  --primary-100: #E8F5E0;

  /* Secondary */
  --secondary-500: #0E76BC;
  --secondary-700: #085A8F;
  --secondary-100: #E6F3FA;

  /* Neutral */
  --neutral-0: #FFFFFF;
  --neutral-50: #FAFAFA;
  --neutral-100: #F5F5F5;
  --neutral-200: #E8E8E8;
  --neutral-500: #9E9E9E;
  --neutral-700: #616161;
  --neutral-900: #212121;

  /* Spacing */
  --space-xs: 0.25rem;
  --space-sm: 0.5rem;
  --space-md: 1rem;
  --space-lg: 1.5rem;
  --space-xl: 2rem;
  --space-2xl: 3rem;
  --space-3xl: 4rem;

  /* Radius */
  --radius-sm: 0.25rem;
  --radius-md: 0.5rem;
  --radius-lg: 1rem;
  --radius-xl: 1.5rem;

  /* Typography */
  --font-display: 'Clash Display', sans-serif;
  --font-body: 'DM Sans', sans-serif;
}
```

---

## Accessibility Features

All templates include:

- **Skip Link**: Keyboard navigation to main content
- **Focus Visible**: Custom outline for keyboard users
- **ARIA Labels**: Proper labeling for interactive elements
- **Landmark Roles**: header, main, nav, aside, footer
- **prefers-reduced-motion**: Respects user preference
- **Tab Order**: Logical focus sequence
- **Color Contrast**: WCAG AA compliant (4.5:1 minimum)
- **Form Labels**: All inputs have associated labels

---

## State Templates Included

| Template | Empty | Loading | Error |
|----------|-------|---------|-------|
| m2 Menu | No | Yes (skeleton) | No |
| m4 Cart | Yes | No | No |
| m9 Reviews | Yes (implicit) | No | No |

---

## Responsive Breakpoints

```css
@media (max-width: 1024px) { /* Tablet */ }
@media (max-width: 768px)  { /* Mobile */ }
```

---

## Usage

1. Copy template to project
2. Replace placeholder content with real data
3. Customize colors via CSS variables
4. Add JavaScript for interactivity (optional)
5. Integrate with backend API

---

## Constraints Met

- [x] m1-m5: Follow MAIS+ Brandbook tokens
- [x] m6-m10: Premium free but coherent
- [x] No frameworks (React/Vue/etc)
- [x] JS minimal (0 bytes - pure CSS)
- [x] CSS <= 25KB per template
- [x] JS <= 8KB (0KB achieved)
- [x] 0 external dependencies
- [x] A11y: skip-link, focus-visible, aria-current, labels

---

## EXTRA_ACCEPTANCE Met

- [x] m2: Menu con alergenos/diet badges (gluten-free, vegan, vegetarian, spicy, nuts, dairy)
- [x] m4: Cart con modificadores/cantidad (add/remove items, modifiers, quantity controls)
- [x] m5: Checkout con address + schedule (delivery address, time slot selection)
- [x] m6: Tracking con timeline UI (confirmed -> preparing -> on the way -> delivered)

---

## Restaurant-Specific Patterns

### Fixture Data Used
- **Restaurant Name**: La Tasca del Chef
- **Cuisine**: Mediterranean, Spanish, Italian
- **Signature Dish**: Paella Valenciana (18.50 EUR)
- **Price Range**: 7.50 - 35.00 EUR
- **Delivery Time**: 30-45 min
- **Minimum Order**: 15 EUR delivery, 10 EUR pickup
- **Rating**: 4.8/5 (2,547 reviews)

### Spanish Copy Examples
- "Saborea la autenticidad mediterranea"
- "Pedido minimo 15 EUR"
- "Sin gluten", "Vegan", "Vegetariano"
- "Entrega estimada: Hoy, 20:30 - 21:00"
- "Tu pedido esta siendo preparado"

---

*Generated by MAIS+ Framework v9.9.1*
*Vertical: restaurants-delivery*
*Templates: 10 standalone HTML files*
