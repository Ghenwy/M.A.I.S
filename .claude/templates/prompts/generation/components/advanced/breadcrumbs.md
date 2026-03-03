### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=breadcrumbs
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Simple|Icon|Dropdown|Truncated|Responsive|Styled|Interactive|Dynamic|Mega|Stepped
EXTRA_ACCEPTANCE=nav+ol; aria-label=Breadcrumb; aria-current=page; >=3 con truncation; >=2 responsive; separator customizable; tokens --breadcrumb-*.


### TASK
Poblar {ROOT_PATH}/breadcrumbs con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Breadcrumbs): path navigation + truncation + responsive
- Legion B (HTML): nav + ol + li + a + aria-current
- Legion C (CSS): separator + truncation + responsive + hover
- Legion D (QA): nav + aria + truncation + responsive


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para truncation logic + responsive collapse.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: nav aria-label=Breadcrumb; ol+li; aria-current=page; link vs text for current.
- Design tokens: --breadcrumb-separator,text,active,hover,gap,icon.


### DONE
- Cada variante: nav + breadcrumb items + separator + CSS.
- >=3 con truncation.
- nav+ol; aria-label=Breadcrumb; aria-current=page; >=3 con truncation; >=2 responsive; separator customizable; tokens --breadcrumb-*.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, truncation, responsive, separator, brandbook, JS, budgets, signature.
