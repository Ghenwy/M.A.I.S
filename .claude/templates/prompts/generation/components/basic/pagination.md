---
id: comp-pagination-001
version: 2.0
output: .claude/templates/components/pagination/m1
---

# Pagination Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Numbered|Prev-next|Infinite-scroll|Load-more|Cursor-based|Jump-to|Compact|Dots|Alphabetical|Per-page-select
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/pagination.html + mX/pagination.css + mX/pagination.js + _index.md
```

## TASK
Generar 10 variantes de Pagination component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): page navigation + current + total
- B (HTML): nav + aria-label + aria-current
- C (CSS): button group + active state + responsive
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | nav element | aria-current=page | aria-label Paginacion
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] aria-current=page
- [ ] Prev/Next functional
- [ ] Items per page
- [ ] Brandbook m1..m5
