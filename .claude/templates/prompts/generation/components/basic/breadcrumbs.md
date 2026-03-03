---
id: comp-breadcrumbs-001
version: 2.0
output: .claude/templates/components/breadcrumbs/m1
---

# Breadcrumbs Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Simple|Icon|Dropdown|Truncated|Responsive|Styled|Interactive|Dynamic|Mega|Stepped
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/breadcrumbs.html + mX/breadcrumbs.css + mX/breadcrumbs.js + _index.md
```

## TASK
Generar 10 variantes de Breadcrumbs component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): navigation path + current + separator
- B (HTML): nav + ol + aria-label=Breadcrumb + aria-current
- C (CSS): separator + truncation + responsive
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | nav + ol | aria-label=Breadcrumb | aria-current=page | separator
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] aria-label=Breadcrumb
- [ ] aria-current=page
- [ ] Separator visual
- [ ] Brandbook m1..m5
