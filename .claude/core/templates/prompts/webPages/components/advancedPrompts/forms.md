### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/core/templates/components/advanced
VERTICAL=forms
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Login|Signup|Search-bar|Contact|Newsletter-subscribe|Checkout-shipping|Profile-edit|Multi-step-wizard|Inline-comment|File-upload-dropzone
EXTRA_ACCEPTANCE=Cada mX incluye <form> + <fieldset> para agrupar; labels con for="" + inputs con id=""; placeholder solo como apoyo, nunca como label; ≥3 campos con validación visual (error/success); required + optional indicators; aria-invalid + aria-describedby para errores; todos con :focus-visible; ≥2 con password toggle (show/hide); ≥1 con character counter; tokens para --form-* (--input-bg, --border, --radius, --label-color, --error-color, --success-color); responsive (inputs 100% mobile).


### TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACIÓN (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO, totalmente simultaneos y que usen todas las skills adaptadas a su proposito:
- Legion A (UX/Forms): campos + labels + microcopy ES + validacion + estados error/success.
- Legion B (HTML): <form> + <fieldset> + <label> + <input>/<select>/<textarea> + aria completo.
- Legion C (CSS): estados + error/success visuals + focus + responsive + spacing.
- Legion D (QA): label-input pairing + aria + keyboard + contrast + validation.


### CONSTRAINTS (hard)
- m1..m5: deben seguir {BRANDBOOK_PATH} (tokens, colores, inputs).
- m6..m10: premium libre pero coherente; PROHIBIDO "mismo form con solo campos distintos".
- Sin frameworks. JS mínimo solo si aporta (validation toggle OK).
- Budgets por variante: CSS ≤ 12KB, JS ≤ 5KB (validation simple).
- A11y CRITICO: <label> for="" SIEMPRE; id="" en inputs; aria-describedby para errores; aria-invalid="true" en estado error; required attribute; placeholder como apoyo NUNCA como label; :focus-visible.
- Design tokens obligatorios: --form-* (bg/border/radius/label/error/success/focus).
- No-trivialidad: cada mX cambia (1) layout de campos, (2) tipos de inputs, (3) 1 "signature interaction" (ej: floating label, inline validation, password strength).


### DONE (definición)
- Cada variante: <form> completo + CSS + demo con fixture + estados error/success.
- ≥3 campos con validación visual + aria.
- {EXTRA_ACCEPTANCE}


### OUTPUT (estricto; sin explicación)
1) Imprime árbol de archivos.
2) Luego por cada archivo:
--- FILE: {path} ---
{contenido}
3) Crea _index.md con tabla: m#, variante, campos, validacion, brandbook, JS (sí/no), budgets, signature-interaction.
