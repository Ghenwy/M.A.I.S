---
id: comp-tabs-001
version: 2.0
output: .claude/core/templates/components/tabs/m1
---

# Tab Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Basic|Pills|Underline|Vertical|Icons|Numbers|Full-width|Overflow|Disabled|Active-border
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/tabs.html + mX/tabs.css + mX/tabs.js + _index.md
```

## TASK
Generar 10 variantes de tab component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): triggers + panels + active states
- B (HTML): button role + aria-selected + aria-controls
- C (CSS): active states + indicators + responsive
- D (QA): a11y + keyboard + tabs order

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | role="tablist" | aria-selected | Arrow keys + Home/End | panel with role="tabpanel"

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] role="tablist" + aria-selected
- [ ] Arrow keys + Home/End
- [ ] aria-controls + aria-labelledby
- [ ] Brandbook m1..m5 aplicado
