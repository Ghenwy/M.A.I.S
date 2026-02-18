---
id: comp-navigation-001
version: 2.0
output: .claude/core/templates/components/navigation/m1
---

# Navigation Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Navbar|Sidebar|Breadcrumbs|Pagination|Mega-menu|Tabs-nav|Vertical|Horizontal|Sticky|Mobile-hamburger
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/nav.html + mX/nav.css + mX/nav.js + _index.md
```

## TASK
Generar 10 variantes de navigation component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): links + hierarchy + active states + mobile
- B (HTML): nav + ul/li + a + aria-current
- C (CSS): responsive + hover + active + mobile menu
- D (QA): a11y + keyboard + focus order

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | <nav> semantic | aria-current="page" | Mobile responsive | Skip link

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] <nav> + aria-label
- [ ] aria-current en pagina activa
- [ ] Mobile responsive
- [ ] Brandbook m1..m5 aplicado
