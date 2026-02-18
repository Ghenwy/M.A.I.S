---
id: comp-cards-001
version: 2.0
output: .claude/core/templates/components/cards/m1
---

# Card Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Basic|Image-top|Horizontal|Compact|Expandable|Clickable|Selectable|Stats|Profile|Media
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/card.html + mX/card.css + _index.md
```

## TASK
Generar 10 variantes de card component standalone HTML/CSS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): contenido + jerarquia + acciones
- B (HTML): article + heading + list structure
- C (CSS): layout + responsive + elevation
- D (QA): a11y + semantic landmarks

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Semantic HTML (<article>) | Responsive grid | Optional image/actions

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] <article> semantic (no div soup)
- [ ] heading + content + actions structure
- [ ] Responsive (stack on mobile)
- [ ] Brandbook m1..m5 aplicado
