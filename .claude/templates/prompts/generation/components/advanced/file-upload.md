### CONFIG (EDITA SOLO ESTO)
ROOT_PATH=.claude/templates/components/advanced
VERTICAL=file-upload
BRANDBOOK_PATH=.claude/core/brandBook/MAIS-brandbook.md
PATTERNS_10=Drag-drop|Button-click|Multi-file|Image-preview|Progress-bar|Chunked|Avatar-crop|Document|Gallery|CSV-import
EXTRA_ACCEPTANCE=drag-drop zone; input[type=file]; progress bar; >=3 con preview; >=2 multi-file; file type validation UI; tokens --upload-*.


### TASK
Poblar {ROOT_PATH}/file-upload con 10 variantes m1..m10 (standalone, sin build) siguiendo PATTERNS_10.

### ORQUESTACION (obligatorio)
1) Elige el mejor orquestador disponible.
2) Usa TODAS las skills del orquestador.
3) Lanza 4 Legiones EN PARALELO:
- Legion A (UX/FileUpload): drag UX + progress + preview
- Legion B (HTML): input file + label + aria-describedby
- Legion C (CSS): drop zone + progress + preview grid
- Legion D (QA): file validation + progress + a11y


### CONSTRAINTS (hard)
- m1..m5: .claude/core/brandBook/MAIS-brandbook.md estricto.
- m6..m10: premium libre coherente.
- Sin frameworks. JS para drag-drop + file read + progress.
- Budgets: CSS <= 8KB, JS <= 4KB.
- A11y: input[type=file] labeled; aria-describedby; progress role=progressbar; file list aria.
- Design tokens: --upload-zone,border,progress,preview,label,error.


### DONE
- Cada variante: drop zone + input + progress + preview + CSS + JS.
- >=3 con file preview.
- drag-drop zone; input[type=file]; progress bar; >=3 con preview; >=2 multi-file; file type validation UI; tokens --upload-*.


### OUTPUT
1) Arbol archivos.
2) --- FILE: path --- + contenido.
3) _index.md: m#, variante, drag-drop, multi, preview, brandbook, JS, budgets, signature.
