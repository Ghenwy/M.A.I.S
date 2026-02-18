### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/core/templates/components/advanced
VERTICAL=inputs
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Text-input|Email-input|Password-with-toggle|Search-autocomplete|Select-dropdown|Checkbox-group|Radio-group|Textarea-resizable|Toggle-switch|File-upload-preview
EXTRA_ACCEPTANCE=Cada mX incluye <label> for="" + id="" pairing SIEMPRE; placeholder como apoyo NUNCA label; >=3 con validacion visual (error/success/loading); aria-invalid + aria-describedby para errores; required + optional indicators; password con show/hide toggle; textarea con character counter; file upload con preview; todos con :focus-visible; tokens --input-*.


### TASK
Poblar {ROOT_PATH}/{VERTICAL} con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACIÓN (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Forms): labels + placeholders + validacion + microcopy ES + estados.
- Legion B (HTML): <input>/<select>/<textarea> + <label> + aria + fieldset.
- Legion C (CSS): estados + focus + error/success + responsive + sizing.
- Legion D (QA): label-input pairing + aria + keyboard + validation + contrast.


### CONSTRAINTS (hard)
- m1..m5: {BRANDBOOK_PATH} estricto.
- m6..m10: premium libre coherente; PROHIBIDO "mismo input con solo type distinto".
- Sin frameworks. JS mínimo (toggle, counter, preview).
- Budgets: CSS ≤ 10KB, JS ≤ 4KB.
- A11y CRITICO: <label> for="" + id=""; aria-describedby; aria-invalid; required; placeholder APOYO NUNCA label; :focus-visible.
- Design tokens: --input-{bg,border,radius,label,error,success,focus,shadow}.


### DONE
- Cada variante: <label> + input + CSS + estados + demo.
- >=3 con validacion visual + aria.
- {EXTRA_ACCEPTANCE}


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, input-type, validacion, brandbook, JS, budgets, signature-feature.
