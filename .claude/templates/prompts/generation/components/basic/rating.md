---
id: comp-rating-001
version: 2.0
output: .claude/templates/components/rating/m1
---

# Rating Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Stars|Hearts|Thumbs|Numeric|Emoji|Custom-icons|Half-value|Readonly|Review-form|Comparison
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/rating.html + mX/rating.css + mX/rating.js + _index.md
```

## TASK
Generar 10 variantes de Rating component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): selection + half values + readonly
- B (HTML): radio group + aria-label + fieldset
- C (CSS): star/icon fill + hover preview + sizes
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | radio group semantica | aria-label | keyboard seleccion | readonly mode
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Radio group semantica
- [ ] Keyboard selection
- [ ] Half values visual
- [ ] Brandbook m1..m5
