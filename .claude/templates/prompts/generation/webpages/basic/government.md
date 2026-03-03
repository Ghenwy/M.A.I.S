---
id: tpl-government-001
version: 2.0
output: .claude/templates/html/government/m1
---

# Government Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Service Catalog|Form Wizard|Status Tracker|Public Records|Budget Transparency|Citizen Portal|Permit Application|Election Info|Community Board|Emergency Alerts
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates de Government con accesibilidad + confianza institucional cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): Government UX + microcopy ES + fixtures + estados E/L/Err
- B (HTML): semantica + landmarks + forms accesibles + componentes
- C (CSS): layout responsive + dark-mode + tokens + focus visible
- D (QA): a11y + consistencia + validacion

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Accessibility-first institutional UI

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Service catalog search
- [ ] Form wizard multi-step
- [ ] Status tracker timeline
- [ ] WCAG AA mandatory
- [ ] Multilingual switcher
- [ ] Brandbook m1..m5
