---
id: comp-dropdowns-001
version: 2.0
output: .claude/core/templates/components/dropdowns/m1
---

# Dropdown Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Menu|Actions|Select|Split-button|Hover|Click|Multi-level|Filter|Sort|Share
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/dropdown.html + mX/dropdown.css + mX/dropdown.js + _index.md
```

## TASK
Generar 10 variantes de dropdown component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): trigger + menu + items + keyboard
- B (HTML): button + ul/li + aria + role
- C (CSS): positioning + z-index + animations
- D (QA): a11y + keyboard nav + escape

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | button + ul/li | aria-expanded | Arrow keys + Esc | Click outside closes

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] aria-expanded + aria-haspopup
- [ ] Arrow keys + Enter + Esc
- [ ] Click outside closes
- [ ] Brandbook m1..m5 aplicado
