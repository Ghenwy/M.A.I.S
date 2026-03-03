### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=sidebars
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Collapsible|Fixed|Overlay|Mini|Nested-menu|Icon-only|Dual-panel|Filtered|Responsive|Dashboard
EXTRA_ACCEPTANCE=aside+nav; aria-expanded; keyboard toggle; >=3 collapsible; >=2 mobile overlay; nested menu; tokens --sidebar-*.


### TASK
Poblar {ROOT_PATH}/sidebars con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Sidebars): collapse UX + sections + icons
- Legion B (HTML): aside + nav + aria-expanded + aria-label
- Legion C (CSS): width transition + overlay + scroll + z-index
- Legion D (QA): collapse + keyboard + mobile + focus


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para toggle + resize + scroll management.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: aside role=complementary; nav aria-label; aria-expanded; keyboard toggle; focus trap mobile.
- Design tokens: --sidebar-width,bg,border,item,active,hover,icon.


### DONE
- Cada variante: aside + nav items + toggle + CSS + JS.
- >=2 mobile overlay.
- aside+nav; aria-expanded; keyboard toggle; >=3 collapsible; >=2 mobile overlay; nested menu; tokens --sidebar-*.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, collapsible, nested, brandbook, JS, budgets, signature.
