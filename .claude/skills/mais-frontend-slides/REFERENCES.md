# Frontend Slides - Brandbook References (MAIS+ Strict)

This reference is the canonical palette contract for slide generation.
Source of truth: `../../core/brandBook/MAIS-brandbook.md`

## Mandatory Execution Order

1. Select `domain`: `product_ui` or `marketing`.
2. If `marketing`, select `variant`: `general`, `developers`, `systems`, or `administration`.
3. Select `mode`: `light` or `dark`.
4. Apply token sets in this order: base scales -> semantic aliases -> mode tokens -> variant overrides.
5. Never mix Product UI background tokens with Marketing surface tokens on the same slide.

## Core Token Packs

### Product UI (internal decks)

- `mais-navy` `#0B0B45`
- `mais-blue` `#1E90FF`
- `mais-cyan` `#00BFFF`
- `mais-sky` `#87CEEB`
- `mais-green` `#32CD32`
- `mais-lime` `#7FFF00`
- `mais-ink` `#333333`
- `mais-white` `#FFFFFF`

### Marketing (public decks)

- CTA: `mkt-cta` (`#6DBE45` light, `#8FD066` dark)
- Link: `mkt-link` (`#0E76BC` light, `#3B95D9` dark)
- Surfaces light: `#FFFFFF`, `#FAFAFA`, `#F5F5F5`, `#E8E8E8`
- Surfaces dark: `#121212`, `#1B1B1B`, `#212121`, `#2A2A2A`
- Text light: `#212121`, `#424242`, `#757575`
- Text dark: `#FAFAFA`, `#E8E8E8`, `#BDBDBD`

## 12 Presets Mapped To Brandbook

| # | Preset | Domain | Variant | Default Mode | Token Intent |
|---|---|---|---|---|---|
| 1 | Bold Signal | `product_ui` | n/a | dark | high contrast + blue CTA |
| 2 | Electric Studio | `marketing` | `systems` | light | blue-dominant public deck |
| 3 | Creative Voltage | `marketing` | `developers` | light | orange CTA + blue links |
| 4 | Dark Botanical | `marketing` | `general` | dark | neutral dark + soft accents |
| 5 | Notebook Tabs | `marketing` | `administration` | light | white/green policy style |
| 6 | Pastel Geometry | `marketing` | `general` | light | neutral-first with soft tints |
| 7 | Split Pastel | `marketing` | `developers` | light | warm CTA split layout |
| 8 | Neon Cyber | `marketing` | `systems` | dark | blue-cyan technical tone |
| 9 | Terminal Green | `product_ui` | n/a | dark | navy + green developer mode |
| 10 | Swiss Modern | `marketing` | `general` | light | neutral typography-first |
| 11 | Paper & Ink | `marketing` | `general` | light | editorial neutral hierarchy |
| 12 | MAIS+ Edition | brief-driven | brief-driven | brief-driven | select domain by audience |

## Preset Token Recipes

### 1) Bold Signal (`product_ui`, dark)

```css
:root {
  --slide-bg: #0B0B45;
  --slide-bg-alt: #15155C;
  --slide-accent: #1E90FF;
  --slide-accent-soft: #87CEEB;
  --slide-text: #FFFFFF;
}
```

### 2) Electric Studio (`marketing`, `systems`, light)

```css
:root {
  --slide-bg: #FFFFFF;
  --slide-bg-alt: #E6F3FA;
  --slide-accent: #0E76BC;
  --slide-accent-strong: #085A8F;
  --slide-text: #212121;
}
```

### 3) Creative Voltage (`marketing`, `developers`, light)

```css
:root {
  --slide-bg: #FFFFFF;
  --slide-bg-alt: #FFF4E8;
  --slide-accent: #F28C28;
  --slide-accent-hover: #D97706;
  --slide-link: #0E76BC;
}
```

### 4) Dark Botanical (`marketing`, `general`, dark)

```css
:root {
  --slide-bg: #121212;
  --slide-surface: #212121;
  --slide-border: #424242;
  --slide-text: #FAFAFA;
  --slide-muted: #BDBDBD;
}
```

### 5) Notebook Tabs (`marketing`, `administration`, light)

```css
:root {
  --slide-bg: #FFFFFF;
  --slide-bg-alt: #F4FBEE;
  --slide-surface: #E8F5E0;
  --slide-accent: #6DBE45;
  --slide-link: #0B679F;
}
```

### 6) Pastel Geometry (`marketing`, `general`, light)

```css
:root {
  --slide-bg: #FAFAFA;
  --slide-surface: #FFFFFF;
  --slide-info-soft: #E6F3FA;
  --slide-success-soft: #E8F5E0;
  --slide-text: #212121;
}
```

### 7) Split Pastel (`marketing`, `developers`, light)

```css
:root {
  --slide-left: #FEE7CF;
  --slide-right: #E6F3FA;
  --slide-cta: #F28C28;
  --slide-link: #0E76BC;
  --slide-text: #212121;
}
```

### 8) Neon Cyber (`marketing`, `systems`, dark)

```css
:root {
  --slide-bg: #121212;
  --slide-surface: #102435;
  --slide-accent: #3B95D9;
  --slide-accent-soft: #9FD2EC;
  --slide-text: #FAFAFA;
}
```

### 9) Terminal Green (`product_ui`, dark)

```css
:root {
  --slide-bg: #0B0B45;
  --slide-bg-alt: #1B1B6B;
  --slide-accent: #32CD32;
  --slide-warning: #7FFF00;
  --slide-text: #FFFFFF;
}
```

### 10) Swiss Modern (`marketing`, `general`, light)

```css
:root {
  --slide-bg: #FFFFFF;
  --slide-bg-alt: #FAFAFA;
  --slide-border: #E8E8E8;
  --slide-text: #212121;
  --slide-link: #0E76BC;
}
```

### 11) Paper & Ink (`marketing`, `general`, light)

```css
:root {
  --slide-bg: #FFFFFF;
  --slide-surface: #F5F5F5;
  --slide-text: #212121;
  --slide-text-soft: #424242;
  --slide-accent: #6DBE45;
}
```

### 12) MAIS+ Edition (brief-driven)

- Internal technical audience: use `product_ui`.
- External communication: use `marketing`.
- Developers campaign: use `marketing/developers`.
- Platform and architecture narratives: use `marketing/systems`.
- Executive or policy narrative: use `marketing/administration`.

## Forbidden Patterns

- Do not use non-brand color systems as primary palette.
- Do not mix `product_ui` backgrounds with `marketing` surfaces on one slide.
- Do not keep a mixed light/dark surface stack; switch the complete mode token set.
- Do not use lime (`#7FFF00`) for long body text.

## Viewport And Density Limits

- Title slide: 1 heading + 1 subtitle.
- Content slide: 1 heading + 4-6 bullets OR 2 short paragraphs.
- Feature grid: 6 cards max.
- Code slide: 8-10 lines max.
- Overflow policy: split slides, never vertical scroll.

## Testing Matrix

- Desktop: `1920x1080`, `1440x900`, `1280x720`
- Tablet: `1024x768`, `768x1024`
- Mobile: `375x667`, `414x896`
- Landscape phone: `667x375`, `896x414`
