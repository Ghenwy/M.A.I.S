# MAIS+ Brandbook (AI-First, Claude-Code-First)

---
## !! AI DEFAULT MODE -- READ THIS FIRST !!
---

```
DEFAULT MODE = LIGHT. Always. Unless explicitly instructed otherwise.

LIGHT palette:
  bg        = #FFFFFF / #F7FBFF / #FAFAFA
  text      = #212121
  CTA       = #6DBE45  (green -- PRIMARY action color)
  link      = #0E76BC  (blue -- links and states ONLY)
  border    = #E8E8E8
  surface   = #FFFFFF

DARK palette -- ONLY when user says "dark mode":
  bg        = #0B0B45 (mais-navy)   <- DARK MODE BG, NOT light
  elevated  = #15155C
  text      = #FFFFFF

SURFACE RATIOS (general/default variant):
  White / Neutral = 80%  <- dominant, always
  Green           = 15%  <- CTAs, accents, icons
  Blue            =  5%  <- links, borders, states only

WRONG: navy background + white text (that is dark mode -- do not use by default)
WRONG: blue as dominant surface color in any variant except "systems"
RIGHT: white canvas + green CTA + blue links
```

---

> **Machine-readable SOT**: `./tokens.json` -- This markdown is human documentation.
> To rebuild derived outputs: `node .claude/core/scripts/assets/build-tokens.js`

Canonical token contract for MAIS+ color usage.
Domains: `product_ui` | `marketing`. Defaults: `product_ui=light`, `marketing=general/light`.

## COLOR RATIO CHEAT CARD
---

Quick reference for color ratios per variant. Apply before selecting tokens.

| Variant | Neutral/White | Green | Blue | Extra |
|---|---|---|---|---|
| `general` | 80% | 15% | 5% | -- |
| `administration` | 82% | 15% | 3% | -- |
| `developers` | 60% | 10% | 20% | 10% orange (#F28C28) |
| `systems` | 75% | 5% | 20% | -- |

Rule: systems is the ONLY variant where blue reaches 20%. All others: green >= blue.

---
## COLOR HIERARCHY — read before generating any UI
---

The brand has three structural color families at fixed priority. Defaulting to blue is the most common AI mistake.

```
PRIORITY 1 — WHITE / NEUTRAL  (60-70% of all surface area)
  Canvas of the brand. NOT a fallback. Dominant in both domains, both modes.
  marketing light:  mkt-bg=#FFFFFF, mkt-bg-alt=#FAFAFA, mkt-surface=#FFFFFF
  product_ui light: page-bg=#F7FBFF -> #FFFFFF, bg-elevated=#FFFFFF

PRIORITY 2 — GREEN  (primary brand action color — NOT blue)
  Marketing CTA (general + admin): primary-500=#6DBE45
  product_ui: mais-green=#32CD32 (success, positive KPIs, up-trends)
  mais-lime=#7FFF00 (warnings, sparse accent — use sparingly)
  Ignoring green = off-brand in every marketing context.

PRIORITY 3 — BLUE  (secondary — links and system states, NOT dominant)
  product_ui dark: mais-navy=#0B0B45 (bg), mais-blue=#1E90FF (actions)
  marketing: secondary-500=#0E76BC (links only in general/admin)
  ONLY systems variant promotes blue to primary CTA.
  NEVER flood surfaces with saturated blue blocks.
```

Variant color ratios (scope-specific adaptations):
| Variant | Neutral | Green | Blue | Extra |
|---|---|---|---|---|
| `general` (default) | 80% | 15% | 5% | — |
| `administration` | 82% | 15% | 3% | — |
| `developers` | 60% | 10% | 20% | 10% orange (#F28C28 CTA + dark tones) |
| `systems` | 75% | 5% | 20% | — (only variant where blue is primary) |

RULE: If output is predominantly blue in marketing or product_ui light context, it is WRONG.

---
## Table of Contents
---
A) Product UI palette | B) Marketing palette | C) Domain selection | D) Background + gradient presets
E) Audience variants | F) Accessibility | G) Change control | H) Pre-built components
I) Typography contract | J) Shadow tokens | K) Spacing scale | L) MAIS+ Studio Brand Palette v2.0
M) Brand Identity Refresh Palette (ADR-003, 2026-03-12) -- PENDING ACTIVATION APPROVAL

---
## AI Quickstart
---

Execution order:
1. Select `domain`: `product_ui` or `marketing`
2. If `marketing`, select `variant`: `general` | `developers` | `systems` | `administration`
3. Select `mode`: `light` or `dark`
4. Apply tokens: base scales (B) -> semantic aliases (B) -> mode tokens (B) -> variant overrides (E)
5. Consult `.claude/templates/html/` and `.claude/templates/prompts/generation/` for pre-built layouts. Apply MAIS tokens to existing patterns; do not start blank.
6. Never mix product background tokens with marketing pages

Lookup: `product.tokens` -> A | `marketing.scales` -> B | `domain.rules` -> C | `backgrounds` -> D | `variants` -> E

---
## A) Product UI palette (Dashboard + WebOS + Extended)
---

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

Implementation: dark -> `:root` | light -> `body.light-theme`
Mandatory page tokens: `page-bg`, `page-bg-image`
Mandatory surface tokens: `bg`, `bg-elevated`, `bg-elevated-soft`

---
## B) Marketing palette (public pages)
---

Base anchors (stable):
```yaml
primary-100: "#E8F5E0"
primary-400: "#8FD066"
primary-500: "#6DBE45"
primary-700: "#4E9D2D"
secondary-100: "#E6F3FA"
secondary-400: "#3B95D9"
secondary-500: "#0E76BC"
secondary-700: "#085A8F"
```

Expanded scales:
```yaml
primary:
  50: "#F4FBEE"
  100: "#E8F5E0"
  200: "#D3EBC3"
  300: "#B7DFA1"
  400: "#8FD066"
  500: "#6DBE45"
  600: "#5DA539"
  700: "#4E9D2D"
  800: "#3E7D24"
  900: "#2D5D1A"

secondary:
  50: "#F1F8FE"
  100: "#E6F3FA"
  200: "#CCE7F6"
  300: "#9FD2EC"
  400: "#3B95D9"
  500: "#0E76BC"
  600: "#0B679F"
  700: "#085A8F"
  800: "#074A74"
  900: "#053A5B"

neutral:
  0: "#FFFFFF"
  50: "#FAFAFA"
  100: "#F5F5F5"
  200: "#E8E8E8"
  300: "#D6D6D6"
  400: "#BDBDBD"
  500: "#9E9E9E"
  600: "#757575"
  700: "#616161"
  800: "#424242"
  900: "#212121"
  950: "#121212"
```

Semantic aliases:
```yaml
mkt-cta: "primary-500"
mkt-cta-hover: "primary-600"
mkt-link: "secondary-500"
mkt-link-hover: "secondary-700"
mkt-info-soft: "secondary-100"
mkt-success-soft: "primary-100"
```

Mode tokens:
```yaml
light:
  mkt-bg: "#FFFFFF"
  mkt-bg-alt: "#FAFAFA"
  mkt-surface: "#FFFFFF"
  mkt-surface-soft: "#F5F5F5"
  mkt-border: "#E8E8E8"
  mkt-text-main: "#212121"
  mkt-text-soft: "#424242"
  mkt-text-mute: "#757575"
  mkt-cta: "#6DBE45"
  mkt-link: "#0E76BC"

dark:
  mkt-bg: "#121212"
  mkt-bg-alt: "#1B1B1B"
  mkt-surface: "#212121"
  mkt-surface-soft: "#2A2A2A"
  mkt-border: "#424242"
  mkt-text-main: "#FAFAFA"
  mkt-text-soft: "#E8E8E8"
  mkt-text-mute: "#BDBDBD"
  mkt-cta: "#8FD066"
  mkt-link: "#3B95D9"
```

Default: `light`. Ratio: 80% neutral / 15% green / 5% blue.
Light sequence: `white -> neutral-50 -> secondary-100 -> primary-100`
Dark sequence: `#121212 -> #212121 -> #102435 -> #1D2C1C`

---
## C) Domain selection
---

`product_ui`: dashboard, extendedMetrics, extendedMemorySystem, configuration, webOS, internal tools, ops dashboards, admin views.
`marketing`: public landings, brand docs, site components (hero/CTA/sections), audience campaigns (`general` | `developers` | `systems` | `administration`).
Reference `.claude/templates/html/{blog,corporate,dashboards,community}/` for domain layouts (80+, quality 85-100). Adapt; do not architect from zero.

Isolation rules:
- No marketing green (`#6DBE45`) in product_ui except explicit CTA
- No navy (`#0B0B45`) as marketing background unless approved
- No product_ui bg tokens (`bg`, `page-bg`, `page-bg-image`) on marketing pages
- Theme toggle: switch full token set per mode (no mixed surfaces)

---
## D) Background + gradient presets
---

```yaml
product_ui:
  dark:
    base: ["#0A0D1A", "#0B0B45", "#070810"]
    halos: ["rgba(135, 206, 235, 0.18)", "rgba(0, 191, 255, 0.12)"]
    surfaces:
      bg-elevated: "#15155C"
      bg-elevated-soft: "#1B1B6B"
  light:
    base: ["#F7FBFF", "#FFFFFF"]
    halos: ["rgba(135, 206, 235, 0.28)", "rgba(0, 191, 255, 0.16)"]
    surfaces:
      bg-elevated: "#FFFFFF"
      bg-elevated-soft: "#E6F3FA"

marketing:
  light:
    base: ["#FFFFFF", "#FAFAFA"]
    washes: ["#E6F3FA", "#E8F5E0"]
    surface: "#FFFFFF"
    border: "#E8E8E8"
  dark:
    base: ["#121212", "#212121"]
    washes: ["rgba(59, 149, 217, 0.18)", "rgba(109, 190, 69, 0.16)"]
    surface: "#212121"
    border: "#424242"
```

Card contract: product_ui -> `bg-elevated` / `bg-elevated-soft` | marketing -> `mkt-surface` / `mkt-surface-soft`.
NEVER use saturated blue blocks as primary card surfaces.

### page-bg-image Usage Guide

The `page-bg-image` token is optional. When present, it MUST NOT compromise text contrast.

| Context | Value | Notes |
|---|---|---|
| No image (default) | `none` | Solid `page-bg` color only. Always safe. |
| light + subtle texture | `url('/assets/texture-light.svg')` | Opacity <= 0.06. Verify contrast on overlaid text. |
| dark + particles | `url('/assets/particles-dark.svg')` | Opacity <= 0.12. Use `bg-elevated` surface over it. |
| WebOS runtime | dynamic (system wallpaper) | Shell sets `--page-bg-image` via JS. Always define fallback. |

Rules:
- ALWAYS define `page-bg` fallback color (never rely on image alone).
- NEVER apply `page-bg-image` without verifying WCAG AA contrast (4.5:1) on text above it.
- NEVER use photography or high-detail images as `page-bg-image` (use as hero section only).
- marketing pages: use `mkt-bg` + gradient washes from Section D; `page-bg-image` is product_ui only.

---
## E) Audience variants (marketing only)
---

Inheritance: variants apply to `marketing` only. `general` = unchanged default. Semantic roles (`mkt-cta`, `mkt-link`, `mkt-surface`, `mkt-border`, text tokens) stay stable across all variants.

**General** (default):
```yaml
ratio: "80 neutral / 15 green / 5 blue"
overrides: {}
```

**Developers** (orange-enhanced, dark tones — dev onboarding, SDK/API, release notes):
```yaml
orange:
  50: "#FFF4E8"
  100: "#FEE7CF"
  300: "#F7B267"
  400: "#F59E42"
  500: "#F28C28"
  600: "#D97706"
  700: "#B45309"

light:
  mkt-cta: "#F28C28"
  mkt-cta-hover: "#D97706"
  mkt-link: "#0E76BC"
  mkt-link-hover: "#085A8F"
  accent-wash: "rgba(242, 140, 40, 0.14)"

dark:
  mkt-cta: "#F59E42"
  mkt-cta-hover: "#F28C28"
  mkt-link: "#3B95D9"
  mkt-link-hover: "#0E76BC"
  accent-wash: "rgba(242, 140, 40, 0.20)"

ratio: "70 neutral / 10 green / 10 blue / 10 orange"
```

**Systems** (blue-dominant — infra, platform status, architecture, reliability):
```yaml
light:
  mkt-cta: "#0E76BC"
  mkt-cta-hover: "#0B679F"
  mkt-link: "#085A8F"
  mkt-link-hover: "#074A74"
  mkt-surface-soft: "#E6F3FA"

dark:
  mkt-cta: "#3B95D9"
  mkt-cta-hover: "#0E76BC"
  mkt-link: "#9FD2EC"
  mkt-link-hover: "#3B95D9"
  mkt-surface-soft: "#102435"

ratio: "75 neutral / 20 blue / 5 green"
```

**Administration** (green+white dominant — management, policy, executive):
```yaml
light:
  mkt-bg: "#FFFFFF"
  mkt-bg-alt: "#F4FBEE"
  mkt-surface: "#FFFFFF"
  mkt-surface-soft: "#E8F5E0"
  mkt-border: "#D3EBC3"
  mkt-cta: "#6DBE45"
  mkt-cta-hover: "#5DA539"
  mkt-link: "#0B679F"

dark:
  mkt-bg: "#121A12"
  mkt-bg-alt: "#1D2C1C"
  mkt-surface: "#212F20"
  mkt-surface-soft: "#2A3D29"
  mkt-border: "#3E7D24"
  mkt-cta: "#8FD066"
  mkt-link: "#3B95D9"

ratio: "82 neutral/white / 15 green / 3 blue"
```

### Variant Selection Decision Tree

```
START: What is the page purpose?
  |
  +-- Internal tool / Dashboard / WebOS / Admin view?
  |     -> Use: product_ui (NOT marketing)
  |     -> Stop. Do NOT read further.
  |
  +-- Public-facing / Marketing / Brand page?
        |
        +-- Who is the primary audience?
              |
              +-- General public / Default / Mixed?
              |     -> variant: general (default)
              |     -> ratio: 80 neutral / 15 green / 5 blue
              |
              +-- Developers / SDK / API docs / Release notes?
              |     -> variant: developers
              |     -> ratio: 60 neutral / 10 green / 20 blue / 10 orange
              |
              +-- Infra / Platform / Architecture / Reliability?
              |     -> variant: systems
              |     -> ratio: 75 neutral / 5 green / 20 blue
              |
              +-- Management / Policy / Executive / Admin?
                    -> variant: administration
                    -> ratio: 82 neutral / 15 green / 3 blue
```

Common errors:
- Using product_ui tokens (mais-navy, mais-blue) on marketing pages: FORBIDDEN. They share no token space.
- Mixing two variants on one page (e.g., developers orange + systems blue): FORBIDDEN.
- Defaulting to blue without checking: systems is the ONLY variant where blue is primary.
- Using general variant for a developer-focused page: suboptimal, not incorrect, but review rationale.

Governance: one variant per page. No mixing `developers` orange with `systems` CTA. Default to `general` without audience-specific objective.

---
## F) Accessibility
---

WCAG AA (`>= 4.5:1`) for text contrast. No lime as body text. Light backgrounds: ink text (`#333333`+).

---
## G) Change control
---

Update this file on any token value or role change. Conflict resolution: product_ui palette wins for dashboard/internal tools.

---
## H) Pre-built components
---

Full-page layouts: `.claude/templates/html/{blog,corporate,dashboards,community,booking,directory}/`
- `blog/` (11) articles, masonry, featured | `corporate/` (25) homepage, about, services, team, FAQ, contact
- `dashboards/` (35) executive, HR, product, sales, finance, security | `community/` (14) forums, Q&A, feeds
- `booking/` (6) availability, room pickers, calendar | `directory/` (4) listings, comparisons, reviews

Component snippets: `.claude/templates/html/snippets-utilizables/` (100+)
- `badges/` event, notification, discount, status | `cards/` article, product, profile, stats, project, ecommerce
- `headers/` centered, mega-menu, sticky | `heroes/` split, minimal, video, gradient
- `modals/` confirmation, dialog, form, detail-panel | `forms/` contact, newsletter, feedback, checkout, signup
- `tables/` data, sortable, compact | `testimonials/` quoted, featured, card, slider, hero
- `team/` grid, card, hero (5) | `pricing/` tier, toggle, section | `notifications/` toast, feed, center
- `dashboard/` layout, sidebar, charts, metrics | `search/` bar, filter, results | `stats/` card, counter, side
- `features/` card, showcase, hero | `footers/` corporate, minimal, newsletter | `cta/` banner, offer
- `faq/` accordion, categorized | `countdown/` hero, mini, circular
- `pagination/`, `breadcrumbs/`, `tabs/`, `filters/`, `social/`, `ratings/`, `timeline/` and more

Prompt templates (93): `.claude/templates/prompts/generation/` — basic / advanced / ultra tiers.

Workflow: (1) Select layout from domain folder OR copy snippet from `snippets-utilizables/`. (2) Apply MAIS tokens (A or B). Do not build from scratch.

---
## I) Typography Contract
---

### Approved Typefaces (MAIS+ canonical)

| Role | Font | Weight | Usage |
|---|---|---|---|
| Display / Headings | Clash Display | 600-700 | Hero, section titles, dashboard headers |
| Body / UI | Satoshi | 400-500 | Body text, labels, navigation, cards |
| Editorial / Accent | Cormorant Garamond | 400-500 | Pull quotes, editorial, marketing hero copy |
| Utility / Small | DM Sans | 400-500 | Captions, badges, metadata, micro-copy |

### FORBIDDEN Fonts (brand violation -- never use)

```
FORBIDDEN: Inter
FORBIDDEN: Roboto
FORBIDDEN: Arial
FORBIDDEN: system-ui stacks (sans-serif, -apple-system, BlinkMacSystemFont)
FORBIDDEN: Helvetica Neue (unless within a system-ui stack already in use -- do not introduce)
```

**Rationale**: Inter, Roboto, and Arial are generic and dilute brand identity. Any PR introducing these fonts must be rejected.

**SVG rule**: Convert text to paths OR embed @font-face with approved fonts. Never render SVG text with system fonts.

**Verification**: `grep -r "font-family.*Inter\|font-family.*Roboto\|font-family.*Arial" .claude/templates/` should return zero results.

---
## J) Shadow Tokens
---

Six canonical shadow tokens. Base color: mais-navy (#0B0B45) -- NOT black (#000000).

| Token | Value | Use |
|---|---|---|
| `shadow-sm` | `0 1px 2px rgba(11,11,69,0.08)` | Subtle cards, input borders |
| `shadow-md` | `0 4px 6px rgba(11,11,69,0.10), 0 2px 4px rgba(11,11,69,0.06)` | Cards, dropdowns |
| `shadow-lg` | `0 10px 15px rgba(11,11,69,0.10), 0 4px 6px rgba(11,11,69,0.05)` | Modals, panels |
| `shadow-xl` | `0 20px 25px rgba(11,11,69,0.10), 0 10px 10px rgba(11,11,69,0.04)` | Drawers, overlays |
| `shadow-focus` | `0 0 0 3px rgba(30,144,255,0.40)` | Focus ring (mais-blue base) |
| `shadow-success` | `0 0 0 3px rgba(50,205,50,0.35)` | Success state ring (mais-green base) |

CSS variables:
```css
--mais-shadow-sm: 0 1px 2px rgba(11,11,69,0.08);
--mais-shadow-md: 0 4px 6px rgba(11,11,69,0.10), 0 2px 4px rgba(11,11,69,0.06);
--mais-shadow-lg: 0 10px 15px rgba(11,11,69,0.10), 0 4px 6px rgba(11,11,69,0.05);
--mais-shadow-xl: 0 20px 25px rgba(11,11,69,0.10), 0 10px 10px rgba(11,11,69,0.04);
--mais-shadow-focus: 0 0 0 3px rgba(30,144,255,0.40);
--mais-shadow-success: 0 0 0 3px rgba(50,205,50,0.35);
```

---
## K) Spacing Scale
---

4px grid. 13 canonical tokens. Never use arbitrary values outside this scale.

| Token | rem | px | Use |
|---|---|---|---|
| `space-1` | 0.25rem | 4px | Icon gap, micro padding |
| `space-2` | 0.5rem | 8px | Tight padding, badge gap |
| `space-3` | 0.75rem | 12px | Input padding, tight cards |
| `space-4` | 1rem | 16px | Standard padding (default) |
| `space-5` | 1.25rem | 20px | Section dividers |
| `space-6` | 1.5rem | 24px | Card padding |
| `space-8` | 2rem | 32px | Section gap |
| `space-10` | 2.5rem | 40px | Component spacing |
| `space-12` | 3rem | 48px | Large section gap |
| `space-16` | 4rem | 64px | Page section padding |
| `space-20` | 5rem | 80px | Hero padding |
| `space-24` | 6rem | 96px | Major section break |
| `space-32` | 8rem | 128px | Full-page hero top |

CSS variables:
```css
--mais-space-1: 0.25rem; --mais-space-2: 0.5rem; --mais-space-3: 0.75rem;
--mais-space-4: 1rem; --mais-space-5: 1.25rem; --mais-space-6: 1.5rem;
--mais-space-8: 2rem; --mais-space-10: 2.5rem; --mais-space-12: 3rem;
--mais-space-16: 4rem; --mais-space-20: 5rem; --mais-space-24: 6rem; --mais-space-32: 8rem;
```

---
## L) MAIS+ Studio Brand Palette v2.0
---

Extended brand palette for product UI refresh. Namespace: `--mais-studio-*`. Backward-compatible
with existing `--mais-*` tokens. Domain: `product_ui` only. Not for `marketing` pages.

### Rationale (ADR-002)

Three new color families added to support design-team palette refresh:
- Emerald: replaces raw green as primary CTA for softer, more modern look
- Indigo: new secondary accent replacing pure navy in UI action contexts
- Warm Slate: neutral scale with slight warmth for layered dashboard surfaces

All values WCAG 2.1 AA verified against token system surfaces.

### L1) Emerald Scale (primary CTA, product_ui)

| Token | Hex | Contrast on dark | Contrast on light | Use |
|---|---|---|---|---|
| `--mais-studio-emerald-400` | `#34D399` | 8.9:1 | 3.1:1 | Large text on dark bg only |
| `--mais-studio-emerald-500` | `#10B981` | 5.8:1 | 4.6:1 | Primary CTA buttons, interactive states |
| `--mais-studio-emerald-600` | `#059669` | 4.8:1 | 5.6:1 | Hover state, borders on light |
| `--mais-studio-emerald-700` | `#047857` | 3.5:1 | 7.8:1 | Text on light surfaces (body) |

```css
--mais-studio-emerald-400: #34D399;
--mais-studio-emerald-500: #10B981;
--mais-studio-emerald-600: #059669;
--mais-studio-emerald-700: #047857;
```

Usage rules:
- CTA buttons: `--mais-studio-emerald-500` (background) + white text (contrast 4.6:1 PASS)
- CTA hover: `--mais-studio-emerald-600` + white text (contrast 5.6:1 PASS)
- Text on dark: `--mais-studio-emerald-400` preferred (8.9:1), 500 acceptable (5.8:1)
- NEVER use 400 as text on light (fails 4.5:1)

### L2) Indigo Scale (secondary accent, product_ui)

| Token | Hex | Contrast on dark | Contrast on light | Use |
|---|---|---|---|---|
| `--mais-studio-indigo-400` | `#818CF8` | 5.2:1 | 3.9:1 | Accent UI on dark only |
| `--mais-studio-indigo-500` | `#6366F1` | 4.5:1 | 5.1:1 | Secondary action states |
| `--mais-studio-indigo-600` | `#4F46E5` | 3.4:1 | 6.9:1 | Borders, dividers on light |
| `--mais-studio-indigo-900` | `#312E81` | 1.5:1 (bg use) | 14.2:1 | Dark background layer |

```css
--mais-studio-indigo-400: #818CF8;
--mais-studio-indigo-500: #6366F1;
--mais-studio-indigo-600: #4F46E5;
--mais-studio-indigo-900: #312E81;
```

Usage rules:
- Secondary buttons on dark: `--mais-studio-indigo-400` + dark text (5.2:1 PASS)
- Secondary buttons on light: `--mais-studio-indigo-600` + white text (6.9:1 PASS)
- NEVER use indigo-900 as text (too dark on dark surfaces, insufficient contrast)
- indigo-900 is background-only for deep dark UI layers

### L3) Warm Slate Neutral Scale (surfaces, product_ui)

| Token | Hex | Use |
|---|---|---|
| `--mais-studio-slate-50` | `#F8FAFC` | Light mode page background |
| `--mais-studio-slate-100` | `#F1F5F9` | Light mode card surface |
| `--mais-studio-slate-200` | `#E2E8F0` | Light mode border, divider |
| `--mais-studio-slate-300` | `#CBD5E1` | Light mode subtle border |
| `--mais-studio-slate-400` | `#94A3B8` | Muted text (large only, 3.1:1 on white) |
| `--mais-studio-slate-500` | `#64748B` | Secondary text on light (4.6:1 on white, PASS) |
| `--mais-studio-slate-600` | `#475569` | Body text on light (6.5:1 on white, PASS) |
| `--mais-studio-slate-700` | `#334155` | Primary text on light (9.4:1 on white, PASS) |
| `--mais-studio-slate-800` | `#1E293B` | Strong text, headings on light |
| `--mais-studio-slate-900` | `#0F172A` | Max contrast text on light (19:1) |

```css
--mais-studio-slate-50:  #F8FAFC;
--mais-studio-slate-100: #F1F5F9;
--mais-studio-slate-200: #E2E8F0;
--mais-studio-slate-300: #CBD5E1;
--mais-studio-slate-400: #94A3B8;
--mais-studio-slate-500: #64748B;
--mais-studio-slate-600: #475569;
--mais-studio-slate-700: #334155;
--mais-studio-slate-800: #1E293B;
--mais-studio-slate-900: #0F172A;
```

Usage rules:
- Body text on light: slate-600 minimum (6.5:1), slate-700 preferred
- NEVER use slate-400 or below as body text on white (fails 4.5:1)
- slate-400 acceptable for large text (>=18pt) only (3.1:1 >= 3:1 large text threshold)
- Dark mode neutral surfaces: use existing `--os-*` token system, not studio slate

### L4) Token Implementation in tokens.css (Section 10)

Added to `webos/src/tokens/tokens.css` Section 10. Available immediately via CSS custom properties.
No Tailwind config change required (product_ui uses direct CSS vars, not Tailwind classes).

### L5) Migration Guide

Existing components: NO migration required. All `--mais-*` and `--os-*` tokens unchanged.
New components: prefer studio tokens for modern look. Mix allowed within product_ui domain.
Marketing pages: studio tokens FORBIDDEN. Use Section B (marketing palette) only.

### L6) WCAG Amber Text Fix (OS Token)

New OS-level token added to tokens.css to resolve WCAG failure on `--mais-amber` (#FFCC44):

| Token | Hex | Contrast on dark bg (#0A0D1A) | Use |
|---|---|---|---|
| `--os-warning-text` | `#FBC25A` | 7.4:1 (PASS AA + AAA) | Warning text on dark surfaces |
| `--os-warning-text-light` | `#B86A00` | 5.1:1 on white (PASS AA) | Warning text on light surfaces |

Rule: NEVER use `--mais-amber` (#FFCC44) as text color on light surfaces (ratio 1.49:1, FAIL).
Use `--mais-amber` only for: dot indicators, decorative accents, icon fills.
Use `--os-warning-text` for all warning text content.

---
## M) MAIS+ Brand Identity Refresh Palette (ADR-003, 2026-03-12)
---

Status: TOKENS DEFINED. Pending mais_styles_master activation approval before rollout.
Namespace: `--brand-*`. Activation gate: `[data-brand="refresh"]` attribute on `:root`.
Domain: `product_ui` + `marketing` (both). All tokens backward-compatible.
Implementation: `webos/src/tokens/tokens.css` Section 11.

### Rationale (ADR-003)

Design team brand identity update replacing the current navy/blue/green palette with
a Cobalt/Sage/Obsidian triad. Core motivations:
- Cobalt (#3B82F6) is more readable than dodger-blue (#1E90FF) in UI contexts
- Sage green (#22C55E) is more cohesive than bright lime (#32CD32) at smaller sizes
- Obsidian neutrals carry slight warmth vs pure gray, improving perceived quality
- All replacements maintain or improve WCAG 2.1 AA ratios vs current palette

### M1) Core Families

| Family | Role | Light Primary | Dark Primary |
|---|---|---|---|
| Cobalt | Primary action (replaces mais-blue) | `#3B82F6` (cobalt-500) | `#60A5FA` (cobalt-400) |
| Sage | Success/positive (replaces mais-green) | `#22C55E` (sage-500) | `#4ADE80` (sage-400) |
| Obsidian | Neutral/surface (replaces mais-ink/gray) | `#374151` (obsidian-700) | white 94% |
| Amber | Warning (replaces mais-amber) | `#D97706` text | `#FBBF24` icon |
| Rose | Error (replaces mais-error) | `#E11D48` (rose-600) | `#FB7185` (rose-400) |

### M2) WCAG Contrast Verification

All semantic text tokens verified against their paired background surfaces:

| Token | Hex | Background | Ratio | WCAG |
|---|---|---|---|---|
| `--brand-text` | `#111827` (obsidian-900) | white | 19.6:1 | AAA |
| `--brand-text-secondary` | `#374151` (obsidian-700) | white | 10.2:1 | AAA |
| `--brand-text-muted` | `#6B7280` (obsidian-500) | white | 4.6:1 | AA large |
| `--brand-text-link` | `#1D4ED8` (cobalt-700) | white | 5.9:1 | AA |
| `--brand-success-text` | `#15803D` (sage-700) | white | 6.3:1 | AA |
| `--brand-warning-text` | `#B45309` (amber-700) | white | 7.3:1 | AA |
| `--brand-error-text` | `#BE123C` (rose-700) | white | 8.2:1 | AA |
| `--brand-primary` btn | white on `#3B82F6` | cobalt-500 | 4.7:1 | AA |
| `--brand-text` dark | white 94% on `#172554` | cobalt-950 | 14.3:1 | AAA |
| `--brand-text-link` dark | `#93C5FD` on `#172554` | cobalt-950 | 7.2:1 | AAA |
| `--brand-success-text` dark | `#4ADE80` on `#172554` | cobalt-950 | 7.3:1 | AAA |
| `--brand-error-text` dark | `#FB7185` on `#172554` | cobalt-950 | 4.6:1 | AA |

### M3) Semantic Token Map

```css
/* Light mode semantic (active by default when [data-brand="refresh"] present) */
--brand-primary:        #3B82F6;   /* cobalt-500 -- CTA background */
--brand-primary-hover:  #2563EB;   /* cobalt-600 */
--brand-success:        #22C55E;   /* sage-500 */
--brand-success-text:   #15803D;   /* sage-700, AA 6.3:1 */
--brand-warning:        #F59E0B;   /* amber-500, icon only */
--brand-warning-text:   #B45309;   /* amber-700, AA 7.3:1 */
--brand-error:          #E11D48;   /* rose-600, AA 5.4:1 */
--brand-error-text:     #BE123C;   /* rose-700, AA 8.2:1 */
--brand-text:           #111827;   /* obsidian-900, AA 19.6:1 */
--brand-text-link:      #1D4ED8;   /* cobalt-700, AA 5.9:1 */
--brand-bg:             #F9FAFB;   /* obsidian-50 page bg */
--brand-surface:        #FFFFFF;   /* white card */
--brand-border:         #E5E7EB;   /* obsidian-200 */
```

### M4) Activation Protocol

DO NOT activate without mais_styles_master written approval.
Activation steps (after approval):
1. Set attribute: `document.documentElement.setAttribute('data-brand', 'refresh')`
2. OR in CSS: `:root { /* ... */ }` override block per component
3. Remove from staging after visual QA confirms WCAG pass in both modes
4. Update `--mais-*` canonical tokens to new values (requires second ADR)

### M5) Migration Notes

- NO existing components require changes. `--brand-*` tokens do not override `--os-*` or `--mais-*`.
- New components SHOULD prefer `--brand-*` if targeting the refresh aesthetic.
- Marketing pages: `--brand-cobalt-*` and `--brand-sage-*` may be used in `marketing` domain.
- NEVER use `--brand-obsidian-400` or below as body text on white (obsidian-400 = 3.0:1, fails).
- NEVER use `--brand-text-muted` (obsidian-500, 4.6:1) for normal-weight text below 18pt.
