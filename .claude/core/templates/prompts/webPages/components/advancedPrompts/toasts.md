### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/core/templates/components/advanced
VERTICAL=toasts
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Success-toast|Error-toast|Warning-toast|Info-toast|Loading-indicator|Dismissible-click|Dismissible-delay|Stack-top-right|Stack-bottom-center|Stack-top-left
EXTRA_ACCEPTANCE=Cada mX usa role="alert" + aria-live; icon + message + action button; auto-dismiss 5s; close button; stacking (max 3); enter/exit animations; >=3 con progress bar; >=2 con action button; mobile: full-width bottom; tokens --toast-*.


### TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACIÓN (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Notification): iconography + timing + stacking + actions.
- Legion B (HTML): role="alert" + aria-live + button + timers.
- Legion C (CSS): positions + stacking + animations + mobile.
- Legion D (QA): aria + screen reader + timing + contrast.


### CONSTRAINTS (hard)
- m1..m5: {BRANDBOOK_PATH} estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para timer + stack management.
- Budgets: CSS ≤ 8KB, JS ≤ 4KB.
- A11y: role="alert"; aria-live; aria-describedby; dismissible.
- Design tokens: --toast-{bg,border,radius,shadow,text,icon}.


### DONE
- Cada variante: toast + icon + CSS + JS timer.
- Stacking funcional.
- {EXTRA_ACCEPTANCE}


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, position, dismiss, brandbook, JS, budgets, signature-feature.
