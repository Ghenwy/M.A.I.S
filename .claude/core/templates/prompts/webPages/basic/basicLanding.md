---
id: tpl-landing-001
version: 2.0
output: .claude/core/templates/html/landing/m2
---

# Landing Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Lead capture|Product launch|Event registration|Webinar|Download|Pricing|Coming soon|Thank you|Sales|Squeeze
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates standalone HTML/CSS/JS(min) cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (Content): IA + secciones + microcopy ES
- B (HTML): semantica + landmarks + componentes
- C (CSS): responsive + layout + dark-mode opcional
- D (QA): accesibilidad + consistencia

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Mobile-first | A11y basico | Copys realistas ES

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Standalone sin build
- [ ] header+hero+2-6 secciones+CTA+footer
- [ ] >=3 con forms label+states
- [ ] Brandbook m1..m5 aplicado
