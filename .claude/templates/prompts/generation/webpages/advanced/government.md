### CONFIG
ROOT_PATH=.claude/templates/html/advanced
VERTICAL=government
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Service Catalog|Form Wizard|Status Tracker|Public Records|Budget Transparency|Citizen Portal|Permit Application|Election Info|Community Board|Emergency Alerts
EXTRA_ACCEPTANCE=Service catalog search; form wizard multi-step accesible; status tracker timeline; WCAG AA mandatory; multilingual.

### TASK
Poblar {ROOT_PATH}/government con 10 templates m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO, totalmente simultaneos y que usen todas las skills adaptadas a su proposito:
- Legion A (IA/UX Copy): IA + secciones + microcopy ES realista + estados (empty/loading/error) + fixtures (nombres/precios/fechas).
- Legion B (HTML): semantica + landmarks + formularios accesibles + componentes reutilizables.
- Legion C (CSS): design tokens en :root + layout system responsive + dark-mode opcional + focus visible.
- Legion D (QA): valida criterios, corrige fallos, revalida antes del output.

### CONSTRAINTS (hard)
- m1..m5: deben seguir {BRANDBOOK_PATH} (tokens, tono, botones, tipografia).
- m6..m10: premium libre pero coherente; PROHIBIDO "variaciones triviales".
- Sin frameworks (no React/Vue/etc). JS minimo solo si aporta (UI fake ok).
- Budgets por template: CSS <= 25KB, JS <= 8KB, 0 dependencias externas por defecto (si rompes esto, comenta motivo + alternativa local).
- A11y minimo: skip-link; :focus-visible; orden de tab correcto; prefers-reduced-motion; aria-current en nav; inputs con label; errores asociados con aria-describedby (no placeholder como label).
- Design system comun: tokens obligatorios (--space-*, --radius-*, --shadow-*, --text-*, --color-*) + componentes base (Button/Card/Input/Badge) con mismas clases en TODOS.
- No-trivialidad: cada mX debe cambiar (1) layout principal, (2) IA de secciones, (3) 1 "signature component"; no repetir el mismo orden de secciones.

### DONE (definicion)
- Cada template: header + hero + 2-6 secciones + CTA + footer.
- >=3 templates con estados empty/loading/error bien disenados.
- Service catalog search; form wizard multi-step accesible; status tracker timeline; WCAG AA mandatory; multilingual.

### OUTPUT (estricto; sin explicacion)
1) Imprime arbol de archivos.
2) Luego por cada archivo:
--- FILE: {path} ---
{contenido}
3) Crea _index.md con tabla: m#, objetivo, pattern, secciones, componentes, usa_brandbook (si/no), JS (si/no), budgets (css/js).

### QA PATCH MODE (silencioso)
- Si QA detecta un fallo, repara y revalida.
- Si tras imprimir el arbol hay que corregir, reimprime SOLO los archivos afectados (mismo path) + _index.md si cambia.
