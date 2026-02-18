### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/core/templates/components/advanced
VERTICAL=progress
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Linear-bar|Circular-spinner|Dots-stepper|Chunked-bar|Steps-wizard|Spinner-ring|Skeleton-loader|Indeterminate-wave|Percentage-label|Time-remaining
EXTRA_ACCEPTANCE=Cada mX usa <progress> o role="progressbar"; aria-valuenow + aria-valuemin/max; >=3 con percentage label; >=2 con circular SVG animation; >=2 con skeleton screens; respects prefers-reduced-motion; >=1 con steps (1/3/5); tokens --progress-*; indeterminate state; smooth transitions.


### TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACIÓN (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Loading): visual + timing + percentage + label + animation.
- Legion B (HTML): <progress> + aria-valuenow + SVG (circular).
- Legion C (CSS): animations + transitions + easing + keyframes.
- Legion D (QA): aria + reduced-motion + screen reader + timing.


### CONSTRAINTS (hard)
- m1..m5: {BRANDBOOK_PATH} estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS mínimo para update values.
- Budgets: CSS ≤ 8KB, JS ≤ 3KB.
- A11y: aria-valuenow; aria-valuemin/max; prefers-reduced-motion.
- Design tokens: --progress-{bg,fill,text,size,duration}.


### DONE
- Cada variante: progress + CSS + animation.
- Reduced-motion respetado.
- {EXTRA_ACCEPTANCE}


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, type, label, brandbook, JS, budgets, signature-animation.
