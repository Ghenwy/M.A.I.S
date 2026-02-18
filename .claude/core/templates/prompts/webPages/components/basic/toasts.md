---
id: comp-toasts-001
version: 2.0
output: .claude/core/templates/components/toasts/m1
---

# Toast Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Success|Error|Warning|Info|Loading|Dismissible|Stack|Top-right|Bottom-center|Top-left
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/toast.html + mX/toast.css + mX/toast.js + _index.md
```

## TASK
Generar 10 variantes de toast component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): icon + message + action + auto-dismiss
- B (HTML): role="alert" + aria-live + aria-describedby
- C (CSS): positions + animations + stacking
- D (QA): a11y + screen reader + timing

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | role="alert" + aria-live | Auto-dismiss optional | Close button | Stacking

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] role="alert" + aria-live="polite/assertive"
- [ ] Icon + message + close button
- [ ] Auto-dismiss (5s default)
- [ ] Brandbook m1..m5 aplicado
