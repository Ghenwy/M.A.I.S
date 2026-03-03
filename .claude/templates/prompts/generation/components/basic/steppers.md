---
id: comp-steppers-001
version: 2.0
output: .claude/templates/components/steppers/m1
---

# Steppers Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Horizontal|Vertical|Numbered|Icon-steps|Dot-indicator|Progress-line|Editable|Non-linear|Mini|Wizard
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/steppers.html + mX/steppers.css + mX/steppers.js + _index.md
```

## TASK
Generar 10 variantes de Steppers component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): progress steps + current + completed
- B (HTML): ol + aria-current=step + aria-label
- C (CSS): connector lines + step circles + states
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | aria-current=step | completed/active/disabled states | numbered
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] aria-current=step
- [ ] Step states visual
- [ ] Connector lines
- [ ] Brandbook m1..m5
