---
id: tpl-legal-001
version: 2.0
output: .claude/templates/html/legal/m1
---

# Legal Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Case Management|Document Viewer|Client Portal|Billing Dashboard|Court Calendar|Legal Research|Contract Builder|Compliance Tracker|Firm Directory|Knowledge Base
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates de Legal con profesionalidad + organizacion documental cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): Legal UX + microcopy ES + fixtures + estados E/L/Err
- B (HTML): semantica + landmarks + forms accesibles + componentes
- C (CSS): layout responsive + dark-mode + tokens + focus visible
- D (QA): a11y + consistencia + validacion

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Document-centric UI patterns

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Document viewer TOC
- [ ] Case management table
- [ ] Client portal dashboard
- [ ] Billing summary
- [ ] Brandbook m1..m5
