### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/core/templates/components/advanced
VERTICAL=accordion
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Basic-expand|FAQ-list|Multi-open|Single-exclusive|Bordered-cards|Icon-left|Icon-right|Nested-levels|Animated-height|Compact-dense
EXTRA_ACCEPTANCE=Cada mX usa button trigger + content panel; aria-expanded + aria-controls; Enter/Space toggles; >=3 con icon rotation; >=2 con multiple items open; >=1 con nested accordion; animation: max-height o grid; >=1 con smooth height transition; tokens --accordion-*; mobile: tap-friendly 44px min.


### TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACIÓN (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Collapse): triggers + panels + icon animation + states.
- Legion B (HTML): button + aria-expanded + aria-controls + panel.
- Legion C (CSS): max-height transition + icon rotation + borders.
- Legion D (QA): aria + keyboard + screen reader + animation.


### CONSTRAINTS (hard)
- m1..m5: {BRANDBOOK_PATH} estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para toggle + height calculation.
- Budgets: CSS ≤ 8KB, JS ≤ 4KB.
- A11y: aria-expanded; aria-controls; role="region"; Enter/Space.
- Design tokens: --accordion-{bg,border,radius,icon,header,content}.


### DONE
- Cada variante: triggers + panels + CSS + JS.
- Icon rotation funcional.
- {EXTRA_ACCEPTANCE}


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, multi-open, nested, brandbook, JS, budgets, signature-animation.
