### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=sliders
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Range|Single|Dual-handle|Stepped|Vertical|Color|Temperature|Volume|Price-range|Timeline
EXTRA_ACCEPTANCE=Cada mX usa input[type=range]; aria-valuemin/max/now; keyboard arrows; >=3 con dual-handle; >=2 con stepped marks; tokens --slider-*; visual fill indicator responsive.


### TASK
Poblar {ROOT_PATH}/sliders con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Sliders): drag UX + value display + range
- Legion B (HTML): input range + output + aria
- Legion C (CSS): track + thumb + fill + animations
- Legion D (QA): range + keyboard + responsive


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para value display + dual handle.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: aria-valuemin/max/now; input[type=range]; keyboard arrows; output linked.
- Design tokens: --slider-track,thumb,fill,label,step.


### DONE
- Cada variante: track + thumb + value display + CSS.
- >=3 con dual-handle.
- Cada mX usa input[type=range]; aria-valuemin/max/now; keyboard arrows; >=3 con dual-handle; >=2 con stepped marks; tokens --slider-*; visual fill indicator responsive.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, dual-handle, stepped, brandbook, JS, budgets, signature.
