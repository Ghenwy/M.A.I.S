### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/core/templates/components/advanced
VERTICAL=navigation
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Top-navbar|Sidebar-nav|Breadcrumb-trail|Pagination-controls|Mega-menu|Tabs-navigation|Vertical-stack|Horizontal-inline|Sticky-header|Mobile-hamburger
EXTRA_ACCEPTANCE=Cada mX usa <nav> + aria-label; aria-current="page" en activo; >=3 con dropdown submenus; >=2 con mobile hamburger menu; >=1 con breadcrumb (ol/li + aria-current); pagination con prev/next + numbers; skip link a main; sticky con position: sticky; tokens --nav-*; hover + active states claros.


### TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACIÓN (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Nav): links + hierarchy + active states + dropdowns + mobile.
- Legion B (HTML): <nav> + <ul>/<li> + <a> + aria-current.
- Legion C (CSS): responsive + hover + active + mobile menu + sticky.
- Legion D (QA): <nav> + aria + keyboard + focus order + mobile.


### CONSTRAINTS (hard)
- m1..m5: {BRANDBOOK_PATH} estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para mobile menu + dropdowns.
- Budgets: CSS ≤ 15KB, JS ≤ 5KB.
- A11y: <nav> + aria-label; aria-current; visible focus; skip link.
- Design tokens: --nav-{bg,text,hover,active,border,shadow}.


### DONE
- Cada variante: nav + links + CSS + JS mobile.
- Skip link implementado.
- {EXTRA_ACCEPTANCE}


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, layout, mobile, brandbook, JS, budgets, signature-element.
