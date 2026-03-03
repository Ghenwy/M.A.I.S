---
id: tpl-healthcare-001
version: 2.0
output: .claude/templates/html/healthcare/m1
---

# Healthcare Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Patient Portal|Appointment Booking|Doctor Directory|Medical Records|Telemedicine|Health Blog|Pharmacy|Insurance Plans|Emergency Info|Lab Results
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates de Healthcare con HIPAA-aware UI + profesionalidad medica cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): Healthcare UX + microcopy ES + fixtures + estados E/L/Err
- B (HTML): semantica + landmarks + forms accesibles + componentes
- C (CSS): layout responsive + dark-mode + tokens + focus visible
- D (QA): a11y + consistencia + validacion

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | HIPAA-aware UI design patterns

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Appointment stepper multi-step
- [ ] Patient portal tabs
- [ ] Emergency contact form
- [ ] WCAG AA en todos
- [ ] Brandbook m1..m5
