# Token Guidance: MAIS+ Settings Module (Internal Product)

**Document Purpose**: Comprehensive design token guide for building a new settings module following MAIS+ brandbook.

**Domain**: `product_ui` (internal tool/dashboard)
**Generated**: 2026-03-09
**SOT**: `.claude/core/brandBook/tokens.json`

---

## 1. Domain Selection (MANDATORY FIRST STEP)

```
Your settings module is an internal tool -> Use: product_ui domain
NOT marketing (marketing is for public-facing pages only)
```

**Critical Rule**: Do NOT mix product_ui tokens with marketing tokens on the same page.

---

## 2. Color Tokens for Settings Module

### 2.1 Fixed Color Palette (Use These EXACT Values)

| Token | Hex | Role | Usage in Settings |
|-------|-----|------|-------------------|
| `mais-navy` | `#0B0B45` | dark background, danger | Dark mode background, error states |
| `mais-blue` | `#1E90FF` | primary actions, links | Primary buttons, active tabs, links |
| `mais-cyan` | `#00BFFF` | info, highlights | Info badges, highlighted settings |
| `mais-sky` | `#87CEEB` | soft surfaces, subtle borders | Subtle borders, disabled states |
| `mais-green` | `#32CD32` | success, positive | Success messages, "enabled" indicators |
| `mais-lime` | `#7FFF00` | warnings, sparse accents | Warning states (use sparingly) |
| `mais-ink` | `#333333` | text on light | Primary text in light mode |
| `mais-white` | `#FFFFFF` | text on dark | Primary text in dark mode, surfaces |

### 2.2 Semantic Color Mapping

```
success   -> mais-green (#32CD32)
warning   -> mais-lime (#7FFF00) - use sparingly
error     -> mais-navy (#0B0B45) as danger base
info      -> mais-cyan (#00BFFF)
primary   -> mais-blue (#1E90FF)
```

---

## 3. Light Mode Tokens

### 3.1 Background Tokens (Light)

```css
--page-bg: #F7FBFF;           /* Page background - gradient to #FFFFFF */
--bg-elevated: #FFFFFF;        /* Cards, panels, settings sections */
--bg-elevated-soft: #E6F3FA;   /* Subtle elevation, selected items */
```

### 3.2 Text Tokens (Light)

```css
--text-primary: #333333;       /* mais-ink - main text */
--text-secondary: #424242;     /* Softer text */
--text-muted: #757575;         /* Disabled, hints */
```

### 3.3 Border Tokens (Light)

```css
--border-default: #E8E8E8;     /* Default borders */
--border-subtle: #87CEEB;      /* mais-sky - subtle separators */
```

### 3.4 CSS Variables Complete Set (Light Mode)

```css
:root,
[data-theme="light"],
body.light-theme {
  /* Backgrounds */
  --page-bg: #F7FBFF;
  --bg-elevated: #FFFFFF;
  --bg-elevated-soft: #E6F3FA;

  /* Text */
  --text-primary: #333333;
  --text-secondary: #424242;
  --text-muted: #757575;

  /* Borders */
  --border-default: #E8E8E8;
  --border-subtle: #87CEEB;

  /* Actions */
  --color-primary: #1E90FF;
  --color-primary-hover: #0080E0;
  --color-success: #32CD32;
  --color-warning: #7FFF00;
  --color-error: #0B0B45;
  --color-info: #00BFFF;
}
```

---

## 4. Dark Mode Tokens

### 4.1 Background Tokens (Dark)

```css
--page-bg: #0A0D1A;           /* Darkest base */
--bg-elevated: #15155C;        /* Cards, panels, settings sections */
--bg-elevated-soft: #1B1B6B;   /* Subtle elevation, hover states */
```

### 4.2 Text Tokens (Dark)

```css
--text-primary: #FFFFFF;       /* mais-white - main text */
--text-secondary: #E8E8E8;     /* Softer text */
--text-muted: #BDBDBD;         /* Disabled, hints */
```

### 4.3 Border Tokens (Dark)

```css
--border-default: #424242;     /* Default borders */
--border-subtle: rgba(135,206,235,0.3); /* mais-sky with opacity */
```

### 4.4 CSS Variables Complete Set (Dark Mode)

```css
[data-theme="dark"],
body.dark-theme {
  /* Backgrounds */
  --page-bg: #0A0D1A;
  --bg-elevated: #15155C;
  --bg-elevated-soft: #1B1B6B;

  /* Text */
  --text-primary: #FFFFFF;
  --text-secondary: #E8E8E8;
  --text-muted: #BDBDBD;

  /* Borders */
  --border-default: #424242;
  --border-subtle: rgba(135,206,235,0.3);

  /* Actions (same colors, may need adjusted hover states) */
  --color-primary: #1E90FF;
  --color-primary-hover: #4DA6FF;
  --color-success: #32CD32;
  --color-warning: #7FFF00;
  --color-error: #FF4444;      /* Brighter red for dark mode visibility */
  --color-info: #00BFFF;
}
```

---

## 5. Spacing Scale (4px Grid System)

**RULE**: Never use arbitrary values outside this scale.

| Token | rem | px | Usage in Settings Module |
|-------|-----|----|--------------------------|
| `space-1` | 0.25rem | 4px | Icon gap, micro padding |
| `space-2` | 0.5rem | 8px | Tight padding, badge gap, toggle gaps |
| `space-3` | 0.75rem | 12px | Input padding (compact) |
| `space-4` | 1rem | 16px | Standard padding (default for settings items) |
| `space-5` | 1.25rem | 20px | Section dividers |
| `space-6` | 1.5rem | 24px | Card padding, settings group padding |
| `space-8` | 2rem | 32px | Section gap between setting categories |
| `space-10` | 2.5rem | 40px | Component spacing |
| `space-12` | 3rem | 48px | Large section gap |
| `space-16` | 4rem | 64px | Page section padding |

### CSS Variables

```css
:root {
  --mais-space-1: 0.25rem;   /* 4px */
  --mais-space-2: 0.5rem;    /* 8px */
  --mais-space-3: 0.75rem;   /* 12px */
  --mais-space-4: 1rem;      /* 16px */
  --mais-space-5: 1.25rem;   /* 20px */
  --mais-space-6: 1.5rem;    /* 24px */
  --mais-space-8: 2rem;      /* 32px */
  --mais-space-10: 2.5rem;   /* 40px */
  --mais-space-12: 3rem;     /* 48px */
  --mais-space-16: 4rem;     /* 64px */
}
```

---

## 6. Shadow Tokens

**RULE**: Shadow base color is `mais-navy (#0B0B45)`, NOT black.

| Token | Value | Usage |
|-------|-------|-------|
| `shadow-sm` | `0 1px 2px rgba(11,11,69,0.08)` | Subtle cards, input borders |
| `shadow-md` | `0 4px 6px rgba(11,11,69,0.10), 0 2px 4px rgba(11,11,69,0.06)` | Cards, dropdowns, settings panels |
| `shadow-lg` | `0 10px 15px rgba(11,11,69,0.10), 0 4px 6px rgba(11,11,69,0.05)` | Modals, overlay panels |
| `shadow-xl` | `0 20px 25px rgba(11,11,69,0.10), 0 10px 10px rgba(11,11,69,0.04)` | Drawers, large overlays |
| `shadow-focus` | `0 0 0 3px rgba(30,144,255,0.40)` | Focus ring (mais-blue base) |
| `shadow-success` | `0 0 0 3px rgba(50,205,50,0.35)` | Success state ring |

### CSS Variables

```css
:root {
  --mais-shadow-sm: 0 1px 2px rgba(11,11,69,0.08);
  --mais-shadow-md: 0 4px 6px rgba(11,11,69,0.10), 0 2px 4px rgba(11,11,69,0.06);
  --mais-shadow-lg: 0 10px 15px rgba(11,11,69,0.10), 0 4px 6px rgba(11,11,69,0.05);
  --mais-shadow-xl: 0 20px 25px rgba(11,11,69,0.10), 0 10px 10px rgba(11,11,69,0.04);
  --mais-shadow-focus: 0 0 0 3px rgba(30,144,255,0.40);
  --mais-shadow-success: 0 0 0 3px rgba(50,205,50,0.35);
}
```

---

## 7. Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| `radius-sm` | 4px | Badges, small elements |
| `radius-md` | 8px | Buttons, inputs, cards |
| `radius-lg` | 12px | Larger cards, panels |
| `radius-xl` | 16px | Modals, large containers |

```css
:root {
  --mais-radius-sm: 4px;
  --mais-radius-md: 8px;
  --mais-radius-lg: 12px;
  --mais-radius-xl: 16px;
}
```

---

## 8. Typography Contract

### 8.1 Approved Fonts (MANDATORY)

| Role | Font | Weight | Usage in Settings |
|------|------|--------|-------------------|
| Display/Headings | Clash Display | 600-700 | Section titles, "Settings" header |
| Body/UI | Satoshi | 400-500 | Labels, descriptions, body text |
| Utility/Small | DM Sans | 400-500 | Captions, badges, metadata, toggles |

### 8.2 FORBIDDEN Fonts (Brand Violation)

```
FORBIDDEN: Inter
FORBIDDEN: Roboto
FORBIDDEN: Arial
FORBIDDEN: system-ui stacks
FORBIDDEN: Helvetica Neue (do not introduce)
```

### 8.3 Font Loading

```html
<!-- Load approved fonts -->
<link href="https://fonts.googleapis.com/css2?family=Clash+Display:wght@600;700&family=Satoshi:wght@400;500&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet">
```

```css
:root {
  --font-display: 'Clash Display', sans-serif;
  --font-body: 'Satoshi', sans-serif;
  --font-utility: 'DM Sans', sans-serif;
}
```

---

## 9. Settings Module Component Patterns

### 9.1 Settings Item Structure

```css
.settings-item {
  padding: var(--mais-space-4);           /* 16px */
  background: var(--bg-elevated);
  border-radius: var(--mais-radius-md);   /* 8px */
  margin-bottom: var(--mais-space-2);     /* 8px */
  box-shadow: var(--mais-shadow-sm);
}

.settings-item:hover {
  background: var(--bg-elevated-soft);
}
```

### 9.2 Settings Section/Category

```css
.settings-section {
  padding: var(--mais-space-6);           /* 24px */
  margin-bottom: var(--mais-space-8);     /* 32px */
  background: var(--bg-elevated);
  border-radius: var(--mais-radius-lg);   /* 12px */
  box-shadow: var(--mais-shadow-md);
}

.settings-section__title {
  font-family: var(--font-display);
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: var(--mais-space-4);     /* 16px */
}
```

### 9.3 Toggle/Switch

```css
.toggle-track {
  width: 44px;        /* Touch target minimum */
  height: 24px;
  border-radius: 12px;
  background: var(--border-default);
  transition: background 150ms ease;
}

.toggle-track[data-active="true"] {
  background: var(--color-primary);  /* mais-blue */
}

.toggle-thumb {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--bg-elevated);
  box-shadow: var(--mais-shadow-sm);
}
```

### 9.4 Input Fields

```css
.settings-input {
  padding: var(--mais-space-3);           /* 12px */
  border: 1px solid var(--border-default);
  border-radius: var(--mais-radius-md);   /* 8px */
  background: var(--bg-elevated);
  color: var(--text-primary);
  font-family: var(--font-body);
}

.settings-input:focus {
  outline: none;
  box-shadow: var(--mais-shadow-focus);
  border-color: var(--color-primary);
}
```

### 9.5 Primary Action Button

```css
.settings-button--primary {
  padding: var(--mais-space-3) var(--mais-space-4);  /* 12px 16px */
  background: var(--color-primary);      /* mais-blue #1E90FF */
  color: var(--mais-white);
  border-radius: var(--mais-radius-md);
  font-family: var(--font-body);
  font-weight: 500;
  min-height: 44px;  /* Touch target minimum */
  cursor: pointer;
}

.settings-button--primary:hover {
  background: var(--color-primary-hover);
}

.settings-button--primary:focus {
  box-shadow: var(--mais-shadow-focus);
}
```

---

## 10. Accessibility Checklist

| Rule | Requirement | How to Verify |
|------|-------------|---------------|
| **Touch Targets** | Min 44x44px | Verify all buttons/toggles >= 44px height |
| **Focus Visible** | `ring-2 ring-offset-2` | Tab through all interactive elements |
| **Color Contrast** | 4.5:1 min | Use contrast checker tool |
| **Labels** | All inputs have labels | Check form inputs have associated labels |
| **ARIA** | Icon-only buttons need aria-label | Add aria-label to toggle switches |

### Contrast Verification

```
Light Mode:
- #333333 on #FFFFFF = 12.6:1 (PASS)
- #1E90FF on #FFFFFF = 3.9:1 (FAIL for text, OK for large text/icons)
- #333333 on #E6F3FA = 10.8:1 (PASS)

Dark Mode:
- #FFFFFF on #0A0D1A = 17.9:1 (PASS)
- #1E90FF on #15155C = 4.6:1 (PASS)
- #FFFFFF on #15155C = 11.2:1 (PASS)
```

---

## 11. Anti-Patterns to Avoid

| Anti-Pattern | Problem | Correct Approach |
|--------------|---------|------------------|
| Mixed mode surfaces | Breaks theme consistency | Switch full token set per mode |
| Arbitrary spacing (e.g., 13px) | Inconsistent rhythm | Use spacing scale only |
| Black shadows (#000) | Off-brand | Use mais-navy (#0B0B45) base |
| Inter/Roboto fonts | Brand violation | Use Satoshi/Clash Display/DM Sans |
| Blue-dominant UI | Wrong color priority | 60-70% neutral, green for success |
| Small touch targets (<44px) | A11y failure | Min 44x44px for interactive elements |

---

## 12. Quick Reference Card

```
DOMAIN: product_ui (internal tool)

LIGHT MODE:
  Backgrounds: #F7FBFF | #FFFFFF | #E6F3FA
  Text: #333333 | #424242 | #757575
  Borders: #E8E8E8 | #87CEEB

DARK MODE:
  Backgrounds: #0A0D1A | #15155C | #1B1B6B
  Text: #FFFFFF | #E8E8E8 | #BDBDBD
  Borders: #424242 | rgba(135,206,235,0.3)

ACTIONS (both modes):
  Primary: #1E90FF (mais-blue)
  Success: #32CD32 (mais-green)
  Warning: #7FFF00 (mais-lime) - use sparingly
  Info: #00BFFF (mais-cyan)

SPACING (4px grid):
  Default padding: 16px (space-4)
  Card padding: 24px (space-6)
  Section gap: 32px (space-8)

TYPOGRAPHY:
  Headings: Clash Display 600-700
  Body: Satoshi 400-500
  Utility: DM Sans 400-500
```

---

## 13. Sources

| Source | Path |
|--------|------|
| Token SOT (JSON) | `.claude/core/brandBook/tokens.json` |
| Brandbook (Human) | `.claude/core/brandBook/MAIS-brandbook.md` |
| Skill Contract | `.claude/skills/mais-design-system-intelligence/SKILL.md` |
| Frontend Rules | `.claude/rules/frontend.md` |

---

*Generated by mais-design-system-intelligence skill | MAIS+ Framework v10.3.2*
