---
id: comp-accordion-001
version: 2.0
output: .claude/core/templates/components/accordion/m1
---

# Accordion Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Basic|FAQ|Multi-open|Single-open|Bordered|Icon-left|Icon-right|Nested|Animated|Compact
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/accordion.html + mX/accordion.css + mX/accordion.js + _index.md
```

## TASK
Generar 10 variantes de accordion component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): trigger + content + expand/collapse
- B (HTML): button + aria-expanded + aria-controls
- C (CSS): transitions + max-height + icon rotation
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | button trigger | aria-expanded | Enter/Space toggles | Optional multi-open

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] aria-expanded + aria-controls
- [ ] Enter/Space toggles
- [ ] Icon rotates
- [ ] Brandbook m1..m5 aplicado
