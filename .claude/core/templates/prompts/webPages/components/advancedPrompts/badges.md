### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/core/templates/components/advanced
VERTICAL=badges
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Default-gray|Primary-brand|Success-green|Warning-yellow|Error-red|Info-blue|Outline-variant|Dot-indicator|Counter-number|Pill-shape
EXTRA_ACCEPTANCE=Cada mX usa <span> inline o <div> flex; >=5 colores semánticos; >=3 con icon + text; >=2 con dot indicator; >=2 con counter badge (notifications); pill shape (border-radius: 9999px); outline variant; contrast AA/AAA; tokens --badge-*; >=1 con removable (x button).


### TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACIÓN (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Meta): colores + tamaños + posicion (top-right) + iconos.
- Legion B (HTML): <span> + aria-label + inline + icon.
- Legion C (CSS): tokens + colors + sizing + positioning.
- Legion D (QA): contrast + aria-label + screen reader.


### CONSTRAINTS (hard)
- m1..m5: {BRANDBOOK_PATH} estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS mínimo para removable.
- Budgets: CSS ≤ 5KB, JS ≤ 2KB.
- A11y: aria-label si solo icon; contrast AA; sr-only text si necesario.
- Design tokens: --badge-{bg,text,border,radius,size}.


### DONE
- Cada variante: badge + CSS + variantes.
- >=5 colores semánticos.
- {EXTRA_ACCEPTANCE}


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, type, colors, brandbook, JS, budgets, signature-variant.
