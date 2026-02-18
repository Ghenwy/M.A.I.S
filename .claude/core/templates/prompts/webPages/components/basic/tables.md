---
id: comp-tables-001
version: 2.0
output: .claude/core/templates/components/tables/m1
---

# Table Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Basic|Striped|Bordered|Hover|Compact|Sortable|Sticky-header|Responsive|Zebra|Data-grid
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/table.html + mX/table.css + _index.md
```

## TASK
Generar 10 variantes de table component standalone HTML/CSS/JS(min) cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): headers + rows + sorting + pagination
- B (HTML): table + thead + tbody + caption + scope
- C (CSS): responsive + sticky header + striping
- D (QA): a11y + caption + scope headers

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Semantic <table> | <caption> | scope="col/row" | Responsive (scroll on mobile)

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] <table> + <caption> + scope
- [ ] Responsive (overflow-x auto)
- [ ] >=2 con sticky header
- [ ] Brandbook m1..m5 aplicado
