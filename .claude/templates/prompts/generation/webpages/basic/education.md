---
id: tpl-education-001
version: 2.0
output: .claude/templates/html/education/m1
---

# Education Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Course Catalog|Student Dashboard|Enrollment|LMS Viewer|Quiz Platform|Library|Grades Portal|Campus Map|Faculty Directory|Scholarship
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates de Education con UX educativo + progreso estudiante cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): Education UX + microcopy ES + fixtures + estados E/L/Err
- B (HTML): semantica + landmarks + forms accesibles + componentes
- C (CSS): layout responsive + dark-mode + tokens + focus visible
- D (QA): a11y + consistencia + validacion

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Learning-first UI patterns

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Course catalog con filtros
- [ ] Enrollment stepper
- [ ] Student dashboard progress
- [ ] Quiz UI con timer
- [ ] Brandbook m1..m5
