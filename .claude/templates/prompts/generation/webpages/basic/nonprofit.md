---
id: tpl-nonprofit-001
version: 2.0
output: .claude/templates/html/nonprofit/m1
---

# Nonprofit Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Donation Flow|Impact Dashboard|Volunteer Signup|Event Calendar|Campaign Page|Donor Portal|Grant Application|Annual Report|Community Stories|Resource Directory
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates de Nonprofit con impacto emocional + transparencia cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): Nonprofit UX + microcopy ES + fixtures + estados E/L/Err
- B (HTML): semantica + landmarks + forms accesibles + componentes
- C (CSS): layout responsive + dark-mode + tokens + focus visible
- D (QA): a11y + consistencia + validacion

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Impact-driven UI patterns

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Donation flow tiers
- [ ] Impact dashboard metrics
- [ ] Volunteer signup form
- [ ] Event calendar
- [ ] Brandbook m1..m5
