---
id: tpl-finance-001
version: 2.0
output: .claude/templates/html/finance/m1
---

# Finance Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Trading Dashboard|Portfolio|Transaction History|Budget Planner|Invoice|Tax Calculator|Loan Application|Insurance Claims|Payment Gateway|Financial Reports
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates de Finance con precision financiera + compliance visual cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): Finance UX + microcopy ES + fixtures + estados E/L/Err
- B (HTML): semantica + landmarks + forms accesibles + componentes
- C (CSS): layout responsive + dark-mode + tokens + focus visible
- D (QA): a11y + consistencia + validacion

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Compliance-aware UI patterns

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] KPI dashboard real-time layout
- [ ] Transaction table filtros+sort
- [ ] Portfolio charts SVG
- [ ] 2FA flow UI
- [ ] Brandbook m1..m5
