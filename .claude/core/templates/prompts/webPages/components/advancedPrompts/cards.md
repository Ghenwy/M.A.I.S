### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/core/templates/components/advanced
VERTICAL=cards
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Basic|Image-hero|Horizontal-media|Compact-stat|Expandable|Clickable-link|Selectable-radio|Profile-card|Media-card|Action-card
EXTRA_ACCEPTANCE=Cada mX usa <article> semantic + heading structure; ≥3 con imagenes responsive; ≥2 con acciones (primary + secondary); ≥2 con estados (hover/active/focus); todos con card elevation/shadow system; tokens para --card-* (--bg, --border, --radius, --shadow, --padding); ≥2 variantes con keyboard clickable (tabindex + keydown); responsive (stack image on mobile); dark-mode opcional.


### TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACIÓN (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO, totalmente simultaneos y que usen todas las skills adaptadas a su proposito:
- Legion A (UX/Content): contenido + jerarquia visual + CTAs + hierarchy.
- Legion B (HTML): <article> + <header>/<section>/<footer> + headings + listas semánticas.
- Legion C (CSS): layout system + responsive + elevation + dark-mode + transitions.
- Legion D (QA): semantic landmarks + a11y + keyboard + contrast.


### CONSTRAINTS (hard)
- m1..m5: deben seguir {BRANDBOOK_PATH} (tokens, sombras, bordes).
- m6..m10: premium libre pero coherente; PROHIBIDO "misma carta con solo imagen distinta".
- Sin frameworks. JS mínimo solo si aporta (expand toggle OK).
- Budgets por variante: CSS ≤ 10KB, JS ≤ 3KB.
- A11y: <article> con aria-label si necesario; headings correctos (h2/h3); tabindex=0 si clickable; keydown Enter para links; imagenes con alt.
- Design tokens obligatorios: --card-* (bg/border/radius/shadow/padding/space).
- No-trivialidad: cada mX cambia (1) layout de secciones, (2) combinación de elementos, (3) 1 "signature element" (ej: badge, rating, progress).


### DONE (definición)
- Cada variante: <article> completo + CSS + demo HTML con fixture.
- ≥3 con imagenes + alt texts.
- {EXTRA_ACCEPTANCE}


### OUTPUT (estricto; sin explicación)
1) Imprime árbol de archivos.
2) Luego por cada archivo:
--- FILE: {path} ---
{contenido}
3) Crea _index.md con tabla: m#, variante, elementos, brandbook, JS (sí/no), budgets, signature-element.
