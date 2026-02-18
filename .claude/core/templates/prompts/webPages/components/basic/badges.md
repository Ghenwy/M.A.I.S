---
id: comp-badges-001
version: 2.0
output: .claude/core/templates/components/badges/m1
---

# Badge Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Default|Primary|Success|Warning|Error|Info|Outline|Dot|Counter|Pill
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/badge.html + mX/badge.css + _index.md
```

## TASK
Generar 10 variantes de badge component standalone HTML/CSS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): colores + tamaños + variantes + iconos
- B (HTML): span + aria-label + inline
- C (CSS): tokens + border-radius + colors
- D (QA): a11y + contrast + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | <span> inline | aria-label si icon-only | Contrast AA

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] <span> con texto o aria-label
- [ ] >=5 colores con significado
- [ ] Contrast AA mínimo
- [ ] Brandbook m1..m5 aplicado
