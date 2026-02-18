---
id: tpl-webapp-001
version: 2.0
output: .claude/core/templates/html/webapp/m1
---

# Web App Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Dashboard|Login|Signup|Profile|Settings|Notifications|Data table|Form wizard|Modals|Empty states
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates UI app con componente library ligera cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX Flows): flujos app + estados + interacciones
- B (HTML): componentes UI + forms + tables + modales
- C (CSS System): tokens + componentes + responsive + estados
- D (QA): UX forms + a11y

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Buttons/inputs/dropdown/table/toast/modal | Estados E/L/Err >=3

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Data table sorting+sticky header
- [ ] Wizard stepper+validacion front
- [ ] Forms labels+states+validacion
- [ ] Modals backdrop+close+teclado(Esc)
- [ ] Brandbook m1..m5
