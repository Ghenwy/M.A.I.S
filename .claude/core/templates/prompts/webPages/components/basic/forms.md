---
id: comp-forms-001
version: 2.0
output: .claude/core/templates/components/forms/m1
---

# Form Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Login|Signup|Search|Contact|Newsletter|Checkout|Profile|Multi-step|Inline|File-upload
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/form.html + mX/form.css + _index.md
```

## TASK
Generar 10 variantes de form component standalone HTML/CSS/JS(min) cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): campos + validacion + microcopy ES
- B (HTML): labels + inputs + fieldsets + aria
- C (CSS): estados + error/success + responsive
- D (QA): a11y + validacion + keyboard

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Native inputs | Labels + placeholders | States: default/error/success/disabled

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] <label> for="" + id="" pairing
- [ ] States E/S/Err/D >=4
- [ ] Required + optional indicators
- [ ] Brandbook m1..m5 aplicado
