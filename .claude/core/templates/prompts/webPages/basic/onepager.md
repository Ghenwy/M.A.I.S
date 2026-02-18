---
id: tpl-onepager-001
version: 2.0
output: .claude/core/templates/html/onepager/m1
---

# One-pager Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Personal brand|Event promo|Product spotlight|Campaign|Seasonal|Mobile-first|Parallax storytelling|Video-centric|Minimal capture|Brand manifesto
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates one-pagers con storytelling+CTA+navegacion ancla cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (Storytelling): narrativa + secciones + CTAs + microcopy
- B (HTML): secciones + anchor nav + forms
- C (CSS): efectos + parallax + responsive + reduced-motion
- D (QA): UX navegacion + a11y

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Storytelling claro | Parallax suave + reduced-motion

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] >=3 anchors nav+seccion activa
- [ ] Parallax respeta prefers-reduced-motion
- [ ] CTA visible en secciones principales
- [ ] Storytelling flujo logico (problema/solucion/beneficio)
- [ ] Brandbook m1..m5
