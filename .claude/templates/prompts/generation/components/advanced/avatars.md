### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=avatars
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Image|Initials|Icon|Status-dot|Group-stack|Editable|Placeholder|Badge|Ring|Tooltip
EXTRA_ACCEPTANCE=img con alt text; fallback initials; status aria-label; >=3 con group stack; >=2 con status dot; sizes S/M/L/XL; tokens --avatar-*.


### TASK
Poblar {ROOT_PATH}/avatars con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Avatars): image + fallback + status + group
- Legion B (HTML): img + alt + span fallback + aria-label
- Legion C (CSS): circle crop + sizes + status + group
- Legion D (QA): alt text + fallback + status + group


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para image error fallback + tooltip.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: img alt text; aria-label status; role=group for stacks; title tooltip.
- Design tokens: --avatar-size,border,bg,text,status,group-overlap.


### DONE
- Cada variante: image/initials + status + CSS + JS.
- >=3 con group stack.
- img con alt text; fallback initials; status aria-label; >=3 con group stack; >=2 con status dot; sizes S/M/L/XL; tokens --avatar-*.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, fallback, status, group, brandbook, JS, budgets, signature.
