### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=notifications
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Toast|Banner|Badge-counter|Dropdown-list|Push-style|Inline-alert|Snackbar|Floating|Grouped|Action-required
EXTRA_ACCEPTANCE=aria-live=polite; auto-dismiss timer; close button; >=3 toast position; >=2 con action button; stacking; tokens --notification-*.


### TASK
Poblar {ROOT_PATH}/notifications con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Notifications): alert types + dismiss + stacking
- Legion B (HTML): role=alert + aria-live + button close
- Legion C (CSS): position + animation + stack + types
- Legion D (QA): aria-live + dismiss + stacking + a11y


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para auto-dismiss timer + stacking + animation.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: role=alert; aria-live=polite; close button labeled; auto-dismiss timer.
- Design tokens: --notification-bg,text,border,icon,close,shadow,type.


### DONE
- Cada variante: notification + close + action + CSS + JS.
- >=2 con action button.
- aria-live=polite; auto-dismiss timer; close button; >=3 toast position; >=2 con action button; stacking; tokens --notification-*.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, position, auto-dismiss, stacking, brandbook, JS, budgets, signature.
