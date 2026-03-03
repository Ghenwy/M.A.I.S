### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=steppers
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Horizontal|Vertical|Numbered|Icon-steps|Dot-indicator|Progress-line|Editable|Non-linear|Mini|Wizard
EXTRA_ACCEPTANCE=aria-current=step; completed/active/disabled states; >=3 horizontal; >=2 vertical; connector lines; tokens --stepper-*.


### TASK
Poblar {ROOT_PATH}/steppers con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Steppers): step progress + states + validation
- Legion B (HTML): ol + li + aria-current=step + aria-label
- Legion C (CSS): circles + connectors + states + responsive
- Legion D (QA): step states + keyboard + screen reader


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para step navigation + state management.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: aria-current=step; aria-label per step; completed/active/disabled announced.
- Design tokens: --stepper-circle,connector,active,completed,disabled,label.


### DONE
- Cada variante: step circles + connectors + labels + CSS + JS.
- >=2 vertical layout.
- aria-current=step; completed/active/disabled states; >=3 horizontal; >=2 vertical; connector lines; tokens --stepper-*.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, orientation, editable, brandbook, JS, budgets, signature.
