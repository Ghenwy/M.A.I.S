---
id: tpl-directory-001
version: 2.0
output: .claude/core/templates/html/directory/m1
---

# Directory Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Business listing|Comparison table|Filter search|Map placeholder|Review aggregator|Price comparison|Feature matrix|Location finder|Category|Sponsored
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates directorios/comparadores con UX busqueda+filtrado cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): arquitectura busqueda + filtros + estados empty
- B (HTML): listings + filtros + tablas comparativas
- C (CSS): grid + filtros responsive + estados
- D (QA): UX busqueda + a11y

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | UX filtros | Estados empty/no-results

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] 1 tabla comparativa densa legible (sticky opcional)
- [ ] 1 "no results" excelente con sugeridas
- [ ] Filtros UI clara (checkboxes/range/dropdowns)
- [ ] Cards coherentes+paginacion
- [ ] Brandbook m1..m5
