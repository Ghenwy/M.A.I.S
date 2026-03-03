### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=timelines
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Vertical|Horizontal|Alternating|Grouped|Expandable|Interactive|Activity-feed|Changelog|Roadmap|Status-tracker
EXTRA_ACCEPTANCE=time element; semantica ol; >=3 vertical; >=2 con expandable; status icons; responsive collapse; tokens --timeline-*.


### TASK
Poblar {ROOT_PATH}/timelines con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Timelines): chronological events + status + expandable
- Legion B (HTML): ol + li + time + article
- Legion C (CSS): line + nodes + cards + responsive
- Legion D (QA): time + order + expandable + a11y


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para expand/collapse + scroll animation.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: time element; ordered list; aria-expanded(expandable); aria-label per event.
- Design tokens: --timeline-line,node,card,date,status,connector.


### DONE
- Cada variante: timeline line + event nodes + cards + CSS + JS.
- >=2 con expandable entries.
- time element; semantica ol; >=3 vertical; >=2 con expandable; status icons; responsive collapse; tokens --timeline-*.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, orientation, expandable, brandbook, JS, budgets, signature.
