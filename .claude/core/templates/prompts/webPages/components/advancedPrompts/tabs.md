### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/core/templates/components/advanced
VERTICAL=tabs
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Basic-horizontal|Pill-shaped|Underline-indicator|Vertical-sidebar|Icon-tabs|Numbered|Full-width-equal|Scrollable-overflow|Disabled-state|Animated-indicator
EXTRA_ACCEPTANCE=Cada mX usa role="tablist" + button[role="tab"] + panel[role="tabpanel"]; aria-selected + aria-controls; keyboard: Arrows + Home/End; >=3 con icons; >=2 con underline/indicator animation; >=1 con vertical layout; mobile: horizontal scroll o stacked; tokens --tabs-*; >=1 con disabled tabs.


### TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACIÓN (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Tabs): triggers + panels + active states + indicators.
- Legion B (HTML): role + aria-selected + aria-controls + panels.
- Legion C (CSS): active states + indicators + animations + mobile.
- Legion D (QA): role + aria + keyboard + tab order.


### CONSTRAINTS (hard)
- m1..m5: {BRANDBOOK_PATH} estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para tab switching.
- Budgets: CSS ≤ 10KB, JS ≤ 4KB.
- A11y: role="tablist/tab/tabpanel"; aria-selected; aria-controls; Arrows.
- Design tokens: --tabs-{active,border,indicator,hover,disabled}.


### DONE
- Cada variante: triggers + panels + CSS + JS.
- Keyboard navigation funcional.
- {EXTRA_ACCEPTANCE}


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, layout, indicator, brandbook, JS, budgets, signature-style.
