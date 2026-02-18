### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/core/templates/components/advanced
VERTICAL=tables
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Basic-table|Striped-rows|Bordered-cells|Hover-highlight|Compact-dense|Sortable-columns|Sticky-header|Responsive-scroll|Zebra-alternating|Data-grid-pagination
EXTRA_ACCEPTANCE=Cada mX usa <table> + <caption> + <thead>/<tbody>; scope="col"/"row"; >=3 con sticky header (position: sticky); >=2 con sortable UI (fake JS ok); responsive: overflow-x auto + horizontal scroll hint; >=2 con zebra striping; mobile: scrollable o stacked cards; >=1 con pagination UI; tokens --table-*.


### TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACIÓN (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Data): headers + rows + sorting + pagination patterns.
- Legion B (HTML): <table> semantic + <caption> + scope + th/td.
- Legion C (CSS): striping + hover + sticky + responsive + borders.
- Legion D (QA): caption + scope + contrast + keyboard nav.


### CONSTRAINTS (hard)
- m1..m5: {BRANDBOOK_PATH} estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS mínimo para sorting fake.
- Budgets: CSS ≤ 12KB, JS ≤ 3KB.
- A11y: <caption>; scope="col"/"row"; semantic headers; responsive scroll.
- Design tokens: --table-{bg,border,striping,hover,header,text}.


### DONE
- Cada variante: <table> + caption + CSS + responsive.
- >=3 con sticky header.
- {EXTRA_ACCEPTANCE}


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, rows, features, brandbook, JS, budgets, signature-element.
