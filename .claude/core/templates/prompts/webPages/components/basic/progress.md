---
id: comp-progress-001
version: 2.0
output: .claude/core/templates/components/progress/m1
---

# Progress Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Linear|Circular|Dots|Bar|Steps|Spinner|Skeleton|Chunked|Indeterminate|Percentage
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/progress.html + mX/progress.css + mX/progress.js + _index.md
```

## TASK
Generar 10 variantes de progress component standalone HTML/CSS/JS(min) cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): visual + animation + percentage + label
- B (HTML): progress + aria-valuenow + aria-valuemin/max
- C (CSS): animations + transitions + variants
- D (QA): a11y + screen reader + reduced-motion

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | <progress> or role="progressbar" | aria-valuenow | prefers-reduced-motion

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] aria-valuenow + aria-valuemin/max
- [ ] respects prefers-reduced-motion
- [ ] Label visible o sr-only
- [ ] Brandbook m1..m5 aplicado
