# MAIS+ Token Guide - Settings Module (Product UI)

**Target**: Internal MAIS+ product (settings/configuration module)
**Domain**: `product_ui` (internal tools, dashboards, configuration)
**Modes**: `light` + `dark` (full support required)

---

## Domain Selection Rationale

For an internal MAIS+ settings module:
- **Domain**: `product_ui` (NOT marketing)
- **Reason**: Dashboard, configuration, internal tools fall under product_ui
- **Reference**: MAIS-brandbook.md Section C - "product_ui: dashboard, extendedMetrics, configuration, webOS, internal tools, ops dashboards, admin views"

---

## Color Tokens

### Base Palette (Product UI Fixed)

| Token | Hex | Role | Usage |
|---|---|---|---|
| `mais-navy` | `#0B0B45` | Dark background, danger | Dark mode base, error states |
| `mais-blue` | `#1E90FF` | Primary actions, links | CTAs, interactive elements |
| `mais-cyan` | `#00BFFF` | Info, highlights | Information badges, active states |
| `mais-sky` | `#87CEEB` | Soft surfaces, subtle borders | Light borders, muted backgrounds |
| `mais-green` | `#32CD32` | Success, positive | Success states, confirmations, positive KPIs |
| `mais-lime` | `#7FFF00` | Warnings, sparse accents | Warning badges (use sparingly) |
| `mais-ink` | `#333333` | Text on light | Body text in light mode |
| `mais-white` | `#FFFFFF` | Text on dark | Body text in dark mode |

### Semantic Map

```
success  -> #32CD32 (mais-green)
warning  -> #7FFF00 (mais-lime)
error    -> #0B0B45 (mais-navy - danger)
info     -> #00BFFF (mais-cyan)
primary  -> #1E90FF (mais-blue)
```

---

## Mode-Specific Tokens

### Light Mode

```css
:root,
[data-theme="light"] {
  /* Backgrounds */
  --page-bg: #F7FBFF;
  --page-bg-alt: #FFFFFF;
  --bg-elevated: #FFFFFF;
  --bg-elevated-soft: #E6F3FA;

  /* Text */
  --text-primary: #333333;   /* mais-ink */
  --text-secondary: #424242;
  --text-muted: #757575;

  /* Borders */
  --border-default: #E8E8E8;
  --border-subtle: #D6D6D6;

  /* Interactive */
  --interactive-primary: #1E90FF;  /* mais-blue */
  --interactive-hover: #00BFFF;    /* mais-cyan */
}
```

### Dark Mode

```css
[data-theme="dark"] {
  /* Backgrounds */
  --page-bg: #0A0D1A;
  --page-bg-alt: #0B0B45;
  --bg-elevated: #15155C;
  --bg-elevated-soft: #1B1B6B;

  /* Text */
  --text-primary: #FFFFFF;   /* mais-white */
  --text-secondary: #E8E8E8;
  --text-muted: #BDBDBD;

  /* Borders */
  --border-default: #424242;
  --border-subtle: #616161;

  /* Interactive */
  --interactivePrimary: #1E90FF;  /* mais-blue */
  --interactive-hover: #00BFFF;   /* mais-cyan */
}
```

---

## Spacing Scale (13 Tokens)

**4px grid system** - Never use arbitrary values outside this scale.

| Token | rem | px | Recommended Use |
|---|---|---|---|
| `space-1` | 0.25rem | 4px | Icon gap, micro padding, inline spacing |
| `space-2` | 0.5rem | 8px | Tight padding, badge gap, compact list items |
| `space-3` | 0.75rem | 12px | Input padding, tight cards, form field gaps |
| `space-4` | 1rem | 16px | **Standard padding (default for settings panels)** |
| `space-5` | 1.25rem | 20px | Section dividers, settings group separation |
| `space-6` | 1.5rem | 24px | Card padding, modal padding |
| `space-8` | 2rem | 32px | Section gap, settings page sections |
| `space-10` | 2.5rem | 40px | Component spacing, nav-item gaps |
| `space-12` | 3rem | 48px | Large section gap, settings category breaks |
| `space-16` | 4rem | 64px | Page section padding |
| `space-20` | 5rem | 80px | Hero padding (rarely used in settings) |
| `space-24` | 6rem | 96px | Major section break |
| `space-32` | 8rem | 128px | Full-page hero top |

### Settings Module Recommended Spacing

```
Settings Page Layout:
- Page container padding: space-6 (24px)
- Section header margin-bottom: space-4 (16px)
- Setting item padding: space-4 (16px)
- Setting item gap (label-input): space-3 (12px)
- Setting group gap: space-2 (8px)
- Section gap: space-8 (32px)
- Compact mode: reduce all by one step
```

---

## Shadow Tokens

**Base color**: mais-navy (`#0B0B45`) - NOT black (`#000000`)

| Token | Value | Use |
|---|---|---|
| `shadow-sm` | `0 1px 2px rgba(11,11,69,0.08)` | Subtle cards, input focus borders |
| `shadow-md` | `0 4px 6px rgba(11,11,69,0.10), 0 2px 4px rgba(11,11,69,0.06)` | Cards, dropdowns, settings panels |
| `shadow-lg` | `0 10px 15px rgba(11,11,69,0.10), 0 4px 6px rgba(11,11,69,0.05)` | Modals, panels, settings dialogs |
| `shadow-xl` | `0 20px 25px rgba(11,11,69,0.10), 0 10px 10px rgba(11,11,69,0.04)` | Drawers, overlays, full-screen settings |
| `shadow-focus` | `0 0 0 3px rgba(30,144,255,0.40)` | Focus ring (interactive elements) |
| `shadow-success` | `0 0 0 3px rgba(50,205,50,0.35)` | Success state ring (valid inputs) |

---

## Border Radius

| Token | px | Use |
|---|---|---|
| `radius-sm` | 4px | Buttons, small badges, inputs |
| `radius-md` | 8px | Cards, panels, settings containers |
| `radius-lg` | 12px | Modals, large panels |
| `radius-xl` | 16px | Hero cards, featured sections |

---

## Typography

### Approved Fonts (MANDATORY)

| Role | Font | Weight | Usage |
|---|---|---|---|
| Display / Headings | Clash Display | 600-700 | Settings section headers |
| Body / UI | Satoshi | 400-500 | Body text, labels, settings descriptions |
| Utility / Small | DM Sans | 400-500 | Captions, badges, metadata, micro-copy |

### FORBIDDEN Fonts

```
FORBIDDEN: Inter
FORBIDDEN: Roboto
FORBIDDEN: Arial
FORBIDDEN: system-ui stacks
```

---

## Component Patterns for Settings Module

### Settings Panel Card

```css
.settings-panel {
  background: var(--bg-elevated);
  border-radius: 8px;
  padding: var(--space-6);
  box-shadow: var(--shadow-md);
  border: 1px solid var(--border-default);
}

.settings-panel--compact {
  padding: var(--space-4);
}
```

### Settings Item Row

```css
.settings-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4);
  gap: var(--space-3);
  border-bottom: 1px solid var(--border-subtle);
}

.settings-item:last-child {
  border-bottom: none;
}
```

### Settings Section Header

```css
.settings-section-header {
  font-family: 'Clash Display', sans-serif;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: var(--space-4);
  padding-bottom: var(--space-2);
  border-bottom: 2px solid var(--interactive-primary);
}
```

### Toggle/Switch States

```css
.toggle--active {
  background: var(--interactive-primary);
  box-shadow: var(--shadow-focus);
}

.toggle--success {
  background: #32CD32; /* mais-green */
  box-shadow: var(--shadow-success);
}
```

---

## Accessibility Requirements

- **Contrast**: WCAG AA minimum (4.5:1 for text)
- **Touch targets**: Minimum 44x44px for all interactive elements
- **Focus visible**: Use `shadow-focus` ring for all focusable elements
- **No lime as body text**: `mais-lime` (`#7FFF00`) only for badges/icons
- **Light backgrounds**: Always use `mais-ink` (`#333333`) or darker for text

---

## Theme Toggle Implementation

```javascript
// Theme toggle must switch FULL token set
function setTheme(mode) {
  // 1. DOM class
  document.documentElement.setAttribute('data-theme', mode);

  // 2. EventBus emit (if applicable)
  bus.emit('theme:change', { mode });

  // 3. Persist to SettingsService
  SettingsService.set('theme', mode);
}
```

**Critical**: Never mix light/dark surface tokens. When theme changes, ALL tokens must switch.

---

## Color Ratio Reminder (Product UI)

Product UI does NOT follow marketing ratios. For settings:
- **Backgrounds**: Neutral/white dominant (60-70% of surface area)
- **Actions**: mais-blue for primary, mais-green for success
- **Accents**: Use sparingly - do not flood with saturated colors

---

## Quick Reference

```
Background (light):   #F7FBFF -> #FFFFFF
Background (dark):    #0A0D1A -> #0B0B45
Elevated surface:     bg-elevated token per mode
Primary action:       #1E90FF (mais-blue)
Success:              #32CD32 (mais-green)
Warning:              #7FFF00 (mais-lime) - sparse use
Error:                #0B0B45 (mais-navy)
Info:                 #00BFFF (mais-cyan)

Default padding:      space-4 (16px)
Card padding:         space-6 (24px)
Section gap:          space-8 (32px)

Card shadow:          shadow-md
Focus ring:           shadow-focus
```

---

*MAIS+ Token Guide v1.0 | Product UI Domain | Generated 2026-03-08*
*Source: .claude/core/brandBook/MAIS-brandbook.md + tokens.json*
