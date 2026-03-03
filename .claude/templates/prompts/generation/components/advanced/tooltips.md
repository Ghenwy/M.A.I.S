### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=tooltips
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Simple-text|Rich-content|Interactive|Guided-tour|Error-hint|Keyboard-shortcut|Delay|Arrow|Theme|Truncation
EXTRA_ACCEPTANCE=role=tooltip; aria-describedby; ESC dismiss; >=3 con rich content; >=2 interactive; delay configurable; tokens --tooltip-*.


### TASK
Poblar {ROOT_PATH}/tooltips con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Tooltips): positioning + delay + content
- Legion B (HTML): role=tooltip + aria-describedby + id
- Legion C (CSS): position + arrow + animation + z-index
- Legion D (QA): trigger + dismiss + positioning


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para positioning + show/hide + delay.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: role=tooltip; aria-describedby; Escape dismiss; focus+hover trigger.
- Design tokens: --tooltip-bg,text,arrow,shadow,border,delay.


### DONE
- Cada variante: trigger + tooltip + arrow + CSS + JS.
- >=3 con rich content.
- role=tooltip; aria-describedby; ESC dismiss; >=3 con rich content; >=2 interactive; delay configurable; tokens --tooltip-*.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, interactive, delay, arrow, brandbook, JS, budgets, signature.
