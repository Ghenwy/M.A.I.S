# Frontend Slides - Complete References

## 12 MAIS+ Adapted Style Presets

All presets use MAIS+ official color palette where applicable.

### 1. Bold Signal - Confident, High-Impact

**Layout:** Colored card on dark gradient. Number top-left, navigation top-right.

**Typography:**
- Display: `Archivo Black` (900)
- Body: `Space Grotesk` (400/500)

**MAIS+ Colors:**
```css
:root {
  --bg-primary: #1a1a1a;
  --bg-gradient: linear-gradient(135deg, #1a1a1a 0%, #2d2d50 50%, #1a1a1a 100%);
  --card-bg: #FF5722;
  --text-primary: #ffffff;
  --text-on-card: #1a1a1a;
}
```

**Signature Elements:** Bold colored card as focal point, large section numbers (01, 02), navigation breadcrumbs.

---

### 2. Electric Studio - Clean, Professional

**Layout:** Split panel—white top, blue bottom. Brand marks in corners.

**Typography:**
- Display: `Manrope` (800)
- Body: `Manrope` (400/500)

**MAIS+ Colors:**
```css
:root {
  --bg-dark: #0a0a0a;
  --bg-white: #ffffff;
  --accent-blue: #4361ee;
  --text-dark: #0a0a0a;
  --text-light: #ffffff;
}
```

**Signature Elements:** Two-panel vertical split, accent bar on panel edge, quote typography as hero.

---

### 3. Creative Voltage - Energetic, Retro-Modern

**Layout:** Split panels—electric blue left, dark right. Script accents.

**Typography:**
- Display: `Syne` (700/800)
- Mono: `Space Mono` (400/700)

**MAIS+ Colors:**
```css
:root {
  --bg-primary: #0066ff;
  --bg-dark: #1a1a2e;
  --accent-neon: #d4ff00;
  --text-light: #ffffff;
}
```

**Signature Elements:** Electric blue + neon yellow contrast, halftone texture patterns, neon badges/callouts.

---

### 4. Dark Botanical - Elegant, Sophisticated

**Layout:** Centered content on dark. Abstract soft shapes in corners.

**Typography:**
- Display: `Cormorant` (400/600) — elegant serif
- Body: `IBM Plex Sans` (300/400)

**MAIS+ Colors:**
```css
:root {
  --bg-primary: #0f0f0f;
  --text-primary: #e8e4df;
  --text-secondary: #9a9590;
  --accent-warm: #d4a574;
  --accent-pink: #e8b4b8;
  --accent-gold: #c9b896;
}
```

**Signature Elements:** Abstract soft gradient circles (blurred, overlapping), warm color accents, thin vertical accent lines, italic signature typography.

---

### 5. Notebook Tabs - Editorial, Organized

**Layout:** Cream paper card on dark background. Colorful tabs on right edge.

**Typography:**
- Display: `Bodoni Moda` (400/700) — classic editorial
- Body: `DM Sans` (400/500)

**MAIS+ Colors:**
```css
:root {
  --bg-outer: #2d2d2d;
  --bg-page: #f8f6f1;
  --text-primary: #1a1a1a;
  --tab-1: #98d4bb; /* Mint */
  --tab-2: #c7b8ea; /* Lavender */
  --tab-3: #f4b8c5; /* Pink */
  --tab-4: #a8d8ea; /* Sky */
  --tab-5: #ffe6a7; /* Cream */
}
```

**Signature Elements:** Paper container with subtle shadow, colorful section tabs on right edge (vertical text), binder hole decorations on left.

---

### 6. Pastel Geometry - Friendly, Approachable

**Layout:** White card on pastel background. Vertical pills on right edge.

**Typography:**
- Display: `Plus Jakarta Sans` (700/800)
- Body: `Plus Jakarta Sans` (400/500)

**MAIS+ Colors:**
```css
:root {
  --bg-primary: #c8d9e6;
  --card-bg: #faf9f7;
  --pill-pink: #f0b4d4;
  --pill-mint: #a8d4c4;
  --pill-sage: #5a7c6a;
  --pill-lavender: #9b8dc4;
  --pill-violet: #7c6aad;
}
```

**Signature Elements:** Rounded card with soft shadow, vertical pills on right edge with varying heights (short → medium → tall → medium → short), consistent pill width.

---

### 7. Split Pastel - Playful, Modern

**Layout:** Two-color vertical split (peach left, lavender right).

**Typography:**
- Display: `Outfit` (700/800)
- Body: `Outfit` (400/500)

**MAIS+ Colors:**
```css
:root {
  --bg-peach: #f5e6dc;
  --bg-lavender: #e4dff0;
  --text-dark: #1a1a1a;
  --badge-mint: #c8f0d8;
  --badge-yellow: #f0f0c8;
  --badge-pink: #f0d4e0;
}
```

**Signature Elements:** Split background colors, playful badge pills with icons, grid pattern overlay on right panel, rounded CTA buttons.

---

### 8. Vintage Editorial - Witty, Personality-Driven

**Layout:** Centered content on cream. Abstract geometric shapes as accent.

**Typography:**
- Display: `Fraunces` (700/900) — distinctive serif
- Body: `Work Sans` (400/500)

**MAIS+ Colors:**
```css
:root {
  --bg-cream: #f5f3ee;
  --text-primary: #1a1a1a;
  --text-secondary: #555555;
  --accent-warm: #e8d4c0;
}
```

**Signature Elements:** Abstract geometric shapes (circle outline + line + dot), bold bordered CTA boxes, witty conversational copy style.

---

### 9. Neon Cyber - Futuristic, Techy

**Typography:** `Clash Display` + `Satoshi` (Fontshare)

**MAIS+ Colors:**
```css
:root {
  --bg-deep: #0a0f1c;
  --accent-cyan: #00ffcc;
  --accent-magenta: #ff00aa;
  --text-light: #ffffff;
}
```

**Signature Elements:** Particle backgrounds, neon glow effects, grid patterns, monospace accents.

---

### 10. Terminal Green - Developer-Focused

**Typography:** `JetBrains Mono` (monospace only)

**MAIS+ Colors:**
```css
:root {
  --bg-dark: #0d1117;
  --terminal-green: #39d353;
  --text-dim: #6c757d;
}
```

**Signature Elements:** Scan lines, blinking cursor animation, code syntax styling.

---

### 11. Swiss Modern - Minimal, Precise

**Typography:** `Archivo` (800) + `Nunito` (400)

**MAIS+ Colors:**
```css
:root {
  --bg-white: #ffffff;
  --bg-black: #000000;
  --accent-red: #ff3300;
}
```

**Signature Elements:** Visible grid, asymmetric layouts, geometric shapes, pure black/white contrast.

---

### 12. MAIS+ Edition - Production Framework

**Purpose:** Presentations for MAIS+ Framework projects and MAIS+ documentation.

**Typography:** MAIS+ stack fonts — avoid Inter/Roboto/Arial

**MAIS+ Colors:** Full palette — navy (#0B0B45), blue (#1E90FF), cyan (#00BFFF), sky (#87CEEB), green (#32CD32), lime (#7FFF00)

**Signature Elements:** MAIS+ branding, framework consistency, production-grade structure, references to other MAIS+ skills.

---

## DO NOT USE (Generic AI Patterns)

**Fonts:** Inter, Roboto, Arial, system fonts as display

**Colors:** `#6366f1` (generic indigo), purple gradients on white

**Layouts:** Everything centered, generic hero sections, identical card grids

**Decorations:** Realistic illustrations, gratuitous glassmorphism, drop shadows without purpose

---

## PPT Extraction Script

```python
from pptx import Presentation
import json
import os

def extract_pptx(file_path, output_dir):
    """Extract slides, text, images from PowerPoint with MAIS+ formatting"""
    prs = Presentation(file_path)
    assets_dir = os.path.join(output_dir, 'assets')
    os.makedirs(assets_dir, exist_ok=True)

    slides_data = []
    for slide_num, slide in enumerate(prs.slides):
        slide_data = {
            'number': slide_num + 1,
            'title': '',
            'content': [],
            'images': []
        }
        for shape in slide.shapes:
            if shape.has_text_frame:
                if shape == slide.shapes.title:
                    slide_data['title'] = shape.text
                else:
                    slide_data['content'].append({
                        'type': 'text',
                        'content': shape.text
                    })
            if shape.shape_type == 13:  # Picture
                image_bytes = shape.image.blob
                image_ext = shape.ext
                image_name = f"slide{slide_num + 1}_img{len(slide_data['images'])}.{image_ext}"
                image_path = os.path.join(assets_dir, image_name)
                with open(image_path, 'wb') as f:
                    f.write(image_bytes)
                slide_data['images'].append({
                    'path': f"assets/{os.path.basename(image_path)}"
                })
        slides_data.append(slide_data)
    return slides_data
```

---

## Viewport Troubleshooting

### Content Overflows Slide

**Symptoms:** Scrollbar appears, content cut off, elements outside viewport

**Solutions:**
1. Check slide has `overflow: hidden` (not `overflow: auto` or `visible`)
2. Reduce content — split into multiple slides
3. Ensure all fonts use `clamp()` not fixed `px` or `rem`
4. Add/fix height breakpoints for smaller screens
5. Check images have `max-height: min(50vh, 400px)`

### Text Too Small on Mobile / Too Large on Desktop

**Symptoms:** Unreadable text on phones, oversized text on big screens

**Solutions:**
```css
/* Use clamp with viewport-relative middle value */
font-size: clamp(1rem, 3vw, 2.5rem);
/*              ↑       ↑      ↑
            minimum  scales  maximum */
```

### Content Doesn't Fill Short Screens

**Symptoms:** Excessive whitespace on landscape phones or short browser windows

**Solutions:**
1. Add `@media (max-height: 600px)` and `(max-height: 500px)` breakpoints
2. Reduce padding at smaller heights
3. Hide decorative elements (`display: none`)
4. Consider hiding nav dots and hints on short screens

### Testing Recommendations

Test at these viewport sizes:
- **Desktop:** 1920×1080, 1440×900, 1280×720
- **Tablet:** 1024×768 (landscape), 768×1024 (portrait)
- **Mobile:** 375×667 (iPhone SE), 414×896 (iPhone 11)
- **Landscape phone:** 667×375, 896×414

---

## Font Pairing Quick Reference

| Preset | Display Font | Body Font | Source |
|--------|--------------|-----------|--------|
| Bold Signal | Archivo Black | Space Grotesk | Google |
| Electric Studio | Manrope | Manrope | Google |
| Creative Voltage | Syne | Space Mono | Google |
| Dark Botanical | Cormorant | IBM Plex Sans | Google |
| Notebook Tabs | Bodoni Moda | DM Sans | Google |
| Pastel Geometry | Plus Jakarta Sans | Plus Jakarta Sans | Google |
| Split Pastel | Outfit | Outfit | Google |
| Vintage Editorial | Fraunces | Work Sans | Google |
| Neon Cyber | Clash Display | Satoshi | Fontshare |
| Terminal Green | JetBrains Mono | JetBrains Mono | JetBrains |
| Swiss Modern | Archivo | Nunito | Google |
| MAIS+ Edition | MAIS+ stack | MAIS+ stack | Framework |

---

## Animation Timing Reference

Based on Disney's 12 principles:

| Principle | Timing | Implementation |
|-----------|--------|----------------|
| Squash & Stretch | Fast, elastic |
| Anticipation | 50-100ms before action |
| Staging | Scale up to 1.1, opacity 1 |
| Follow Through | 300-500ms snap |
| Ease In/Out | cubic-bezier(0.25, 0.1, 0.25, 1) |
| Arcs | Curved paths in 3D |
| Secondary Action | 150ms (pagination), 250ms (adjacent) |
| Exaggeration | Scale to 1.2 for hero slides |
| Solid Drawing | Consistent dimensions, aspect ratio preserved |
| Appeal | Smooth = premium, janky = cheap |

---

## Content Density Limits

| Slide Type | Maximum Content |
|------------|-----------------|
| Title slide | 1 heading + 1 subtitle |
| Content slide | 1 heading + 4-6 bullets (max 2 lines each) OR 1 heading + 2 paragraphs |
| Feature grid | 1 heading + 6 cards (2×3 or 3×2) |
| Code slide | 1 heading + 8-10 lines of code |
| Quote slide | 1 quote (max 3 lines) + attribution |

**Too much content? → SPLIT into multiple slides. NEVER scroll.**
