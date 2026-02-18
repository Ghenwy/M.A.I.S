### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/core/templates/components/advanced
VERTICAL=dropdowns
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Action-menu|Context-menu|Select-dropdown|Split-button|Hover-reveal|Click-toggle|Multi-level-nested|Filter-dropdown|Sort-dropdown|Share-menu
EXTRA_ACCEPTANCE=Cada mX usa button trigger + ul/li menu; aria-expanded + aria-haspopup; keyboard: Arrows + Enter + Esc; click outside closes; >=3 con icon + text items; >=2 con sections (dividers); >=1 con nested submenu; positioning (bottom-left por defecto); z-index layer; tokens --dropdown-*.


### TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACIÓN (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Menu): trigger + items + sections + nested patterns.
- Legion B (HTML): button + ul/li + aria + role="menu".
- Legion C (CSS): positioning + z-index + animations + mobile.
- Legion D (QA): aria + keyboard nav + escape + outside click.


### CONSTRAINTS (hard)
- m1..m5: {BRANDBOOK_PATH} estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para toggle + positioning + outside click.
- Budgets: CSS ≤ 10KB, JS ≤ 5KB.
- A11y: aria-expanded; aria-haspopup; role="menu"; Arrow keys; Esc.
- Design tokens: --dropdown-{bg,border,radius,shadow,z-index,item-hover}.


### DONE
- Cada variante: trigger + menu + CSS + JS.
- Keyboard navigation funcional.
- {EXTRA_ACCEPTANCE}


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, trigger, items, brandbook, JS, budgets, signature-pattern.
