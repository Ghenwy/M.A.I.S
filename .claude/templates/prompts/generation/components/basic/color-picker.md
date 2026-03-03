---
id: comp-color-picker-001
version: 2.0
output: .claude/templates/components/color-picker/m1
---

# Color-Picker Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Spectrum|Palette|HSL-sliders|Hex-input|Eyedropper|Gradient|Opacity|Presets|Inline|Popover
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/color-picker.html + mX/color-picker.css + mX/color-picker.js + _index.md
```

## TASK
Generar 10 variantes de Color-Picker component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): color selection + format + preview
- B (HTML): input[type=color] + fieldset + aria-label
- C (CSS): spectrum + sliders + swatch + popup
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | input[type=color] base | hex/rgb input | keyboard nav | contrast preview
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Input color nativo
- [ ] Hex/RGB input
- [ ] Preview swatch
- [ ] Brandbook m1..m5
