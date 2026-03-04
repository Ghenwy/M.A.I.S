---
name: mais-frontend-slides
description: "HTML presentation skill for viewport-perfect, animation-rich decks with MAIS+ branding. Use when creating new slide decks, converting PPTX, or enhancing existing presentations without external dependencies. Typical cases: create a 10-slide product pitch, convert this PowerPoint into responsive HTML. Use by invoking the skill, selecting mode (new, conversion, enhancement), then applying preset and density rules from REFERENCES.md. Capabilities include domain-aware token usage (product_ui/marketing), keyboard-touch navigation, motion timing guidance, and overflow-safe slide splitting."
---

# Frontend Slides - MAIS+ Edition

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | Mode (new/conversion/enhancement), content spec, preset selection, domain |
| **Outputs** | HTML presentation file, assets folder, viewport-fitted slides |
| **Quality Gates** | Viewport fitting (100dvh), content density limits, keyboard/touch navigation |
| **Error Codes** | SLIDES-001 (viewport overflow -- content exceeds slide bounds), SLIDES-002 (asset not found -- image/font path invalid), SLIDES-003 (brand violation -- non-MAIS+ token detected) |
| **Error Reference** | `.claude/templates/errors/errors.md` |

## CALIDAD
Viewport fitting CRITICAL, content density limits, responsive clamp() typography, keyboard/touch navigation, accessibility.

---

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain` first: `product_ui` for internal decks, `marketing` for external/public decks.
2. If domain is `marketing`, select one variant: `general`, `developers`, `systems`, or `administration`.
3. Select `mode` (`light` or `dark`) before choosing preset colors.
4. Apply only token values and semantic mappings from `../../core/brandBook/MAIS-brandbook.md`.
5. Never mix Product UI background tokens with Marketing surface tokens in one slide.
6. Keep one domain/variant per deck unless the user explicitly requests a sectioned split.

---

## Phase Structure

```
frontend-slides/
├── Phase 0: Mode Detection
├── Phase 1: Style Discovery (12 MAIS+ Presets)
├── Phase 2: Generation (Viewport Fitting)
├── Phase 3: PPT Conversion
└── REFERENCES.md (Complete Presets + Troubleshooting)
```

---

## Phase 0: Mode Detection

**Mode A: New Presentation** → Phase 1 (Style Discovery)

**Mode B: PPT Conversion** → Phase 3 (PPT Extraction)

**Mode C: Enhancement** → Read existing, enhance

---

## Phase 1: Style Discovery

### The 12 MAIS+ Adapted Presets

| # | Preset | Vibe | MAIS+ Primary | Best For |
|---|----------|-------|---------------|----------|
| 1 | Bold Signal | Confident, high-impact | mais-blue | Pitches |
| 2 | Electric Studio | Clean, professional | mais-cyan | Agencies |
| 3 | Creative Voltage | Energetic, retro-modern | mais-lime | Startups |
| 4 | Dark Botanical | Elegant, sophisticated | mais-navy | Premium brands |
| 5 | Notebook Tabs | Editorial, organized | mais-ink | Reports |
| 6 | Pastel Geometry | Friendly, approachable | mais-sky | Product overviews |
| 7 | Split Pastel | Playful, modern | mais-lime | Creative agencies |
| 8 | Neon Cyber | Futuristic, techy | mais-cyan | Tech startups |
| 9 | Terminal Green | Developer-focused | mais-green | Dev tools |
| 10 | Swiss Modern | Minimal, precise | mais-white | Corporate |
| 11 | Paper & Ink | Literary, thoughtful | mais-ink | Storytelling |
| 12 | MAIS+ Edition | Production framework | mais-blue+green | MAIS+ projects |

**Quick Selection:** User can pick preset by name or request guided discovery with 3 preview HTML files.

---

## Phase 2: Generation (Viewport Fitting)

### CRITICAL: Viewport Architecture

**The Golden Rule: Each slide = exactly one viewport height (100vh/100dvh)**

```
┌─────────────────────────────────────────────┐
│           ONE SLIDE = ONE VIEWPORT          │
│         Content overflows? → SPLIT SLIDES      │
└─────────────────────────────────────────────────────┘
```

### Required Base CSS

```css
:root {
  /* MAIS+ Official Palette */
  --mais-navy: #0B0B45;
  --mais-blue: #1E90FF;
  --mais-cyan: #00BFFF;
  --mais-sky: #87CEEB;
  --mais-green: #32CD32;
  --mais-lime: #7FFF00;
  --mais-ink: #333333;
  --mais-white: #FFFFFF;

  /* Responsive Typography */
  --title-size: clamp(1.5rem, 5vw, 4rem);
  --body-size: clamp(0.75rem, 1.5vw, 1.125rem);
  --slide-padding: clamp(1rem, 4vw, 4rem);
}

html, body { height: 100%; overflow-x: hidden; }
html { scroll-snap-type: y mandatory; scroll-behavior: smooth; }
.slide { width: 100vw; height: 100vh; height: 100dvh; overflow: hidden; }
.slide-content { flex: 1; display: flex; flex-direction: column; justify-content: center; max-height: 100%; overflow: hidden; }
```

### Content Density Limits

| Slide Type | Maximum Content |
|------------|-----------------|
| Title slide | 1 heading + 1 subtitle |
| Content slide | 1 heading + 4-6 bullets OR 1 heading + 2 paragraphs |
| Feature grid | 1 heading + 6 cards (2×3 or 3×2) |
| Code slide | 1 heading + 8-10 lines |

**Too much content? → SPLIT into multiple slides. NEVER scroll.**

---

## Phase 3: PPT Conversion

```python
from pptx import Presentation
import os

def extract_pptx(file_path, output_dir):
    prs = Presentation(file_path)
    assets_dir = os.path.join(output_dir, 'assets')
    os.makedirs(assets_dir, exist_ok=True)
    
    for slide_num, slide in enumerate(prs.slides):
        # Extract title, text, images
        # Save to assets folder with MAIS+ naming
    return slides_data
```

---

## Architecture Diagrams

### Presentation Structure

```
┌─────────────────────────────────────────────┐
│              PRESENTATION.HTML             │
│  ┌─────────────────────────────────────┐   │
│  │         Progress Bar (Optional)      │   │
│  └─────────────────────────────────────┘   │
│  ┌─────────────────────────────────────┐   │
│  │     Navigation Dots (Optional)     │   │
│  └─────────────────────────────────────┘   │
│  ╔═══════════════════════════════╗   │
│  ║   SLIDE 1: Title Slide            ║   │
│  ╠═══════════════════════════════╣   │
│  ║  Content respecting density limits    ║   │
│  ╚═══════════════════════════════╝   │
│  ╔═══════════════════════════════╗   │
│  ║   SLIDE 2: Content Slide          ║   │
│  ╠═══════════════════════════════╣   │
│  ║  Keyboard / Swipe / Click Dots     ║   │
│  ╚═════════════════════════════════╝   │
└─────────────────────────────────────────────────────┘
```

---

## MAIS+ Quick Reference

```css
/* Quick Color Apply */
.color-primary { color: var(--mais-blue); }
.color-success { color: var(--mais-green); }
.color-danger { color: var(--mais-navy); }

/* MAIS+ Spacing */
.p-slide { padding: var(--slide-padding); }
.gap-content { gap: var(--content-gap); }
.border-mais { border-color: var(--mais-blue); }
```

---

## Related MAIS+ Skills

- **ui-design-system**: Complete MAIS+ color tokens
- **frontend-design-patterns**: Component patterns and architecture
- **carousels-sliders**: Disney animation principles (integrated here)
- **senior-frontend**: Deep a11y patterns and testing

---

## Complete Documentation

**SEE ALSO:** `REFERENCES.md`

Includes:
- All 12 Style Presets (adapted with MAIS+ colors)
- Disney Animation Principles (from carousels-sliders)
- PPT Extraction Python script
- Viewport Troubleshooting Guide
- Font Pairing Quick Reference
- Content Density Limits

**Location:** `REFERENCES.md`
