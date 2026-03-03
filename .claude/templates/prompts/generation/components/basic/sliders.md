---
id: comp-sliders-001
version: 2.0
output: .claude/templates/components/sliders/m1
---

# Sliders Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Range|Single|Dual-handle|Stepped|Vertical|Color|Temperature|Volume|Price-range|Timeline
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/sliders.html + mX/sliders.css + mX/sliders.js + _index.md
```

## TASK
Generar 10 variantes de Sliders component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): drag + value display + range
- B (HTML): input[type=range] + aria-valuemin/max/now
- C (CSS): track + thumb + fill
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | input[type=range] nativo | aria-valuemin/max/now | keyboard arrows
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] aria-valuemin/max/now
- [ ] Keyboard arrow keys
- [ ] Visual fill indicator
- [ ] Brandbook m1..m5
