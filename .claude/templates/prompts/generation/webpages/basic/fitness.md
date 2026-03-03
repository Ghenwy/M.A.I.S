---
id: tpl-fitness-001
version: 2.0
output: .claude/templates/html/fitness/m1
---

# Fitness Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Workout Tracker|Class Booking|Trainer Profile|Nutrition Planner|Membership Plans|Exercise Library|Progress Dashboard|Community Feed|Wearable Sync|Challenge Board
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates de Fitness con motivacion + tracking visual cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): Fitness UX + microcopy ES + fixtures + estados E/L/Err
- B (HTML): semantica + landmarks + forms accesibles + componentes
- C (CSS): layout responsive + dark-mode + tokens + focus visible
- D (QA): a11y + consistencia + validacion

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Engagement-driven UI patterns

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Workout tracker progress rings
- [ ] Class booking calendar
- [ ] Membership pricing toggle
- [ ] Trainer profiles cards
- [ ] Brandbook m1..m5
