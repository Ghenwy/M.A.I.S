---
id: tpl-portfolio-001
version: 2.0
output: .claude/core/templates/html/portfolio/m1
---

# Portfolio Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Grid gallery|Masonry|Slideshow|Case study|Project list|Filterable|Fullscreen|Split-screen|Video|Interactive
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates visual-first pero accesibles cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (Visual/Content): proyectos + narrativa + metricas
- B (HTML): galerias + case studies + componentes
- C (CSS): grid/masonry + efectos + responsive + reduced-motion
- D (QA): a11y visual + navegacion

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Visual-first accesible | Alt text | Focus visible

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Case study narrativa (problema->proceso->resultado) + metricas
- [ ] >=2 layouts teclado impecable
- [ ] Galeria alt descriptivo
- [ ] Filtros accesibles
- [ ] Brandbook m1..m5
