### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/core/templates/components/advanced
VERTICAL=buttons
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Primary|Secondary|Ghost|Icon-only|Size-variants|Loading-state|Disabled|Destructive|Success|IconButton+text
EXTRA_ACCEPTANCE=Cada mX incluye >=5 estados (default/hover/active/focus/disabled/loading); >=3 con focus-visible custom; >=2 con loading spinner (CSS-only); todos con aria-label/aria-describedby donde corresponda; keyboard navegacion (Enter/Space); tokens para --btn-* (--bg, --text, --border, --radius, --padding, --shadow); >=2 variantes con icon+text combinados.


### TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACIÓN (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO, totalmente simultaneos y que usen todas las skills adaptadas a su proposito:
- Legion A (UX/States): estados completos + microinteracciones + animaciones sutiles + transition specs.
- Legion B (HTML): <button> native + aria completo + attributes semánticos.
- Legion C (CSS): design tokens + variant system + estados + focus-visible + reduced-motion.
- Legion D (QA): a11y + keyboard + screen reader + contrast + cross-browser.


### CONSTRAINTS (hard)
- m1..m5: deben seguir {BRANDBOOK_PATH} (tokens, colores, tipografía).
- m6..m10: premium libre pero coherente; PROHIBIDO "mismo boton con solo color distinto".
- Sin frameworks. JS mínimo solo si aporta (state toggle OK).
- Budgets por variante: CSS ≤ 8KB, JS ≤ 3KB.
- A11y: :focus-visible; role="button" solo si no es <button>; aria-label si icon-only; aria-pressed para toggle; aria-busy para loading.
- Design tokens obligatorios: --btn-* (bg/text/border/radius/padding/shadow/transition).
- No-trivialidad: cada mX cambia (1) layout interno, (2) combinación de estados, (3) 1 "signature feature" (ej: ripple, shrink, glow).


### DONE (definición)
- Cada variante: <button> element + CSS + estados + demo HTML.
- ≥5 estados por variante (default/hover/active/focus/disabled/loading/error).
- {EXTRA_ACCEPTANCE}


### OUTPUT (estricto; sin explicación)
1) Imprime árbol de archivos.
2) Luego por cada archivo:
--- FILE: {path} ---
{contenido}
3) Crea _index.md con tabla: m#, variante, estados, brandbook, JS (sí/no), budgets, signature-feature.
