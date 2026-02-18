### CONFIG  
ROOT_PATH=.claude/core/templates/html/ultra2
VERTICAL=dashboards
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Executive overview|Product analytics|Sales CRM|Marketing performance|Finance P&L|Operations|Customer support|Security/Monitoring|HR/People|Project/Delivery
EXTRA_ACCEPTANCE=Cada mX: KPI cards+tabla+filtros; >=2 drilldown master-detail; charts placeholder SVG/CSS + alternativa textual; >=3 empty/loading/error.

### BODY
TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 templates m1..m10 (standalone, sin build) cubriendo {PATTERNS_10}.

ORQUESTACIÓN (hard)
1) Selecciona el mejor orquestador. 2) Usa TODAS sus skills. 3) Ejecuta 4 legiones EN PARALELO totalmente simultaneos todas las skills adaptadas a su proposito:
A) IA/UX: IA + secciones + microcopy ES + fixtures realistas + estados.
B) HTML: semántica + landmarks + forms accesibles + componentes reusables.
C) CSS: tokens + layout system + responsive + focus visible + dark-mode opcional.
D) QA: valida, corrige, revalida; no imprimas hasta pasar.

CONSTRAINTS (hard)
- m1..m5: siguen {BRANDBOOK_PATH}. m6..m10: premium libre coherente.
- Sin frameworks. JS mínimo (solo UX). 0 deps externas por defecto.
- Budgets/template: CSS<=25KB, JS<=8KB.
- A11y verificable: skip-link; :focus-visible; aria-current en nav; prefers-reduced-motion; labels reales; errores con aria-describedby; modals con focus trap + Esc + restore focus; toasts aria-live.
- Design system común (OBLIGATORIO): :root tokens --color/--text/--space/--radius/--shadow; componentes con mismas clases en TODOS: .btn .card .input .badge .table .toast .modal.
- Anti-trivialidad: cada mX cambia (1) layout, (2) IA/orden de secciones, (3) 1 signature component; prohibido repetir el mismo “hero+3cards+testimonials”.

DONE
- Cada template: header+hero+2–6 secciones+CTA+footer.
- >=3 templates con empty/loading/error bien diseñados.
- {EXTRA_ACCEPTANCE}

OUTPUT (estricto; sin explicación)
1) Árbol de archivos.
2) Luego: --- FILE: path --- contenido (sin omitir).
3) _index.md tabla: m#, pattern, objetivo, secciones, signature component, usa_brandbook, JS, budgets(css/js), estados (E/L/Err).

QA PATCH MODE
- Si fallas: repara y revalida.
- Si ya imprimiste árbol: reimprime SOLO archivos afectados + _index.md si cambia.
