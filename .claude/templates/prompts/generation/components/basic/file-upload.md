---
id: comp-file-upload-001
version: 2.0
output: .claude/templates/components/file-upload/m1
---

# File-Upload Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Drag-drop|Button-click|Multi-file|Image-preview|Progress-bar|Chunked|Avatar-crop|Document|Gallery|CSV-import
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/file-upload.html + mX/file-upload.css + mX/file-upload.js + _index.md
```

## TASK
Generar 10 variantes de File-Upload component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): drag zone + progress + preview
- B (HTML): input[type=file] + label + aria-describedby
- C (CSS): drop zone + progress bar + preview grid
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | input[type=file] nativo | drag-drop zone | progress feedback
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Drag-drop functional
- [ ] Progress indicator
- [ ] File type validation UI
- [ ] Brandbook m1..m5
