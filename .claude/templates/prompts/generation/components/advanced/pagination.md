### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=pagination
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Numbered|Prev-next|Infinite-scroll|Load-more|Cursor-based|Jump-to|Compact|Dots|Alphabetical|Per-page-select
EXTRA_ACCEPTANCE=nav element; aria-current=page; aria-label; >=3 con items-per-page; >=2 con jump-to; responsive ellipsis; tokens --pagination-*.


### TASK
Poblar {ROOT_PATH}/pagination con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Pagination): page nav UX + truncation + responsive
- Legion B (HTML): nav + ol + button/a + aria-current
- Legion C (CSS): button group + active + responsive
- Legion D (QA): nav + keyboard + truncation


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para page calculation + truncation logic.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: nav aria-label; aria-current=page; button/link for pages; disabled state.
- Design tokens: --pagination-bg,active,hover,border,gap,text.


### DONE
- Cada variante: nav + page buttons + prev/next + CSS + JS.
- >=3 con items-per-page.
- nav element; aria-current=page; aria-label; >=3 con items-per-page; >=2 con jump-to; responsive ellipsis; tokens --pagination-*.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, jump-to, per-page, brandbook, JS, budgets, signature.
