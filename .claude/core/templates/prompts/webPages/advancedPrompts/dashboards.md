### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/core/templates/html/advanced
VERTICAL=dashboards
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Executive overview|Product analytics|Sales CRM|Marketing performance|Finance P&L|Operations/Logistics|Customer support|Security/Monitoring|HR/People|Project/Delivery
EXTRA_ACCEPTANCE=Cada mX incluye KPI cards + 1 tabla (sticky header UI) + filtros (date range/segment) + estados empty/loading/error en >=3; >=2 dashboards con drill-down (master-detail) UI; charts como SVG/CSS placeholder (sin libs) y con alternativas textuales (a11y).


### TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 templates m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACIÓN (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO, totalmente simultaneos y que usen todas las skills adaptadas a su proposito:
- Legion A (IA/UX Copy): IA + secciones + microcopy ES realista + estados (empty/loading/error) + fixtures (nombres/precios/fechas).
- Legion B (HTML): semántica + landmarks + formularios accesibles + componentes reutilizables.
- Legion C (CSS): design tokens en :root + layout system responsive + dark-mode opcional + focus visible.
- Legion D (QA): valida criterios, corrige fallos, revalida antes del output.

### CONSTRAINTS (hard)
- m1..m5: deben seguir {BRANDBOOK_PATH} (tokens, tono, botones, tipografía).
- m6..m10: premium libre pero coherente; PROHIBIDO “variaciones triviales”.
- Sin frameworks (no React/Vue/etc). JS mínimo solo si aporta (UI fake ok).
- Budgets por template: CSS ≤ 25KB, JS ≤ 8KB, 0 dependencias externas por defecto (si rompes esto, comenta motivo + alternativa local).
- A11y mínimo: skip-link; :focus-visible; orden de tab correcto; prefers-reduced-motion; aria-current en nav; inputs con <label>; errores asociados con aria-describedby (no placeholder como label).
- Design system común: tokens obligatorios (--space-*, --radius-*, --shadow-*, --text-*, --color-*) + componentes base (Button/Card/Input/Badge) con mismas clases en TODOS.
- No-trivialidad: cada mX debe cambiar (1) layout principal, (2) IA de secciones, (3) 1 “signature component”; no repetir el mismo orden de secciones.

### DONE (definición)
- Cada template: header + hero + 2–6 secciones + CTA + footer.
- ≥3 templates con estados empty/loading/error bien diseñados.
- {EXTRA_ACCEPTANCE}

### OUTPUT (estricto; sin explicación)
1) Imprime árbol de archivos.
2) Luego por cada archivo:
--- FILE: {path} ---
{contenido}
3) Crea _index.md con tabla: m#, objetivo, pattern, secciones, componentes, usa_brandbook (sí/no), JS (sí/no), budgets (css/js).

### QA PATCH MODE (silencioso)
- Si QA detecta un fallo, repara y revalida.
- Si tras imprimir el árbol hay que corregir, reimprime SOLO los archivos afectados (mismo path) + _index.md si cambia.