### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=search
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Basic-input|Autocomplete|Voice|Filtered|Faceted|Recent-history|Global|Inline|Advanced-form|Command-palette
EXTRA_ACCEPTANCE=role=search; combobox pattern; aria-autocomplete; >=3 con autocomplete; >=2 con recent history; debounce; tokens --search-*.


### TASK
Poblar {ROOT_PATH}/search con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/Search): input + results + recent + loading
- Legion B (HTML): role=search + combobox + listbox + option
- Legion C (CSS): input + dropdown + highlight + loading
- Legion D (QA): combobox + keyboard + results + a11y


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para debounce + fetch + highlight + navigate.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: role=search; combobox+listbox; aria-autocomplete=list; aria-activedescendant; Escape.
- Design tokens: --search-input,dropdown,item,highlight,icon,clear.


### DONE
- Cada variante: search input + results dropdown + CSS + JS.
- >=3 con autocomplete.
- role=search; combobox pattern; aria-autocomplete; >=3 con autocomplete; >=2 con recent history; debounce; tokens --search-*.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, autocomplete, recent, voice, brandbook, JS, budgets, signature.
