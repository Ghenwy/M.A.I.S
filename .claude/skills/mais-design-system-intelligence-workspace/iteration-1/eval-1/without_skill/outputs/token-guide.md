# MAIS+ Settings Module - Design Token Guide

## Overview

This guide provides color and spacing recommendations for internal MAIS+ products, supporting both light and dark modes.

---

## Color Tokens

### Primary Palette

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `--primary` | #1E90FF | #4DA6FF | Primary actions, links, focus rings |
| `--primary-hover` | #1A7FE0 | #66B2FF | Hover states on primary elements |
| `--primary-active` | #1670CC | #3399FF | Active/pressed states |

### Semantic Colors

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `--success` | #10B981 | #34D399 | Success messages, confirmations |
| `--warning` | #F59E0B | #FBBF24 | Warning alerts, caution states |
| `--error` | #EF4444 | #F87171 | Error messages, destructive actions |
| `--info` | #3B82F6 | #60A5FA | Informational messages |

### Background Tokens

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `--bg-primary` | #FFFFFF | #0F172A | Main background |
| `--bg-secondary` | #F8FAFC | #1E293B | Card backgrounds, elevated surfaces |
| `--bg-tertiary` | #F1F5F9 | #334155 | Nested containers, sidebars |
| `--bg-hover` | #E2E8F0 | #475569 | Hover states for interactive surfaces |

### Text Tokens

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `--text-primary` | #0F172A | #F8FAFC | Main text, headings |
| `--text-secondary` | #475569 | #94A3B8 | Secondary text, descriptions |
| `--text-muted` | #94A3B8 | #64748B | Placeholder, disabled text |
| `--text-inverse` | #FFFFFF | #0F172A | Text on dark/light backgrounds |

### Border Tokens

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `--border-default` | #E2E8F0 | #334155 | Default borders |
| `--border-muted` | #F1F5F9 | #1E293B | Subtle dividers |
| `--border-focus` | #1E90FF | #4DA6FF | Focus ring color |

---

## Spacing Tokens

Use a consistent 4px base unit for all spacing.

| Token | Value | Usage |
|-------|-------|-------|
| `--space-0` | 0 | No spacing |
| `--space-1` | 4px | Tight spacing (icon padding, small gaps) |
| `--space-2` | 8px | Compact spacing (button padding, list gaps) |
| `--space-3` | 12px | Default small spacing |
| `--space-4` | 16px | Standard component padding |
| `--space-5` | 20px | Medium spacing |
| `--space-6` | 24px | Section padding |
| `--space-8` | 32px | Large spacing between sections |
| `--space-10` | 40px | Extra large spacing |
| `--space-12` | 48px | Major section separations |
| `--space-16` | 64px | Page-level spacing |

### Component Spacing Guidelines

| Component | Padding | Gap |
|-----------|---------|-----|
| Buttons | `--space-2` `--space-4` | - |
| Cards | `--space-4` `--space-6` | `--space-4` |
| Form inputs | `--space-2` `--space-3` | - |
| Modals | `--space-6` | `--space-4` |
| Lists | `--space-2` `--space-3` | `--space-2` |
| Page sections | `--space-6` `--space-8` | `--space-6` |

---

## Settings Module Specific Recommendations

### Layout Structure

```
Settings Page
+-- Page Header (padding: --space-6)
|   +-- Title (text-primary)
|   +-- Description (text-secondary)
+-- Settings Container (padding: --space-6, gap: --space-6)
|   +-- Settings Group (bg-secondary, border, padding: --space-4)
|   |   +-- Group Title
|   |   +-- Settings Items (gap: --space-3)
|   +-- Settings Group
|   +-- ...
```

### Form Elements

- **Labels:** `--text-primary`, `font-weight: 500`
- **Inputs:** `--bg-primary`, `--border-default`, focus: `--border-focus`
- **Helpers:** `--text-secondary`, `font-size: 0.875rem`
- **Errors:** `--error`, shown below input

### Toggle/Switch Colors

| State | Track | Thumb |
|-------|-------|-------|
| Off (light) | #E2E8F0 | #FFFFFF |
| Off (dark) | #475569 | #F8FAFC |
| On | #1E90FF | #FFFFFF |

---

## Implementation Example (CSS Custom Properties)

```css
:root {
  /* Colors - Light Mode (default) */
  --primary: #1E90FF;
  --primary-hover: #1A7FE0;
  --primary-active: #1670CC;
  --success: #10B981;
  --warning: #F59E0B;
  --error: #EF4444;
  --info: #3B82F6;
  --bg-primary: #FFFFFF;
  --bg-secondary: #F8FAFC;
  --bg-tertiary: #F1F5F9;
  --bg-hover: #E2E8F0;
  --text-primary: #0F172A;
  --text-secondary: #475569;
  --text-muted: #94A3B8;
  --text-inverse: #FFFFFF;
  --border-default: #E2E8F0;
  --border-muted: #F1F5F9;
  --border-focus: #1E90FF;

  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
  --space-16: 64px;
}

[data-theme="dark"] {
  --primary: #4DA6FF;
  --primary-hover: #66B2FF;
  --primary-active: #3399FF;
  --success: #34D399;
  --warning: #FBBF24;
  --error: #F87171;
  --info: #60A5FA;
  --bg-primary: #0F172A;
  --bg-secondary: #1E293B;
  --bg-tertiary: #334155;
  --bg-hover: #475569;
  --text-primary: #F8FAFC;
  --text-secondary: #94A3B8;
  --text-muted: #64748B;
  --text-inverse: #0F172A;
  --border-default: #334155;
  --border-muted: #1E293B;
  --border-focus: #4DA6FF;
}
```

---

## Best Practices

1. **Always use tokens** - Never hardcode color values or spacing directly in components
2. **Maintain contrast** - Ensure text meets WCAG 2.1 AA standards (4.5:1 for body text)
3. **Test in both modes** - Verify all UI elements in light and dark themes
4. **Use spacing consistently** - Stick to the defined scale for predictable layouts
5. **Group related settings** - Use `--bg-secondary` containers to group related options
6. **Provide clear feedback** - Use semantic colors for success/error states

---

*Generated for MAIS+ internal products*
