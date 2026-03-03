### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=rating
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Stars|Hearts|Thumbs|Numeric|Emoji|Custom-icons|Half-value|Readonly|Review-form|Comparison
EXTRA_ACCEPTANCE=radio group semantica; aria-label; keyboard seleccion; >=3 con half values; >=2 readonly; hover preview; tokens --rating-*.


### TASK
Poblar {ROOT_PATH}/rating con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Rating): selection UX + hover + readonly
- Legion B (HTML): fieldset + radio + label + aria
- Legion C (CSS): star fill + sizes + hover + animation
- Legion D (QA): radio group + keyboard + readonly


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para hover preview + half value calculation.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: fieldset+legend; radio inputs; aria-label per star; keyboard left/right.
- Design tokens: --rating-star,fill,hover,size,gap,label.


### DONE
- Cada variante: star icons + radio inputs + CSS + JS.
- >=3 con half values.
- radio group semantica; aria-label; keyboard seleccion; >=3 con half values; >=2 readonly; hover preview; tokens --rating-*.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, half-value, readonly, icon-type, brandbook, JS, budgets, signature.
