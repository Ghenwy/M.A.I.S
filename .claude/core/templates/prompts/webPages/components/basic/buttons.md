---
id: comp-buttons-001
version: 2.0
output: .claude/core/templates/components/buttons/m1
---

# Button Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Primary|Secondary|Ghost|Icon-only|Sizes(xs/sm/md/lg/xl)|Loading|Disabled|Danger|Success|Link
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/button.html + mX/button.css + _index.md
```

## TASK
Generar 10 variantes de button component standalone HTML/CSS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): estados + interacciones + microinteracciones
- B (HTML): button element + aria + attributes
- C (CSS): tokens + estados + responsive
- D (QA): a11y + teclado + focus

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Native button element | States: default/hover/active/focus/disabled/loading | Keyboard accessible

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] <button> native (no div/a fake)
- [ ] States E/L/Act/Foc/D/L >=5
- [ ] Keyboard (Enter/Space) + focus visible
- [ ] Brandbook m1..m5 aplicado
