---
id: tpl-corporate-001
version: 2.0
output: .claude/core/templates/html/corporate/m1
---

# Corporate Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Homepage|About|Services|Team|Contact|Careers|Case studies|Testimonials|FAQ|Privacy
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates corporativos con SEO basico+profesionalidad+confianza cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): corporativo + microcopy + SEO meta tags
- B (HTML): semantica + componentes corporativos + forms
- C (CSS): layout profesional + responsive + dark-mode
- D (QA): SEO + a11y + consistencia marca

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | SEO basico | Tono profesional

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Contact form labels+states
- [ ] Careers lista+detalle (modal/anchor)
- [ ] Privacy TOC+secciones
- [ ] SEO title/meta/OG en >=3
- [ ] Brandbook m1..m5
