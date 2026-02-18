### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/core/templates/components/advanced
VERTICAL=modals
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Alert-dialog|Confirm-dialog|Form-modal|Image-lightbox|Video-player|Info-tooltip|Warning-banner|Success-confirmation|Fullscreen-overlay|Drawer-sidebar
EXTRA_ACCEPTANCE=Cada mX usa <dialog> o div con role="dialog"; aria-modal + aria-labelledby; focus trap (Tab循环); close: Esc + backdrop + close button; backdrop click cierra; animation: fade-in + scale-up; >=3 con initial focus set; mobile: bottom-sheet o fullscreen; >=2 con size variants; tokens --modal-*.


### TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACIÓN (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Overlay): backdrop + positioning + close patterns + animations.
- Legion B (HTML): <dialog> + aria + focus management + role.
- Legion C (CSS): overlay + centering + transitions + z-index + mobile.
- Legion D (QA): focus trap + Esc + aria + keyboard + mobile.


### CONSTRAINTS (hard)
- m1..m5: {BRANDBOOK_PATH} estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para focus trap + open/close.
- Budgets: CSS ≤ 12KB, JS ≤ 5KB.
- A11y: <dialog> o role="dialog"; aria-modal; focus trap; Esc close; initial focus.
- Design tokens: --modal-{bg,border,radius,shadow,overlay,z-index}.


### DONE
- Cada variante: modal + overlay + CSS + JS focus trap.
- Focus trap funcional.
- {EXTRA_ACCEPTANCE}


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, dialog-type, focus-trap, brandbook, JS, budgets, signature-animation.
