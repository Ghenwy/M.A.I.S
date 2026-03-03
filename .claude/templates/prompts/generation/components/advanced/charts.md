### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=charts
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Bar|Line|Pie|Donut|Area|Scatter|Radar|Heatmap|Gauge|Treemap
EXTRA_ACCEPTANCE=SVG responsive; tooltip on hover/focus; legend keyboard nav; >=3 chart types distintos; >=2 con animation; alt text datos; tokens --chart-*.


### TASK
Poblar {ROOT_PATH}/charts con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Charts): data viz + tooltips + animations
- Legion B (HTML): SVG + desc + title + aria-label
- Legion C (CSS): colors + responsive + grid lines
- Legion D (QA): data accuracy + a11y + animation


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para tooltip positioning + data binding.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: SVG title+desc; aria-label; role=img; focusable data points.
- Design tokens: --chart-bg,line,bar,text,grid,tooltip.


### DONE
- Cada variante: SVG + data + legend + CSS.
- Tooltip on hover+focus.
- SVG responsive; tooltip on hover/focus; legend keyboard nav; >=3 chart types distintos; >=2 con animation; alt text datos; tokens --chart-*.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, chart-type, animated, brandbook, JS, budgets, signature.
