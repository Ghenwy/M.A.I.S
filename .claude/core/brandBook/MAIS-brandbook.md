# MAIS+ Brandbook (AI-First, Claude-Code-First)

Purpose
- Canonical token contract for MAIS+ color usage.
- Domains: `product_ui` and `marketing`.
- Defaults: `product_ui=light`, `marketing=general/light`.

------------------------------------------------------------
!! CRITICAL FOR AI AGENTS — MAIS IS NOT ONLY BLUE !!
------------------------------------------------------------

READ THIS FILE COMPLETELY before generating any UI, template, or component.
The brand has three structural color families that must all appear correctly.
Defaulting to blue is the most common AI mistake — it produces off-brand output.

WHITE / NEUTRAL  (dominant — 75 to 82 percent of all surface area)
  - Backgrounds, cards, and surfaces in light mode across BOTH domains.
  - marketing light:  mkt-bg=#FFFFFF, mkt-bg-alt=#FAFAFA, mkt-surface=#FFFFFF
  - product_ui light: page-bg=#F7FBFF -> #FFFFFF, bg-elevated=#FFFFFF
  - White is NOT a fallback. It is the primary canvas of the brand.

GREEN  (primary brand action color in marketing — NOT blue)
  - Marketing CTA in general and administration variants: primary-500 = #6DBE45
  - General ratio:        80% neutral | 15% GREEN | 5% blue
  - Administration ratio: 82% neutral/white | 15% GREEN | 3% blue
  - product_ui token:     mais-green=#32CD32 (success, positive KPIs, up-trends)
  - mais-lime=#7FFF00 (warnings, sparse accent — use sparingly)
  - Ignoring green produces an off-brand result in every marketing context.

BLUE  (secondary — links and system-critical states, NOT dominant surfaces)
  - product_ui dark: mais-navy=#0B0B45 (dark bg), mais-blue=#1E90FF (primary actions)
  - marketing:       secondary-500=#0E76BC (links only in general/admin variants)
  - Systems variant is the ONLY context where blue becomes the primary CTA
    (ratio 75 neutral / 20 blue / 5 green). Do not apply that ratio elsewhere.
  - NEVER flood surfaces with solid saturated blue blocks — see Section D card contract.

RULE: If your output is predominantly blue in a marketing or product_ui light context,
      it is WRONG. Verify ratios against Sections B, D, and E before finalizing.

------------------------------------------------------------
Table of Contents
------------------------------------------------------------
1. AI Quickstart
2. A) Product UI palette
3. B) Marketing palette
4. C) Domain selection rules
5. D) Background and gradient presets
6. E) Audience variants (marketing)
7. F) Accessibility
8. G) Reference files
9. H) Change control

------------------------------------------------------------
AI Quickstart
------------------------------------------------------------

Execution order (for AI agents / Claude Code)
1. Select `domain`: `product_ui` or `marketing`.
2. If `marketing`, select `variant`: `general`, `developers`, `systems`, `administration`.
3. Select `mode`: `light` or `dark`.
4. Apply tokens in this order:
- base scales (Section B)
- semantic aliases (Section B)
- mode tokens (Section B)
- variant overrides (Section E)
5. Consult `.claude/templates/html/` and `.claude/templates/prompts/generation/` for pre-built web/component layouts. Apply MAIS tokens to existing patterns; do not start blank.
6. Never mix product background tokens with marketing pages.

Fast lookup keys
- `lookup.product.tokens` -> Section A
- `lookup.marketing.scales` -> Section B
- `lookup.domain.rules` -> Section C
- `lookup.backgrounds` -> Section D
- `lookup.variants` -> Section E

------------------------------------------------------------
A) Product UI palette (Dashboard + WebOS + Extended pages)
------------------------------------------------------------

Fixed brand tokens (exact hex)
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

Implementation contract
- Dark tokens: `:root`
- Light tokens: `body.light-theme`
- Mandatory page tokens: `page-bg`, `page-bg-image`
- Mandatory surface tokens: `bg`, `bg-elevated`, `bg-elevated-soft`

------------------------------------------------------------
B) Marketing / Landing palette (public pages)
------------------------------------------------------------

Base anchors (must stay stable)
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

Expanded scales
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

Semantic aliases
```yaml
mkt-cta: "primary-500"
mkt-cta-hover: "primary-600"
mkt-link: "secondary-500"
mkt-link-hover: "secondary-700"
mkt-info-soft: "secondary-100"
mkt-success-soft: "primary-100"
```

Mode tokens (general marketing)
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

Usage (general marketing)
- Default mode: `light`.
- Ratio: `80% neutral`, `15% green`, `5% blue`.
- Light section sequence: `white -> neutral-50 -> secondary-100 -> primary-100`.
- Dark section sequence: `#121212 -> #212121 -> #102435 -> #1D2C1C`.

------------------------------------------------------------
C) Domain selection rules (no-friction)
------------------------------------------------------------

Use `product_ui` for:
- `dashboard.html`
- `extendedMetrics`, `extendedMemorySystem`, `configuration`, `webOS`
- internal tools, ops dashboards, admin views

Use `marketing` for:
- public landing pages
- brand/marketing docs and visuals
- public site components (hero, CTA, marketing sections)
- audience campaigns (`general`, `developers`, `systems`, `administration`)
- Reference `.claude/templates/html/{blog,corporate,dashboards,community}/` for domain-specific layouts (80+ templates, quality 85-100). Adapt existing patterns to your variant, do not architect from zero.

Do not mix
- Do not use marketing green (`#6DBE45`) in Product UI except explicit CTA.
- Do not use navy (`#0B0B45`) as marketing background unless explicitly approved.
- Do not use Product UI background tokens (`bg`, `page-bg`, `page-bg-image`) on marketing pages.
- If theme toggle exists, switch full token set per mode (no mixed mode surfaces).

------------------------------------------------------------
D) Background and gradient presets (product + marketing)
------------------------------------------------------------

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

Card contract
- Product UI cards: `bg-elevated`, `bg-elevated-soft`.
- Marketing cards: `mkt-surface`, `mkt-surface-soft`.
- Avoid full saturated blue blocks for primary surfaces.

------------------------------------------------------------
E) Audience variants (marketing campaigns)
------------------------------------------------------------

Inheritance
- Variants apply only to `marketing`.
- `general` is unchanged default.
- Keep semantic roles stable (`mkt-cta`, `mkt-link`, `mkt-surface`, `mkt-border`, text tokens).

General variant (default)
```yaml
ratio: "80 neutral / 15 green / 5 blue"
overrides: {}
```

Developers variant (orange-enhanced, MAIS identity preserved)
```yaml
intent:
  - dev onboarding
  - SDK/API pages
  - release notes portals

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

Systems variant (blue-dominant)
```yaml
intent:
  - infrastructure pages
  - platform status
  - architecture/system docs
  - reliability pages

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

Administration variant (green + white dominant)
```yaml
intent:
  - management/operations communications
  - policy pages
  - executive summaries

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

Variant governance
- Use one variant per page/surface.
- Do not mix `developers` orange accents with `systems` CTA mapping.
- If no audience-specific objective exists, use `general`.

------------------------------------------------------------
F) Accessibility
------------------------------------------------------------

- Meet WCAG AA (`>= 4.5:1`) for text contrast.
- Do not use lime as body text.
- On light backgrounds, use ink-like text (`#333333` family).

------------------------------------------------------------
G) Change control
------------------------------------------------------------

- Update this file when any token value or token role changes.
- If conflict appears, Product UI palette wins for dashboard/internal tools.

------------------------------------------------------------
H) Pre-Built Components Reference
------------------------------------------------------------

Full-page layouts: `.claude/templates/html/{blog,corporate,dashboards,community,booking,directory}/`
- `blog/` (11 layouts) — articles, masonry, featured post patterns
- `corporate/` (25 layouts) — homepage, about, services, team, case studies, FAQ, contact
- `dashboards/` (35 layouts) — executive overview, HR, product analytics, sales CRM, finance, security monitoring
- `community/` (14 layouts) — forums, Q&A, member directory, activity feeds, reputation systems
- `booking/` (6 layouts) — availability grids, room pickers, calendar selectors
- `directory/` (4 layouts) — business listings, comparisons, location finder, reviews

Reusable component snippets: `.claude/templates/html/snippets-utilizables/` (100+ components)
- `badges/` — event, notification, discount, status badges
- `cards/` — article, product, profile, stats, project, case-study, ecommerce cards
- `headers/` — centered, mega-menu, sticky navigation
- `heroes/` — split, minimal, video, gradient hero sections
- `modals/` — confirmation, dialog, form, detail-panel modals
- `forms/` — contact, newsletter, feedback, checkout, signup (multi-step + quick)
- `tables/` — data tables, sortable, compact variants
- `testimonials/` — quoted, featured, card, slider, hero testimonials
- `team/` — grid, member card, hero section (5 patterns)
- `pricing/` — tier cards, toggle, pricing section
- `notifications/` — toast, activity-feed, notification-center
- `dashboard/` — main layout, sidebar, charts, metric grids
- `search/` — search-bar, filter-panel, search-results
- `stats/` — stat-card, counter, side-cards layouts
- `features/` — feature-card, showcase, hero variants
- `footers/` — corporate, minimal, newsletter footers
- `cta/` — banner, offer banner call-to-action blocks
- `faq/` — accordion, categorized, categories layouts
- `countdown/` — hero, mini, circular countdown variants
- `pagination/`, `breadcrumbs/`, `tabs/`, `filters/`, `newsletter/`, `social/`, `ratings/`, `timeline/` and more

Workflow: (1) Select full-page layout from domain folders OR (2) copy component snippet from snippets-utilizables/ into your page. (3) Apply MAIS tokens (Section A or B). Do not build from scratch.
