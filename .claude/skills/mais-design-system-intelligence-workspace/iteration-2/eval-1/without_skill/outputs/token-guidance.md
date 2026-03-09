# MAIS+ Settings Module - Token Guidance

## Brand Colors (Product UI)

### Primary Palette
| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `--mais-navy` | #0B0B45 | #0B0B45 | Primary background, headers |
| `--mais-blue` | #1E90FF | #1E90FF | Primary actions, links, focus rings |

### Semantic Colors

#### Backgrounds
| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `--bg-primary` | #FFFFFF | #0B0B45 | Main content background |
| `--bg-secondary` | #F5F7FA | #12123A | Cards, panels, elevated surfaces |
| `--bg-tertiary` | #E8ECF0 | #1A1A50 | Inputs, hover states |
| `--bg-inverse` | #0B0B45 | #FFFFFF | Inverted sections |

#### Text
| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `--text-primary` | #0B0B45 | #FFFFFF | Headings, primary text |
| `--text-secondary` | #5A5A7A | #A0A0C0 | Secondary text, descriptions |
| `--text-tertiary` | #8A8AA0 | #6A6A90 | Placeholders, disabled |
| `--text-inverse` | #FFFFFF | #0B0B45 | Text on dark/light backgrounds |

#### Interactive States
| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `--interactive-primary` | #1E90FF | #1E90FF | Primary buttons, links |
| `--interactive-hover` | #0078D4 | #4AA8FF | Hover state |
| `--interactive-active` | #0066B8 | #66B8FF | Active/pressed state |
| `--interactive-disabled` | #C0C0D0 | #4A4A70 | Disabled state |

#### Feedback Colors
| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `--success` | #10B981 | #10B981 | Success states |
| `--warning` | #F59E0B | #F59E0B | Warning states |
| `--error` | #EF4444 | #EF4444 | Error states |
| `--info` | #3B82F6 | #3B82F6 | Info states |

---

## Spacing Scale

Based on 4px base unit (standard design system approach):

| Token | Value | Usage |
|-------|-------|-------|
| `--space-0` | 0 | Reset |
| `--space-1` | 4px | Tight spacing, icon-to-text |
| `--space-2` | 8px | Component internal padding (small) |
| `--space-3` | 12px | Component internal padding (medium) |
| `--space-4` | 16px | Standard padding, list item gaps |
| `--space-5` | 20px | Section internal spacing |
| `--space-6` | 24px | Card padding, section gaps |
| `--space-8` | 32px | Major section separators |
| `--space-10` | 40px | Page-level spacing |
| `--space-12` | 48px | Large section gaps |

### Settings Module Spacing Recommendations

| Element | Token | Value |
|---------|-------|-------|
| Panel padding | `--space-6` | 24px |
| Section gap | `--space-8` | 32px |
| Setting row padding | `--space-4` | 16px |
| Label-input gap | `--space-3` | 12px |
| Input internal padding | `--space-3` | 12px |
| Button padding | `--space-3 --space-4` | 12px 16px |
| Icon-to-text gap | `--space-2` | 8px |
| Tab gap | `--space-2` | 8px |

---

## Typography

### Font Stack (from brandbook)
```
--font-display: 'Clash Display', sans-serif;
--font-body: 'Satoshi', sans-serif;
--font-serif: 'Cormorant Garamond', serif;
--font-ui: 'DM Sans', sans-serif;
```

### Size Scale
| Token | Value | Usage |
|-------|-------|-------|
| `--text-xs` | 12px | Captions, helpers |
| `--text-sm` | 14px | Body small, labels |
| `--text-base` | 16px | Body text |
| `--text-lg` | 18px | Large body |
| `--text-xl` | 20px | Section headers |
| `--text-2xl` | 24px | Page titles |
| `--text-3xl` | 30px | Large headings |

### Settings Module Typography
| Element | Font | Size | Weight |
|---------|------|------|--------|
| Page title | Clash Display | 24px (2xl) | 600 |
| Section header | Satoshi | 18px (lg) | 600 |
| Setting label | Satoshi | 14px (sm) | 500 |
| Setting description | Satoshi | 12px (xs) | 400 |
| Input text | DM Sans | 14px (sm) | 400 |

---

## Border & Radius

| Token | Value | Usage |
|-------|-------|-------|
| `--radius-sm` | 4px | Buttons, small inputs |
| `--radius-md` | 8px | Cards, panels, inputs |
| `--radius-lg` | 12px | Modals, large cards |
| `--radius-full` | 9999px | Pills, avatars |

| Token | Light Mode | Dark Mode |
|-------|------------|-----------|
| `--border-default` | #E0E4E8 | #2A2A60 |
| `--border-focus` | #1E90FF | #1E90FF |

---

## Shadows

| Token | Light Mode | Dark Mode |
|-------|------------|-----------|
| `--shadow-sm` | 0 1px 2px rgba(0,0,0,0.05) | 0 1px 2px rgba(0,0,0,0.3) |
| `--shadow-md` | 0 4px 6px rgba(0,0,0,0.07) | 0 4px 6px rgba(0,0,0,0.4) |
| `--shadow-lg` | 0 10px 15px rgba(0,0,0,0.1) | 0 10px 15px rgba(0,0,0,0.5) |

---

## CSS Variables Template

```css
:root {
  /* Brand */
  --mais-navy: #0B0B45;
  --mais-blue: #1E90FF;

  /* Light Mode (default) */
  --bg-primary: #FFFFFF;
  --bg-secondary: #F5F7FA;
  --bg-tertiary: #E8ECF0;
  --text-primary: #0B0B45;
  --text-secondary: #5A5A7A;
  --border-default: #E0E4E8;

  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;

  /* Radius */
  --radius-sm: 4px;
  --radius-md: 8px;

  /* Typography */
  --font-body: 'Satoshi', sans-serif;
  --font-ui: 'DM Sans', sans-serif;
}

[data-theme="dark"] {
  --bg-primary: #0B0B45;
  --bg-secondary: #12123A;
  --bg-tertiary: #1A1A50;
  --text-primary: #FFFFFF;
  --text-secondary: #A0A0C0;
  --border-default: #2A2A60;
}
```

---

## Notes

- All spacing uses 4px increments for visual rhythm
- Brand colors (navy/blue) remain constant across themes
- Dark mode inverts surface hierarchy, not brand colors
- Typography hierarchy should be consistent regardless of theme
