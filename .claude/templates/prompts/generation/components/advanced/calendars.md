### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=calendars
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Date-picker|Range-picker|Week-view|Month-view|Event-calendar|Booking|Availability|Mini-calendar|Year-view|Agenda
EXTRA_ACCEPTANCE=role=grid; aria-selected; keyboard nav flechas; >=2 con range selection; >=1 event calendar; locale ES; today highlight; tokens --calendar-*.


### TASK
Poblar {ROOT_PATH}/calendars con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Calendars): date nav + selection + events
- Legion B (HTML): table/grid + role=grid + aria-selected
- Legion C (CSS): grid layout + states + transitions
- Legion D (QA): keyboard nav + date logic + a11y


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para date calculation + navigation + selection.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: role=grid; aria-selected; aria-label date; keyboard arrows; Home/End.
- Design tokens: --calendar-bg,cell,selected,today,range,event,header.


### DONE
- Cada variante: grid + controls + date display + CSS + JS.
- >=2 con range selection.
- role=grid; aria-selected; keyboard nav flechas; >=2 con range selection; >=1 event calendar; locale ES; today highlight; tokens --calendar-*.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, view-type, range, events, brandbook, JS, budgets, signature.
