---
id: comp-charts-001
version: 2.0
output: .claude/templates/components/charts/m1
---

# Charts Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Bar|Line|Pie|Donut|Area|Scatter|Radar|Heatmap|Gauge|Treemap
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/charts.html + mX/charts.css + mX/charts.js + _index.md
```

## TASK
Generar 10 variantes de Charts component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): data visualization + tooltips + legends
- B (HTML): SVG + aria-label + desc
- C (CSS): responsive SVG + colors + animations
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | SVG puro o CSS | aria-label por chart | alt text datos
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] SVG responsive
- [ ] Tooltip on hover
- [ ] Legend accesible
- [ ] Brandbook m1..m5
