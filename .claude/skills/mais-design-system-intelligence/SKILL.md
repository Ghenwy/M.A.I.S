---
name: mais-design-system-intelligence
description: "Design-system strategy and UI/UX QA skill for web/mobile interfaces. Use when a team needs component standards, accessibility review, visual consistency checks, or pre-release design validation. Typical cases: review this dashboard before launch, define typography and color rules for a new module. Use by invoking the skill and selecting one section (Guidelines, CSS Architecture, UX Rules, Compliance, Stack, Checklist). Capabilities include MAIS+ token alignment, BEM/SMACSS/CSS-in-JS patterns, anti-pattern detection, and release-ready validation checklists."
---

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | Target files/patterns, review scope (A11y/Visual/Responsive/Perf), stack info |
| **Outputs** | Compliance report with file:line findings, checklist validation |
| **Quality Gates** | A11y non-negotiable, contrast 4.5:1 min, touch targets 44x44px min |
| **Error Reference** | `.claude/templates/errors/errors.md` |

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain` first: `product_ui` for internal tools, `marketing` for public pages.
2. If domain is `marketing`, select one `variant`: `general`, `developers`, `systems`, or `administration`.
3. Select `mode`: `light` or `dark`.
4. Apply only tokens from `../../core/brandBook/tokens.json` (SOT) or `../../core/brandBook/MAIS-brandbook.md` (human docs).
5. Never mix Product UI background tokens with Marketing surface tokens.
6. If a theme toggle exists, switch the full token set per mode (no mixed-mode surfaces).

# Architecture Flow

```
              +-------------------------+
              | DESIGN SYSTEM           |
              | INTELLIGENCE            |
              +-------------------------+
                           |
         +--------+--------+----------------+
         |        |            |           |   
     +--+--+   +--+--+      +--+--+     +--+--+
     |GUIDES|   |ARCH   |   |CHECK |   |UX    |
     |      |   |       |   |      |   |RULES |
     |Styles|   |BEM    |   |A11y  |   |      |
     |Colors|   |SMACSS |   |Visual|   |Layout|
     |Fonts |   |CSS-J  |   |Perf  |   |Icon  |
     +--+--+     +--+--+     +--+--+    +--+--+
        |           |           |          |
        +-----------+-----------+----------+
                        |
                  +-----------+
                  | IMPLE-    |
                  | MENTATION |
                  +-----------+
```

## Priority Matrix

```
CRITICAL -+
  <<<<--+ Accessibility (A11y)
           | Touch & Interaction
HIGH ------+ Performance (100ms rule)
           | Responsive Design
MEDIUM ----+ Typography & Color
           | Animation Timing
LOW -------+ Style Selection
```

---

## Table of Contents

```
design-system-intelligence/
+-- Style Match Matrix
+-- Color System (7-step scale, semantic map)
+-- Font Pairing Rules (4 combinations)
+-- Component Style Tokens (radius, spacing, shadows)

CSS Architecture Patterns
+-- BEM (Block Element Modifier)
+-- SMACSS Categories (Base/Layout/Module/State/Theme)
+-- CSS-in-JS Pattern
+-- Utility-First (Tailwind)

UX Rules & Anti-Patterns
+-- Critical Rules (A11y + Interaction)
+-- Layout Anti-Patterns
+-- Icon & Typography Rules
+-- Animation Guidelines (150-400ms timing)

Compliance Review Workflow
+-- Automated Check Process
+-- Review Categories (A11y, Visual, Responsive, Performance)

Implementation by Stack
+-- Supported Frameworks (React, Next.js, Vue 3, Svelte)
+-- Stack-Specific Patterns

Pre-Delivery Checklist
+-- Visual Quality
+-- Accessibility (Non-negotiable)
+-- Light/Dark Mode
+-- Responsive
+-- Performance
```

**Sections:**
1. Design Guidelines Database - Styles, Colors, Typography, Tokens
2. CSS Architecture Patterns - BEM, SMACSS, CSS-in-JS, Utility-First
3. UX Rules & Anti-Patterns - Critical rules, layout, icons, animations
4. Compliance Review Workflow - Automated checks, review categories
5. Implementation by Stack - Framework patterns, best practices
6. Pre-Delivery Checklist - Visual, A11y, responsive, performance

---

## Design Guidelines Database {#design-guidelines-database}

### Style Match Matrix

| Product Type | Recommended Style | Keywords |
|--------------|-------------------|------------|
| SaaS Dashboard | Minimalism, Bento Grid | clean, data-dense |
| E-commerce | Flat Design, Card-based | product-focused, conversion |
| Portfolio | Glassmorphism, Large Type | showcase, creative |
| Fintech | Brutalism, High Contrast | trust, professional |
| Healthcare | Clean, Soft Shadows | calming, accessible |
| Beauty/Spa | Neumorphism, Gradient | elegant, soft |

### Color System (MAIS+ Brandbook - Product UI)

```
MAIS+ FIXED TOKENS (exact hex)
| Token | Hex | Role |
|---|---|---|
| `mais-navy` | `#0B0B45` | dark background, danger base |
| `mais-blue` | `#1E90FF` | primary actions, links |
| `mais-cyan` | `#00BFFF` | info, highlights |
| `mais-sky` | `#87CEEB` | soft surfaces, subtle borders |
| `mais-green` | `#32CD32` | success, positive |
| `mais-lime` | `#7FFF00` | warnings, sparse accents |
| `mais-ink` | `#333333` | text on light |
| `mais-white` | `#FFFFFF` | text on dark |

SEMANTIC MAP (MAIS+)
success  -- #32CD32 (mais-green)
warning  -- #7FFF00 (mais-lime)
error    -- #0B0B45 (mais-navy - danger)
info      -- #00BFFF (mais-cyan)
primary   -- #1E90FF (mais-blue)
secondary -- #0E76BC (marketing secondary)

SPACING SCALE (MAIS+)
xs: 4px   | sm: 8px   | md: 16px  | lg: 24px
xl: 32px  | 2xl: 48px  | 3xl: 64px

BORDER RADIUS (MAIS+)
sm: 4px  | md: 8px  | lg: 12px  | xl: 16px

SHADOWS (MAIS+)
sm: 0 1px 2px rgba(0,0,0,0.05)
md: 0 4px 6px rgba(0,0,0,0.1)
lg: 0 10px 15px rgba(0,0,0,0.15)
```

---

## CSS Architecture Patterns {#css-architecture-patterns}

### 1. BEM (Block Element Modifier)

```
.block                    /* Standalone component */
.block__element           /* Part of component (descendant) */
.block--modifier           /* Variant or state */
.block__element--modifier  /* Combination */
```

**Example:**
```css
.card { display: flex; flex-direction: column; }
.card__header { padding: 16px; border-bottom: 1px solid #e8e8e8; }
.card__body { padding: 16px; flex: 1; }
.card__footer { padding: 16px; border-top: 1px solid #e8e8e8; }
.card--elevated { box-shadow: 0 10px 15px rgba(0,0,0,0.1); }
```

### 2. SMACSS Categories

```
BASE     -- Reset, typography, element defaults
LAYOUT   -- Grid, header, sidebar, footer (major regions)
MODULE   -- Cards, forms, widgets (reusable components)
STATE     -- .is-hidden, .is-active, .is-disabled
THEME     -- .theme-dark, .theme-light (cosmetic variations)
```

**File Structure:**
```
styles/
+-- base/
|   +-- _reset.css
|   +-- _typography.css
+-- layout/
|   +-- _grid.css
|   +-- _header.css
+-- module/
|   +-- _card.css
|   +-- _button.css
+-- state/
|   +-- _states.css
+-- theme/
    +-- _dark.css
```

### 3. CSS-in-JS Pattern

```typescript
// Props-based theming
const variants = {
  primary: 'bg-blue-500 hover:bg-blue-600 text-white',
  secondary: 'bg-gray-200 hover:bg-gray-300 text-gray-800',
  danger: 'bg-red-500 hover:bg-red-600 text-white'
};

// Compound variant
<NavLink href="/" variant="primary" size="lg">
- className={`${baseClasses} ${variants[variant]} ${sizes[size]}`}
```

### 4. Utility-First (Tailwind)

```html
<!-- Prefer composition over @apply -->
<div class="flex flex-col gap-4 p-6 bg-white rounded-lg shadow-md">
  <h3 class="text-xl font-bold">Title</h3>
  <p class="text-gray-600">Description</p>
</div>
```

**Rules:**
- Mobile-first: Base styles, then `sm:`, `md:`, `lg:`
- No @apply for complex patterns
- Extract components when repeating 3+ times

---

## UX Rules & Anti-Patterns {#ux-rules-and-anti-patterns}

### Critical Rules (A11y + Interaction)

| Rule | Do | Don't |
|-------|-----|--------|
| **Touch Targets** | Min 44x44px | Small buttons (<40px) |
| **Focus Visible** | `ring-2 ring-offset-2` | No focus indicator |
| **Color Contrast** | 4.5:1 min ratio | Light gray on white |
| **Alt Text** | Descriptive for images | "image123" or empty |
| **Cursor Pointer** | Add to clickable cards | Default cursor on hoverables |
| **Loading Feedback** | Disable button during async | No loading indication |
| **Error Messages** | Near error source, clear text | Generic "Error occurred" |
| **Motion Respect** | Check `prefers-reduced-motion` | Always animate |

### Layout Anti-Patterns

```
X Don't:  glass-morphism with bg-white/10 (invisible in light)
OK Do:     bg-white/80 or bg-gray-50/95

X Don't:  navbar stuck to top-0 without content padding
OK Do:     add pt-16 to body or main container

X Don't:  horizontal scroll on mobile
OK Do:     overflow-x-hidden on problematic containers

X Don't:  z-index values scattered (999, 1001, 53)
OK Do:     defined scale: 10, 20, 30, 50, 100
```

### Icon & Typography Rules

```
ICONS
OK Use: SVG icons (Heroicons, Lucide, Phosphor)
OK Consistent: w-6 h-6 or w-5 h-5
OK Stroke: 2px for consistency
OK ViewBox: proper 24x24 or match design
X Never: emojis as UI icons

TYPOGRAPHY
OK Line-height: 1.5-1.75 for body text
OK Line-length: 65-75 chars max (readability)
OK Font-size: 16px minimum on mobile
OK Hierarchy: Clear size contrast between heading/body
X Avoid: tracking-wide for long text (reduces readability)
```

### Animation Guidelines

```
MICRO-INTERACTIONS: 150-200ms
PAGE TRANSITIONS:  300-400ms
LOADING STATES:   Infinite or 2s max loop

Properties to animate:
| transform (translate, scale, rotate)
| opacity
| filter (blur, brightness)

Properties to AVOID (causes reflow):
X width, height
X top, left, right, bottom
X padding, margin (use transform instead)
```

---

## Compliance Review Workflow {#compliance-review-workflow}

### Automated Check Process

```
1. FETCH latest guidelines
   |
2. PARSE target files/patterns
   |
3. APPLY rule set (A11y, Contrast, Layout, Motion)
   |
4. OUTPUT findings in file:line format
```

### Review Categories

| Category | Checks | Output Format |
|-----------|----------|---------------|
| Accessibility | Alt text, ARIA, focus, contrast | `[file:line] A11y: Missing alt` |
| Visual Quality | Icons, hover states, transitions | `[file:line] VISUAL: No hover feedback` |
| Responsive | Breakpoints, touch targets, scroll | `[file:42] RESPONSIVE: Horizontal scroll` |
| Performance | Large images, no lazy loading | `[file:15] PERF: Add loading=lazy` |

---

## Implementation by Stack {#implementation-by-stack}

### Supported Frameworks

| Stack | Key Patterns | Tooling |
|--------|---------------|-----------|
| React | hooks, suspense, memo, composition | React DevTools |
| Next.js | SSR, streaming, parallel routes | next/image, @next/font |
| Vue 3 | Composition API, script setup, <script setup> | Vue DevTools |
| Svelte | Runes, stores, transitions | Svelte DevTools |
| Tailwind v4 | @theme inline, CSS variables, no config.js | Vite plugin |

### Stack-Specific Patterns

```
REACT
| useMemo for expensive calculations
| useCallback for event handlers passed to children
| Suspense boundaries for async components
X Avoid: useEffect for everything (use server state)

NEXT.JS
| next/image for optimization
| next/font for custom fonts
| Parallel routes for data fetching
X Avoid: client-side fetching when server possible

VUE 3
| <script setup> syntax (cleaner)
| defineProps for type safety
| computed for derived state
X Avoid: watch overuse (use computed)
```

---

## Pre-Delivery Checklist {#pre-delivery-checklist}

### Visual Quality

- [ ] No emoji icons (use SVG from consistent set)
- [ ] All icons same size (w-6 h-6 or w-5 h-5)
- [ ] Brand logos correct (verified from source)
- [ ] Hover states don't cause layout shift
- [ ] Transitions smooth (150-300ms)

### Accessibility (Non-negotiable)

- [ ] All images have descriptive alt text
- [ ] Form inputs have associated labels
- [ ] Focus visible (ring or outline)
- [ ] Color contrast 4.5:1 minimum
- [ ] Keyboard navigation works (Tab order)
- [ ] ARIA labels on icon-only buttons
- [ ] `prefers-reduced-motion` respected

### Light/Dark Mode

- [ ] Light mode text sufficient contrast (#333333 minimum)
- [ ] Glass/transparent visible in light (opacity >= 0.8)
- [ ] Borders visible in both modes
- [ ] Both modes tested before delivery

### Responsive

- [ ] No horizontal scroll on mobile (375px)
- [ ] Touch targets minimum 44x44px
- [ ] Content not hidden behind fixed navbars
- [ ] Tested at 375px, 768px, 1024px, 1440px

### Performance

- [ ] Images optimized (WebP, srcset, lazy loading)
- [ ] No content jumping (reserve space for async)
- [ ] Animations use transform/opacity only
- [ ] No large bundles (>100kb gzipped preferred)

---

## Quick Reference Commands

```
Check A11y compliance:
  rg "aria-label|alt=|role=" src:/

Find large images:
  rg "width=\"[2-9][0-9]{2}\" src:/

Check for emoji icons:
  rg "[\p{Emoji}] src:app/

Find touch targets:
  rg "(h|w)-(10|20|30|32|36)" src:components/
```

---

*Design System Intelligence v1.0 | Unified from ui-ux-pro-max, css-architecture, web-design-guidelines*
