---
id: tpl-real-estate-001
version: 2.0
output: .claude/templates/html/real-estate/m1
---

# Real Estate Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Property Listings|Property Detail|Agent Directory|Mortgage Calculator|Neighborhood Guide|Virtual Tour|Rental Application|Property Comparison|Open House|Market Analytics
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates de Real Estate con presentacion propiedades + confianza cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): Real Estate UX + microcopy ES + fixtures + estados E/L/Err
- B (HTML): semantica + landmarks + forms accesibles + componentes
- C (CSS): layout responsive + dark-mode + tokens + focus visible
- D (QA): a11y + consistencia + validacion

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Trust-building UI patterns

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Property listings map+filtros
- [ ] Gallery lightbox
- [ ] Mortgage calculator UI
- [ ] Contact form validacion
- [ ] Brandbook m1..m5
