# MAIS+ Brandbook (AI-First, Claude-Code-First)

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
