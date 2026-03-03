---
id: comp-sidebars-001
version: 2.0
output: .claude/templates/components/sidebars/m1
---

# Sidebars Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Collapsible|Fixed|Overlay|Mini|Nested-menu|Icon-only|Dual-panel|Filtered|Responsive|Dashboard
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/sidebars.html + mX/sidebars.css + mX/sidebars.js + _index.md
```

## TASK
Generar 10 variantes de Sidebars component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): collapsible navigation + sections + icons
- B (HTML): aside + nav + aria-expanded + aria-label
- C (CSS): width transition + overlay mobile + scroll
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | aside + nav | aria-expanded | keyboard toggle | responsive overlay
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] aria-expanded
- [ ] Keyboard toggle
- [ ] Mobile overlay
- [ ] Brandbook m1..m5
