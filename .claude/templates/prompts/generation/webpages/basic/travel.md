---
id: tpl-travel-001
version: 2.0
output: .claude/templates/html/travel/m1
---

# Travel Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Destination Search|Booking Flow|Itinerary Planner|Hotel Comparison|Flight Tracker|Travel Blog|Reviews Hub|Loyalty Program|Travel Insurance|Trip Gallery
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates de Travel con inspiracion + booking fluido cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): Travel UX + microcopy ES + fixtures + estados E/L/Err
- B (HTML): semantica + landmarks + forms accesibles + componentes
- C (CSS): layout responsive + dark-mode + tokens + focus visible
- D (QA): a11y + consistencia + validacion

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Inspiration-first UI patterns

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Search date range picker
- [ ] Booking stepper
- [ ] Itinerary timeline
- [ ] Reviews ratings stars
- [ ] Brandbook m1..m5
