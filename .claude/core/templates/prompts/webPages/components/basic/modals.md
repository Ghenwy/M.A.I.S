---
id: comp-modals-001
version: 2.0
output: .claude/core/templates/components/modals/m1
---

# Modal Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Alert|Confirm|Form|Dialog|Image|Video|Info|Warning|Success|Fullscreen
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/modal.html + mX/modal.css + mX/modal.js + _index.md
```

## TASK
Generar 10 variantes de modal component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): backdrop + close + focus trap + animations
- B (HTML): dialog + aria + role + focus management
- C (CSS): overlay + centering + transitions + mobile
- D (QA): a11y + keyboard (Esc) + focus trap

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | <dialog> or div with role | Focus trap | Close on Esc/backdrop | aria-modal

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] role="dialog" + aria-modal
- [ ] Focus trap (Tab循环)
- [ ] Close: Esc + backdrop + X button
- [ ] Brandbook m1..m5 aplicado
