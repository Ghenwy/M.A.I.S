### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=color-picker
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Spectrum|Palette|HSL-sliders|Hex-input|Eyedropper|Gradient|Opacity|Presets|Inline|Popover
EXTRA_ACCEPTANCE=input[type=color] base; hex/rgb input; keyboard nav; >=3 con palette presets; >=2 con opacity slider; contrast preview; tokens --color-picker-*.


### TASK
Poblar {ROOT_PATH}/color-picker con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/ColorPicker): color selection + format + preview
- Legion B (HTML): input color + fieldset + aria-label
- Legion C (CSS): spectrum + sliders + swatch + popup
- Legion D (QA): input + keyboard + contrast + a11y


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para color conversion + slider interaction + preview.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: input[type=color]; fieldset+legend; aria-label sliders; keyboard arrows for sliders.
- Design tokens: --color-picker-bg,spectrum,slider,swatch,input,preview.


### DONE
- Cada variante: color input + spectrum + sliders + CSS + JS.
- >=2 con opacity slider.
- input[type=color] base; hex/rgb input; keyboard nav; >=3 con palette presets; >=2 con opacity slider; contrast preview; tokens --color-picker-*.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, opacity, presets, format, brandbook, JS, budgets, signature.
